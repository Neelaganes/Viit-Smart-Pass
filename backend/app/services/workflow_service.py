from datetime import datetime, timedelta, timezone
from typing import Any

from fastapi import HTTPException, status
from supabase import Client

from app.schemas import RequestCreate


def _now_utc() -> datetime:
    return datetime.now(timezone.utc)


def _parse_dt(value: Any) -> datetime:
    if isinstance(value, datetime):
        return value
    return datetime.fromisoformat(str(value).replace("Z", "+00:00"))


def _get_request_or_404(db: Client, req_id: int) -> dict[str, Any]:
    res = (
        db.table("requests")
        .select("*")
        .eq("req_id", req_id)
        .limit(1)
        .execute()
    )
    if not res.data:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Request not found.",
        )
    return res.data[0]


def create_request(
    db: Client,
    student_id: int,
    payload: RequestCreate,
) -> dict[str, Any]:
    """Create a new permission request starting at PENDING_FACULTY."""
    student_res = (
        db.table("students")
        .select("student_id, faculty_id")
        .eq("student_id", student_id)
        .limit(1)
        .execute()
    )
    if not student_res.data:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Student not found.",
        )
    student = student_res.data[0]

    if payload.to_datetime <= payload.from_datetime:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="to_datetime must be later than from_datetime.",
        )

    now_utc = _now_utc()
    if payload.req_type != "HEALTH_LEAVE" and payload.from_datetime < now_utc - timedelta(minutes=5):
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Start date and time cannot be in the past for non-health permission requests.",
        )

    overlap_res = (
        db.table("requests")
        .select("req_id, req_status")
        .eq("student_id", student["student_id"])
        .in_("req_status", ["PENDING_FACULTY", "PENDING_HOD", "PENDING_PRINCIPAL", "APPROVED"])
        .lt("from_datetime", payload.to_datetime.isoformat())
        .gt("to_datetime", payload.from_datetime.isoformat())
        .limit(1)
        .execute()
    )
    if overlap_res.data:
        conflict = overlap_res.data[0]
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail=(
                f"This time window overlaps with existing {conflict['req_status']} "
                f"Request #{conflict['req_id']}."
            ),
        )

    insert_data: dict[str, Any] = {
        "student_id": student["student_id"],
        "fac_id": student["faculty_id"],
        "fac_approval": None,
        "hod_approval": None,
        "principal_approval": None,
        "from_datetime": payload.from_datetime.isoformat(),
        "to_datetime": payload.to_datetime.isoformat(),
        "req_type": payload.req_type,
        "req_status": "PENDING_FACULTY",
    }
    if payload.reason is not None:
        insert_data["reason"] = payload.reason

    res = (
        db.table("requests")
        .insert(insert_data)
        .execute()
    )
    return res.data[0]


def process_faculty_decision(
    db: Client,
    req_id: int,
    faculty_id: int,
    approved: bool,
) -> dict[str, Any]:
    """Approve (forward to HOD) or reject a request assigned to the faculty member."""
    req = _get_request_or_404(db, req_id)

    if req["fac_id"] != faculty_id:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="You are not assigned to review this request.",
        )

    if req["req_status"] != "PENDING_FACULTY":
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail=f"Request cannot be reviewed by faculty in status '{req['req_status']}'.",
        )

    new_status = "PENDING_HOD" if approved else "REJECTED"
    res = (
        db.table("requests")
        .update(
            {
                "fac_approval": approved,
                "req_status": new_status,
                "updated_at": _now_utc().isoformat(),
            }
        )
        .eq("req_id", req_id)
        .eq("fac_id", faculty_id)
        .eq("req_status", "PENDING_FACULTY")
        .execute()
    )
    if not res.data:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="Request status was modified concurrently. Please refresh and retry.",
        )
    return res.data[0]


def process_hod_decision(
    db: Client,
    req_id: int,
    hod_dept_id: int,
    approved: bool,
) -> dict[str, Any]:
    """Approve (finalize non-internship or forward INTERNSHIP to Principal) or reject."""
    req = _get_request_or_404(db, req_id)

    student_res = (
        db.table("students")
        .select("student_id, dept_id")
        .eq("student_id", req["student_id"])
        .limit(1)
        .execute()
    )
    if not student_res.data or student_res.data[0]["dept_id"] != hod_dept_id:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="You can only review requests from your own department.",
        )

    if req["req_status"] != "PENDING_HOD":
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail=f"Request cannot be reviewed by HOD in status '{req['req_status']}'.",
        )

    update_fields: dict[str, Any] = {
        "hod_approval": approved,
        "updated_at": _now_utc().isoformat(),
    }
    if not approved:
        update_fields["req_status"] = "REJECTED"
    elif req["req_type"] == "INTERNSHIP":
        update_fields["req_status"] = "PENDING_PRINCIPAL"
    else:
        update_fields["req_status"] = "APPROVED"
        update_fields["principal_approval"] = None

    res = (
        db.table("requests")
        .update(update_fields)
        .eq("req_id", req_id)
        .eq("req_status", "PENDING_HOD")
        .execute()
    )
    if not res.data:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="Request status was modified concurrently. Please refresh and retry.",
        )
    return res.data[0]


