from typing import Any

from fastapi import APIRouter, Depends, HTTPException, status
from supabase import Client

from app.dependencies import get_current_user, get_db, require_student
from app.schemas import RequestCreate, RequestResponse, RequestStatusUpdate, UserResponse
from app.services.workflow_service import (
    create_request,
    enrich_request,
    is_permission_active,
    process_faculty_decision,
    process_hod_decision,
    process_principal_decision,
)

router = APIRouter(prefix="/requests", tags=["Requests"])


def _get_student_brief(db: Client, student_id: int) -> dict[str, Any] | None:
    res = (
        db.table("students")
        .select("student_id, dept_id, section, academic_year")
        .eq("student_id", student_id)
        .limit(1)
        .execute()
    )
    return res.data[0] if res.data else None


@router.post(
    "/create",
    response_model=RequestResponse,
    status_code=status.HTTP_201_CREATED,
)
def create_permission_request(
    payload: RequestCreate,
    current_user: UserResponse = Depends(require_student),
    db: Client = Depends(get_db),
) -> dict[str, Any]:
    """Create a new permission request for the authenticated student (starts at PENDING_FACULTY)."""
    created = create_request(db=db, student_id=current_user.id, payload=payload)
    return enrich_request(db, created)


@router.get("/{req_id}", response_model=RequestResponse)
def get_request_by_id(
    req_id: int,
    current_user: UserResponse = Depends(get_current_user),
    db: Client = Depends(get_db),
) -> dict[str, Any]:
    """Retrieve a single permission request if the authenticated user is authorized to view it."""
    res = db.table("requests").select("*").eq("req_id", req_id).limit(1).execute()
    if not res.data:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Request not found.",
        )
    req = res.data[0]
    role = current_user.role

    if role == "ADMIN":
        return enrich_request(db, req)

    if role == "PRINCIPAL":
        if req["req_type"] == "INTERNSHIP":
            return enrich_request(db, req)
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Principals can only view INTERNSHIP requests.",
        )

    if role == "FACULTY":
        if req["fac_id"] == current_user.id:
            return enrich_request(db, req)
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="You are not authorized to view this request.",
        )

    if role == "HOD":
        student = _get_student_brief(db, req["student_id"])
        if student and current_user.dept_id is not None and student["dept_id"] == current_user.dept_id:
            return enrich_request(db, req)
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="You can only view requests from your own department.",
        )

    if role == "STUDENT":
        if req["student_id"] == current_user.id:
            return enrich_request(db, req)
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="You can only view your own requests.",
        )

    if role == "CR":
        if req["student_id"] == current_user.id:
            return enrich_request(db, req)
        student = _get_student_brief(db, req["student_id"])
        if (
            student
            and student["dept_id"] == current_user.dept_id
            and student["section"] == current_user.section
            and student["academic_year"] == current_user.academic_year
            and is_permission_active(req)
        ):
            return enrich_request(db, req)
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="You are not authorized to view this request.",
        )

    raise HTTPException(
        status_code=status.HTTP_403_FORBIDDEN,
        detail="You are not authorized to view this request.",
    )


@router.patch("/{req_id}/status", response_model=RequestResponse)
def update_request_status(
    req_id: int,
    payload: RequestStatusUpdate,
    current_user: UserResponse = Depends(get_current_user),
    db: Client = Depends(get_db),
) -> dict[str, Any]:
    """Process an authorized approval or rejection transition based on the caller's role."""
    role = current_user.role

    if role == "FACULTY":
        updated = process_faculty_decision(
            db=db,
            req_id=req_id,
            faculty_id=current_user.id,
            approved=payload.approved,
        )
        return enrich_request(db, updated)

    if role == "HOD":
        if current_user.dept_id is None:
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail="HOD department assignment is missing.",
            )
        updated = process_hod_decision(
            db=db,
            req_id=req_id,
            hod_dept_id=current_user.dept_id,
            approved=payload.approved,
        )
        return enrich_request(db, updated)

    if role == "PRINCIPAL":
        updated = process_principal_decision(
            db=db,
            req_id=req_id,
            approved=payload.approved,
        )
        return enrich_request(db, updated)

    raise HTTPException(
        status_code=status.HTTP_403_FORBIDDEN,
        detail="You do not have permission to update request status.",
    )
