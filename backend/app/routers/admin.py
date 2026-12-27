from datetime import datetime, timezone
from typing import Any, Optional

from fastapi import APIRouter, Depends, HTTPException, Query, Response, status
from postgrest.exceptions import APIError
from supabase import Client

from app.dependencies import get_db, require_admin
from app.schemas import (
    DepartmentCreate,
    DepartmentResponse,
    DepartmentUpdate,
    FacultyCreate,
    FacultyResponse,
    FacultyRole,
    FacultySectionAssign,
    FacultyUpdate,
    StudentCreate,
    StudentResponse,
    StudentUpdate,
)
from app.security import hash_password

router = APIRouter(
    prefix="/admin",
    tags=["Admin"],
    dependencies=[Depends(require_admin)],
)

DEPT_COLUMNS = "dept_id, dept_name, total_dept_sections, dept_sections"
FACULTY_COLUMNS = "faculty_id, dept_id, name, role, assigned_sections"
STUDENT_COLUMNS = "student_id, dept_id, faculty_id, section, name, cr, academic_year"


def _get_department_or_404(db: Client, dept_id: int) -> dict[str, Any]:
    res = (
        db.table("departments")
        .select(DEPT_COLUMNS)
        .eq("dept_id", dept_id)
        .limit(1)
        .execute()
    )
    if not res.data:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Department not found.",
        )
    return res.data[0]


def _get_faculty_or_404(db: Client, faculty_id: int) -> dict[str, Any]:
    res = (
        db.table("faculty")
        .select(FACULTY_COLUMNS)
        .eq("faculty_id", faculty_id)
        .limit(1)
        .execute()
    )
    if not res.data:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Faculty member not found.",
        )
    return res.data[0]


def _get_student_or_404(db: Client, student_id: int) -> dict[str, Any]:
    res = (
        db.table("students")
        .select(STUDENT_COLUMNS)
        .eq("student_id", student_id)
        .limit(1)
        .execute()
    )
    if not res.data:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Student not found.",
        )
    return res.data[0]


def _validate_sections_in_department(dept: dict[str, Any], sections: list[str]) -> None:
    valid = set(dept.get("dept_sections") or [])
    invalid = [s for s in sections if s not in valid]
    if invalid:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"Invalid sections for department '{dept['dept_name']}': {invalid}.",
        )


def _execute_or_conflict(fn, conflict_detail: str):
    try:
        return fn()
    except APIError:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail=conflict_detail,
        )


# ---------------------------------------------------------------------------
# Departments CRUD
# ---------------------------------------------------------------------------

@router.get("/departments", response_model=list[DepartmentResponse])
def list_departments(
    limit: int = Query(default=50, ge=1, le=100),
    offset: int = Query(default=0, ge=0),
    db: Client = Depends(get_db),
) -> list[dict[str, Any]]:
    res = (
        db.table("departments")
        .select(DEPT_COLUMNS)
        .order("dept_id", desc=False)
        .range(offset, offset + limit - 1)
        .execute()
    )
    return res.data or []


@router.get("/departments/{dept_id}", response_model=DepartmentResponse)
def get_department(
    dept_id: int,
    db: Client = Depends(get_db),
) -> dict[str, Any]:
    return _get_department_or_404(db, dept_id)


@router.post(
    "/departments",
    response_model=DepartmentResponse,
    status_code=status.HTTP_201_CREATED,
)
def create_department(
    payload: DepartmentCreate,
    db: Client = Depends(get_db),
) -> dict[str, Any]:
    res = _execute_or_conflict(
        lambda: db.table("departments")
        .insert(
            {
                "dept_name": payload.dept_name,
                "dept_sections": payload.dept_sections,
                "total_dept_sections": len(payload.dept_sections),
            }
        )
        .execute(),
        "Department with this name already exists.",
    )
    return res.data[0]


@router.put("/departments/{dept_id}", response_model=DepartmentResponse)
def update_department(
    dept_id: int,
    payload: DepartmentUpdate,
    db: Client = Depends(get_db),
) -> dict[str, Any]:
    _get_department_or_404(db, dept_id)
    updates: dict[str, Any] = {}
    if payload.dept_name is not None:
        updates["dept_name"] = payload.dept_name
    if payload.dept_sections is not None:
        updates["dept_sections"] = payload.dept_sections
        updates["total_dept_sections"] = len(payload.dept_sections)

    if not updates:
        return _get_department_or_404(db, dept_id)

    res = _execute_or_conflict(
        lambda: db.table("departments")
        .update(updates)
        .eq("dept_id", dept_id)
        .execute(),
        "Unable to update department due to a conflict.",
    )
    return res.data[0]