def process_principal_decision(
    db: Client,
    req_id: int,
    approved: bool,
) -> dict[str, Any]:
    """Grant final approval or rejection for INTERNSHIP requests only."""
    req = _get_request_or_404(db, req_id)

    if req["req_type"] != "INTERNSHIP":
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Principal review is only applicable to INTERNSHIP requests.",
        )

    if req["req_status"] != "PENDING_PRINCIPAL":
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail=f"Request cannot be reviewed by Principal in status '{req['req_status']}'.",
        )

    new_status = "APPROVED" if approved else "REJECTED"
    res = (
        db.table("requests")
        .update(
            {
                "principal_approval": approved,
                "req_status": new_status,
                "updated_at": _now_utc().isoformat(),
            }
        )
        .eq("req_id", req_id)
        .eq("req_type", "INTERNSHIP")
        .eq("req_status", "PENDING_PRINCIPAL")
        .execute()
    )
    if not res.data:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="Request status was modified concurrently. Please refresh and retry.",
        )
    return res.data[0]


def is_permission_active(req: dict[str, Any], at_time: datetime | None = None) -> bool:
    """Return True if a request is APPROVED and currently within its valid time window."""
    if req.get("req_status") != "APPROVED":
        return False
    check_time = at_time or _now_utc()
    return _parse_dt(req["from_datetime"]) <= check_time <= _parse_dt(req["to_datetime"])


def get_active_permissions_for_student(
    db: Client,
    student_id: int,
    at_time: datetime | None = None,
) -> list[dict[str, Any]]:
    """Fetch currently active approved permissions for a specific student."""
    check_time = (at_time or _now_utc()).isoformat()
    res = (
        db.table("requests")
        .select("*")
        .eq("student_id", student_id)
        .eq("req_status", "APPROVED")
        .lte("from_datetime", check_time)
        .gte("to_datetime", check_time)
        .order("from_datetime", desc=False)
        .execute()
    )
    return res.data or []


_IN_CHUNK_SIZE = 200


def strip_embedded_student(rows: list[dict[str, Any]]) -> list[dict[str, Any]]:
    """Remove temporary PostgREST embedded `students` join objects before returning."""
    cleaned: list[dict[str, Any]] = []
    for row in rows:
        item = dict(row)
        item.pop("students", None)
        cleaned.append(item)
    return cleaned


def _chunked(items: list[Any], size: int = _IN_CHUNK_SIZE):
    for i in range(0, len(items), size):
        yield items[i : i + size]


def get_active_permissions_for_section(
    db: Client,
    dept_id: int,
    section: str,
    academic_year: str,
    at_time: datetime | None = None,
) -> list[dict[str, Any]]:
    """Fetch currently active approved permissions for a section using an INNER join (no ID list limit)."""
    check_time = (at_time or _now_utc()).isoformat()
    res = (
        db.table("requests")
        .select("*, students!inner(dept_id, section, academic_year)")
        .eq("students.dept_id", dept_id)
        .eq("students.section", section)
        .eq("students.academic_year", academic_year)
        .eq("req_status", "APPROVED")
        .lte("from_datetime", check_time)
        .gte("to_datetime", check_time)
        .order("from_datetime", desc=False)
        .execute()
    )
    return strip_embedded_student(res.data or [])


def enrich_requests(db: Client, rows: list[dict[str, Any]]) -> list[dict[str, Any]]:
    """Attach student_name, dept_id, dept_name, section, and academic_year in chunked batched queries."""
    if not rows:
        return []

    student_ids = sorted({int(r["student_id"]) for r in rows if r.get("student_id") is not None})
    students_by_id: dict[int, dict[str, Any]] = {}
    for chunk in _chunked(student_ids):
        students_res = (
            db.table("students")
            .select("student_id, name, dept_id, section, academic_year")
            .in_("student_id", chunk)
            .execute()
        )
        for student in students_res.data or []:
            students_by_id[int(student["student_id"])] = student

    dept_ids = sorted(
        {
            int(student["dept_id"])
            for student in students_by_id.values()
            if student.get("dept_id") is not None
        }
    )
    depts_by_id: dict[int, str] = {}
    for chunk in _chunked(dept_ids):
        depts_res = (
            db.table("departments")
            .select("dept_id, dept_name")
            .in_("dept_id", chunk)
            .execute()
        )
        for dept in depts_res.data or []:
            depts_by_id[int(dept["dept_id"])] = dept["dept_name"]

    enriched: list[dict[str, Any]] = []
    for row in rows:
        item = dict(row)
        item.pop("students", None)
        student = students_by_id.get(int(row["student_id"])) if row.get("student_id") is not None else None
        if student:
            dept_id = student.get("dept_id")
            item["student_name"] = student.get("name")
            item["dept_id"] = dept_id
            item["dept_name"] = depts_by_id.get(int(dept_id)) if dept_id is not None else None
            item["section"] = student.get("section")
            item["academic_year"] = student.get("academic_year")
        enriched.append(item)
    return enriched


def enrich_request(db: Client, row: dict[str, Any]) -> dict[str, Any]:
    """Attach student and department display fields to a single request record."""
    return enrich_requests(db, [row])[0]
