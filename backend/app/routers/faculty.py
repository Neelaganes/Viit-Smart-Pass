from typing import Any, Optional

from fastapi import APIRouter, Depends, HTTPException, Query, status
from postgrest.exceptions import APIError
from pydantic import BaseModel, Field
from supabase import Client

from app.dependencies import get_db, require_faculty
from app.schemas import (
    RequestResponse,
    RequestStatus,
    RequestStatusUpdate,
    StudentResponse,
    UserResponse,
)
from app.services.workflow_service import (
    enrich_request,
    enrich_requests,
    process_faculty_decision,
)

router = APIRouter(prefix="/faculty", tags=["Faculty"])

STUDENT_COLUMNS = "student_id, dept_id, faculty_id, section, name, cr, academic_year"


class AssignCRRequest(BaseModel):
    student_id: int = Field(..., gt=0)
    cr: bool = True


def _get_faculty_or_404(db: Client, faculty_id: int) -> dict[str, Any]:
    res = (
        db.table("faculty")
        .select("faculty_id, dept_id, name, role, assigned_sections")
        .eq("faculty_id", faculty_id)
        .limit(1)
        .execute()
    )
    if not res.data:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Faculty profile not found.",
        )
    return res.data[0]


@router.get("/students", response_model=list[StudentResponse])
def list_assigned_students(
    section: Optional[str] = Query(default=None, max_length=20),
    academic_year: Optional[str] = Query(default=None, max_length=20),
    cr: Optional[bool] = Query(default=None),
    limit: int = Query(default=100, ge=1, le=100),
    offset: int = Query(default=0, ge=0),
    current_user: UserResponse = Depends(require_faculty),
    db: Client = Depends(get_db),
) -> list[dict[str, Any]]:
    """List students belonging to the faculty member's department and assigned sections."""
    faculty = _get_faculty_or_404(db, current_user.id)
    assigned = list(faculty.get("assigned_sections") or [])
    if not assigned:
        return []

    query = (
        db.table("students")
        .select(STUDENT_COLUMNS)
        .eq("dept_id", faculty["dept_id"])
    )

    if section is not None:
        normalized_section = section.strip().upper()
        if normalized_section not in set(assigned):
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail="You are not assigned to this section.",
            )
        query = query.eq("section", normalized_section)
    else:
        query = query.in_("section", assigned)

    if academic_year is not None:
        query = query.eq("academic_year", academic_year.strip())
    if cr is not None:
        query = query.eq("cr", cr)

    res = (
        query.order("section", desc=False)
        .order("academic_year", desc=False)
        .order("student_id", desc=False)
        .range(offset, offset + limit - 1)
        .execute()
    )
    return res.data or []


@router.get("/requests", response_model=list[RequestResponse])
def list_assigned_requests(
    req_status: Optional[RequestStatus] = Query(default=None),
    limit: int = Query(default=50, ge=1, le=100),
    offset: int = Query(default=0, ge=0),
    current_user: UserResponse = Depends(require_faculty),
    db: Client = Depends(get_db),
) -> list[dict[str, Any]]:
    """List requests assigned to the authenticated faculty member within their assigned sections."""
    faculty = _get_faculty_or_404(db, current_user.id)
    assigned = list(faculty.get("assigned_sections") or [])
    if not assigned:
        return []

    query = (
        db.table("requests")
        .select("*, students!inner(dept_id, section)")
        .eq("fac_id", faculty["faculty_id"])
        .eq("students.dept_id", faculty["dept_id"])
        .in_("students.section", assigned)
    )
    if req_status is not None:
        query = query.eq("req_status", req_status)

    res = (
        query.order("created_at", desc=True)
        .range(offset, offset + limit - 1)
        .execute()
    )
    return enrich_requests(db, res.data or [])


@router.post("/requests/{req_id}/decision", response_model=RequestResponse)
def decide_request(
    req_id: int,
    payload: RequestStatusUpdate,
    current_user: UserResponse = Depends(require_faculty),
    db: Client = Depends(get_db),
) -> dict[str, Any]:
    """Approve (forward to HOD) or reject a request assigned to this faculty member."""
    updated = process_faculty_decision(
        db=db,
        req_id=req_id,
        faculty_id=current_user.id,
        approved=payload.approved,
    )
    return enrich_request(db, updated)


@router.post("/assign-cr", response_model=StudentResponse)
def assign_or_revoke_cr(
    payload: AssignCRRequest,
    current_user: UserResponse = Depends(require_faculty),
    db: Client = Depends(get_db),
) -> dict[str, Any]:
    """Assign or revoke CR status for a student in the faculty's assigned sections (max 2 CRs per section/year)."""
    faculty = _get_faculty_or_404(db, current_user.id)

    student_res = (
        db.table("students")
        .select(STUDENT_COLUMNS)
        .eq("student_id", payload.student_id)
        .limit(1)
        .execute()
    )
    if not student_res.data:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Student not found.",
        )
    student = student_res.data[0]

    if student["dept_id"] != faculty["dept_id"]:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="You can only manage CRs within your own department.",
        )

    assigned = set(faculty.get("assigned_sections") or [])
    if student["section"] not in assigned:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="You are not assigned to this student's section.",
        )

    if payload.cr and not student["cr"]:
        cr_res = (
            db.table("students")
            .select("student_id", count="exact")
            .eq("dept_id", student["dept_id"])
            .eq("section", student["section"])
            .eq("academic_year", student["academic_year"])
            .eq("cr", True)
            .neq("student_id", student["student_id"])
            .execute()
        )
        if (cr_res.count or 0) >= 2:
            raise HTTPException(
                status_code=status.HTTP_409_CONFLICT,
                detail="Maximum two CRs are allowed per section and academic year.",
            )

    try:
        updated = (
            db.table("students")
            .update({"cr": payload.cr})
            .eq("student_id", student["student_id"])
            .execute()
        )
    except APIError:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="Maximum two CRs are allowed per section and academic year.",
        )

    return updated.data[0]