@router.delete("/departments/{dept_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_department(
    dept_id: int,
    db: Client = Depends(get_db),
) -> Response:
    _get_department_or_404(db, dept_id)
    _execute_or_conflict(
        lambda: db.table("departments").delete().eq("dept_id", dept_id).execute(),
        "Cannot delete department while faculty or students belong to it.",
    )
    return Response(status_code=status.HTTP_204_NO_CONTENT)


# ---------------------------------------------------------------------------
# Faculty / HOD CRUD & Section Assignment
# ---------------------------------------------------------------------------

@router.get("/faculty", response_model=list[FacultyResponse])
def list_faculty(
    dept_id: Optional[int] = Query(default=None, gt=0),
    role: Optional[FacultyRole] = Query(default=None),
    limit: int = Query(default=50, ge=1, le=100),
    offset: int = Query(default=0, ge=0),
    db: Client = Depends(get_db),
) -> list[dict[str, Any]]:
    query = db.table("faculty").select(FACULTY_COLUMNS)
    if dept_id is not None:
        query = query.eq("dept_id", dept_id)
    if role is not None:
        query = query.eq("role", role)
    res = (
        query.order("faculty_id", desc=False)
        .range(offset, offset + limit - 1)
        .execute()
    )
    return res.data or []


@router.get("/faculty/{faculty_id}", response_model=FacultyResponse)
def get_faculty(
    faculty_id: int,
    db: Client = Depends(get_db),
) -> dict[str, Any]:
    return _get_faculty_or_404(db, faculty_id)


@router.post(
    "/faculty",
    response_model=FacultyResponse,
    status_code=status.HTTP_201_CREATED,
)
def create_faculty(
    payload: FacultyCreate,
    db: Client = Depends(get_db),
) -> dict[str, Any]:
    dept = _get_department_or_404(db, payload.dept_id)
    if payload.assigned_sections:
        _validate_sections_in_department(dept, payload.assigned_sections)

    res = _execute_or_conflict(
        lambda: db.table("faculty")
        .insert(
            {
                "name": payload.name,
                "password_hash": hash_password(payload.password),
                "dept_id": payload.dept_id,
                "role": payload.role,
                "assigned_sections": payload.assigned_sections,
            }
        )
        .execute(),
        "Unable to create faculty member due to a conflict.",
    )
    row = res.data[0]
    row.pop("password_hash", None)
    return row


@router.put("/faculty/{faculty_id}", response_model=FacultyResponse)
def update_faculty(
    faculty_id: int,
    payload: FacultyUpdate,
    db: Client = Depends(get_db),
) -> dict[str, Any]:
    faculty = _get_faculty_or_404(db, faculty_id)
    target_dept_id = payload.dept_id if payload.dept_id is not None else faculty["dept_id"]
    dept = _get_department_or_404(db, target_dept_id)

    updates: dict[str, Any] = {}
    if payload.assigned_sections is not None:
        _validate_sections_in_department(dept, payload.assigned_sections)
        updates["assigned_sections"] = payload.assigned_sections
    elif payload.dept_id is not None and faculty.get("assigned_sections"):
        _validate_sections_in_department(dept, list(faculty["assigned_sections"]))

    if payload.name is not None:
        updates["name"] = payload.name
    if payload.password is not None:
        updates["password_hash"] = hash_password(payload.password)
    if payload.dept_id is not None:
        updates["dept_id"] = payload.dept_id
    if payload.role is not None:
        updates["role"] = payload.role

    if not updates:
        return faculty

    res = _execute_or_conflict(
        lambda: db.table("faculty")
        .update(updates)
        .eq("faculty_id", faculty_id)
        .execute(),
        "Unable to update faculty member (check dependent student records).",
    )
    row = res.data[0]
    row.pop("password_hash", None)
    return row


@router.put("/faculty/{faculty_id}/sections", response_model=FacultyResponse)
def assign_faculty_sections(
    faculty_id: int,
    payload: FacultySectionAssign,
    db: Client = Depends(get_db),
) -> dict[str, Any]:
    faculty = _get_faculty_or_404(db, faculty_id)
    dept = _get_department_or_404(db, faculty["dept_id"])
    _validate_sections_in_department(dept, payload.assigned_sections)

    res = _execute_or_conflict(
        lambda: db.table("faculty")
        .update({"assigned_sections": payload.assigned_sections})
        .eq("faculty_id", faculty_id)
        .execute(),
        "Unable to assign sections to faculty member.",
    )
    row = res.data[0]
    row.pop("password_hash", None)
    return row


@router.delete("/faculty/{faculty_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_faculty(
    faculty_id: int,
    db: Client = Depends(get_db),
) -> Response:
    _get_faculty_or_404(db, faculty_id)
    _execute_or_conflict(
        lambda: db.table("faculty").delete().eq("faculty_id", faculty_id).execute(),
        "Cannot delete faculty member while students or requests reference them.",
    )
    return Response(status_code=status.HTTP_204_NO_CONTENT)


