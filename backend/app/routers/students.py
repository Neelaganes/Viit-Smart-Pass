from typing import Any, Optional

from fastapi import APIRouter, Depends, HTTPException, Query, status
from supabase import Client

from app.dependencies import get_db, require_cr, require_student
from app.schemas import RequestResponse, RequestStatus, StudentResponse, UserResponse
from app.services.workflow_service import (
    enrich_requests,
    get_active_permissions_for_section,
    get_active_permissions_for_student,
)

router = APIRouter(prefix="/students", tags=["Students"])

STUDENT_COLUMNS = "student_id, dept_id, faculty_id, section, name, cr, academic_year"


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


@router.get("/me", response_model=StudentResponse)
def read_student_profile(
    current_user: UserResponse = Depends(require_student),
    db: Client = Depends(get_db),
) -> dict[str, Any]:
    """Return the authenticated student's own profile."""
    return _get_student_or_404(db, current_user.id)


@router.get("/requests", response_model=list[RequestResponse])
def list_my_requests(
    req_status: Optional[RequestStatus] = Query(default=None),
    limit: int = Query(default=50, ge=1, le=100),
    offset: int = Query(default=0, ge=0),
    current_user: UserResponse = Depends(require_student),
    db: Client = Depends(get_db),
) -> list[dict[str, Any]]:
    """List permission requests owned by the authenticated student."""
    query = (
        db.table("requests")
        .select("*")
        .eq("student_id", current_user.id)
    )
    if req_status is not None:
        query = query.eq("req_status", req_status)
    res = (
        query.order("created_at", desc=True)
        .range(offset, offset + limit - 1)
        .execute()
    )
    return enrich_requests(db, res.data or [])


@router.get("/active-permissions", response_model=list[RequestResponse])
def list_my_active_permissions(
    current_user: UserResponse = Depends(require_student),
    db: Client = Depends(get_db),
) -> list[dict[str, Any]]:
    """List currently active approved permissions for the authenticated student."""
    return enrich_requests(db, get_active_permissions_for_student(db, current_user.id))


@router.get("/cr/section-permissions", response_model=list[RequestResponse])
def list_cr_section_active_permissions(
    current_user: UserResponse = Depends(require_cr),
    db: Client = Depends(get_db),
) -> list[dict[str, Any]]:
    """List currently active approved permissions for the CR's own department, section, and academic year."""
    student = _get_student_or_404(db, current_user.id)
    if not student["cr"]:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="CR privileges are required to access section permissions.",
        )
    return enrich_requests(
        db,
        get_active_permissions_for_section(
            db=db,
            dept_id=student["dept_id"],
            section=student["section"],
            academic_year=student["academic_year"],
        ),
    )
