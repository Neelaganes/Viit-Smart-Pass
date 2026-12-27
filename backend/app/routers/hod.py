from datetime import datetime, timezone
from typing import Any, Optional

from fastapi import APIRouter, Depends, HTTPException, Query, status
from supabase import Client

from app.dependencies import get_db, require_hod
from app.schemas import (
    DepartmentResponse,
    RequestResponse,
    RequestStatus,
    RequestStatusUpdate,
    RequestType,
    UserResponse,
)
from app.services.workflow_service import (
    enrich_request,
    enrich_requests,
    process_hod_decision,
)

router = APIRouter(prefix="/hod", tags=["HOD"])


def _require_hod_dept(current_user: UserResponse) -> int:
    if current_user.dept_id is None:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="HOD department assignment is missing.",
        )
    return current_user.dept_id


def _scoped_requests_query(
    db: Client,
    dept_id: int,
    section: Optional[str] = None,
    academic_year: Optional[str] = None,
):
    """Build a PostgREST INNER-joined request query scoped by student department/section/year."""
    query = (
        db.table("requests")
        .select("*, students!inner(dept_id, section, academic_year)")
        .eq("students.dept_id", dept_id)
    )
    if section is not None:
        query = query.eq("students.section", section.strip().upper())
    if academic_year is not None:
        query = query.eq("students.academic_year", academic_year.strip())
    return query


@router.get("/department", response_model=DepartmentResponse)
def read_hod_department(
    current_user: UserResponse = Depends(require_hod),
    db: Client = Depends(get_db),
) -> dict[str, Any]:
    """Return the HOD's department details including all configured sections."""
    dept_id = _require_hod_dept(current_user)
    res = (
        db.table("departments")
        .select("dept_id, dept_name, total_dept_sections, dept_sections")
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


@router.get("/requests", response_model=list[RequestResponse])
def list_department_requests(
    req_status: Optional[RequestStatus] = Query(default="PENDING_HOD"),
    req_type: Optional[RequestType] = Query(default=None),
    section: Optional[str] = Query(default=None, max_length=20),
    academic_year: Optional[str] = Query(default=None, max_length=20),
    limit: int = Query(default=50, ge=1, le=100),
    offset: int = Query(default=0, ge=0),
    current_user: UserResponse = Depends(require_hod),
    db: Client = Depends(get_db),
) -> list[dict[str, Any]]:
    """List faculty-approved (or filtered) requests for the HOD's own department."""
    dept_id = _require_hod_dept(current_user)
    query = _scoped_requests_query(db, dept_id, section, academic_year)
    if req_status is not None:
        query = query.eq("req_status", req_status)
    if req_type is not None:
        query = query.eq("req_type", req_type)

    res = (
        query.order("created_at", desc=True)
        .range(offset, offset + limit - 1)
        .execute()
    )
    return enrich_requests(db, res.data or [])


@router.get("/approved-permissions", response_model=list[RequestResponse])
def list_department_approved_permissions(
    section: Optional[str] = Query(default=None, max_length=20),
    academic_year: Optional[str] = Query(default=None, max_length=20),
    req_type: Optional[RequestType] = Query(default=None),
    active_only: bool = Query(default=False),
    limit: int = Query(default=50, ge=1, le=100),
    offset: int = Query(default=0, ge=0),
    current_user: UserResponse = Depends(require_hod),
    db: Client = Depends(get_db),
) -> list[dict[str, Any]]:
    """View approved permissions across sections and academic years within the HOD's department."""
    dept_id = _require_hod_dept(current_user)
    query = _scoped_requests_query(db, dept_id, section, academic_year).eq("req_status", "APPROVED")
    if req_type is not None:
        query = query.eq("req_type", req_type)
    if active_only:
        now = datetime.now(timezone.utc).isoformat()
        query = query.lte("from_datetime", now).gte("to_datetime", now)

    res = (
        query.order("from_datetime", desc=True)
        .range(offset, offset + limit - 1)
        .execute()
    )
    return enrich_requests(db, res.data or [])


@router.post("/requests/{req_id}/decision", response_model=RequestResponse)
def decide_request(
    req_id: int,
    payload: RequestStatusUpdate,
    current_user: UserResponse = Depends(require_hod),
    db: Client = Depends(get_db),
) -> dict[str, Any]:
    """Approve (forward INTERNSHIP to Principal or finalize others) or reject a department request."""
    dept_id = _require_hod_dept(current_user)
    updated = process_hod_decision(
        db=db,
        req_id=req_id,
        hod_dept_id=dept_id,
        approved=payload.approved,
    )
    return enrich_request(db, updated)