# ---------------------------------------------------------------------------
# Students CRUD
# ---------------------------------------------------------------------------

@router.get("/students", response_model=list[StudentResponse])
def list_students(
    dept_id: Optional[int] = Query(default=None, gt=0),
    section: Optional[str] = Query(default=None, max_length=20),
    academic_year: Optional[str] = Query(default=None, max_length=20),
    cr: Optional[bool] = Query(default=None),
    limit: int = Query(default=50, ge=1, le=100),
    offset: int = Query(default=0, ge=0),
    db: Client = Depends(get_db),
) -> list[dict[str, Any]]:
    query = db.table("students").select(STUDENT_COLUMNS)
    if dept_id is not None:
        query = query.eq("dept_id", dept_id)
    if section is not None:
        query = query.eq("section", section.strip().upper())
    if academic_year is not None:
        query = query.eq("academic_year", academic_year.strip())
    if cr is not None:
        query = query.eq("cr", cr)
    res = (
        query.order("student_id", desc=False)
        .range(offset, offset + limit - 1)
        .execute()
    )
    return res.data or []


@router.get("/students/{student_id}", response_model=StudentResponse)
def get_student(
    student_id: int,
    db: Client = Depends(get_db),
) -> dict[str, Any]:
    return _get_student_or_404(db, student_id)


@router.post(
    "/students",
    response_model=StudentResponse,
    status_code=status.HTTP_201_CREATED,
)
def create_student(
    payload: StudentCreate,
    db: Client = Depends(get_db),
) -> dict[str, Any]:
    dept = _get_department_or_404(db, payload.dept_id)
    _validate_sections_in_department(dept, [payload.section])

    faculty = _get_faculty_or_404(db, payload.faculty_id)
    if faculty["dept_id"] != payload.dept_id:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Assigned faculty must belong to the same department as the student.",
        )

    res = _execute_or_conflict(
        lambda: db.table("students")
        .insert(
            {
                "name": payload.name,
                "password_hash": hash_password(payload.password),
                "dept_id": payload.dept_id,
                "faculty_id": payload.faculty_id,
                "section": payload.section,
                "academic_year": payload.academic_year,
                "cr": payload.cr,
            }
        )
        .execute(),
        "Unable to create student (check CR limit of max 2 per section/year).",
    )
    row = res.data[0]
    row.pop("password_hash", None)
    return row


@router.put("/students/{student_id}", response_model=StudentResponse)
def update_student(
    student_id: int,
    payload: StudentUpdate,
    db: Client = Depends(get_db),
) -> dict[str, Any]:
    student = _get_student_or_404(db, student_id)

    target_dept_id = payload.dept_id if payload.dept_id is not None else student["dept_id"]
    target_faculty_id = payload.faculty_id if payload.faculty_id is not None else student["faculty_id"]
    target_section = payload.section if payload.section is not None else student["section"]

    dept = _get_department_or_404(db, target_dept_id)
    _validate_sections_in_department(dept, [target_section])

    faculty = _get_faculty_or_404(db, target_faculty_id)
    if faculty["dept_id"] != target_dept_id:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Assigned faculty must belong to the same department as the student.",
        )

    updates: dict[str, Any] = {
        "dept_id": target_dept_id,
        "faculty_id": target_faculty_id,
        "section": target_section,
    }
    if payload.name is not None:
        updates["name"] = payload.name
    if payload.password is not None:
        updates["password_hash"] = hash_password(payload.password)
    if payload.academic_year is not None:
        updates["academic_year"] = payload.academic_year
    if payload.cr is not None:
        updates["cr"] = payload.cr

    res = _execute_or_conflict(
        lambda: db.table("students")
        .update(updates)
        .eq("student_id", student_id)
        .execute(),
        "Unable to update student (check CR limit of max 2 per section/year).",
    )

    # Reassign only PENDING_FACULTY requests to the new faculty; keep reviewed requests as audit history.
    if target_faculty_id != student["faculty_id"]:
        db.table("requests").update(
            {
                "fac_id": target_faculty_id,
                "updated_at": datetime.now(timezone.utc).isoformat(),
            }
        ).eq("student_id", student_id).eq("req_status", "PENDING_FACULTY").execute()

    row = res.data[0]
    row.pop("password_hash", None)
    return row


@router.delete("/students/{student_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_student(
    student_id: int,
    db: Client = Depends(get_db),
) -> Response:
    _get_student_or_404(db, student_id)
    _execute_or_conflict(
        lambda: db.table("students").delete().eq("student_id", student_id).execute(),
        "Cannot delete student while permission requests reference them.",
    )
    return Response(status_code=status.HTTP_204_NO_CONTENT)
