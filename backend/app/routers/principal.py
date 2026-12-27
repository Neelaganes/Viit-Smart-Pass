from typing import Any, Optional

from fastapi import APIRouter, Depends, Query
from pydantic import BaseModel, Field
from supabase import Client

from app.dependencies import get_db, require_principal
from app.schemas import RequestResponse, RequestStatus, UserResponse
from app.services.workflow_service import (
    enrich_request,
    enrich_requests,
    process_principal_decision,
)

router = APIRouter(prefix="/principal", tags=["Principal"])


class PrincipalActionRequest(BaseModel):
    req_id: int = Field(..., gt=0)


@router.get("/requests", response_model=list[RequestResponse])
def list_internship_requests(
    req_status: Optional[RequestStatus] = Query(default="PENDING_PRINCIPAL"),
    dept_id: Optional[int] = Query(default=None, gt=0),
    limit: int = Query(default=50, ge=1, le=100),
    offset: int = Query(default=0, ge=0),
    _: UserResponse = Depends(require_principal),
    db: Client = Depends(get_db),
) -> list[dict[str, Any]]:
    """List INTERNSHIP requests across all departments (defaults to PENDING_PRINCIPAL)."""
    if dept_id is not None:
        query = (
            db.table("requests")
            .select("*, students!inner(dept_id)")
            .eq("req_type", "INTERNSHIP")
            .eq("students.dept_id", dept_id)
        )
    else:
        query = db.table("requests").select("*").eq("req_type", "INTERNSHIP")

    if req_status is not None:
        query = query.eq("req_status", req_status)

    res = (
        query.order("created_at", desc=True)
        .range(offset, offset + limit - 1)
        .execute()
    )
    return enrich_requests(db, res.data or [])


@router.post("/approve", response_model=RequestResponse)
def approve_internship_request(
    payload: PrincipalActionRequest,
    _: UserResponse = Depends(require_principal),
    db: Client = Depends(get_db),
) -> dict[str, Any]:
    """Grant final Principal approval to an INTERNSHIP request in PENDING_PRINCIPAL."""
    updated = process_principal_decision(
        db=db,
        req_id=payload.req_id,
        approved=True,
    )
    return enrich_request(db, updated)


@router.post("/reject", response_model=RequestResponse)
def reject_internship_request(
    payload: PrincipalActionRequest,
    _: UserResponse = Depends(require_principal),
    db: Client = Depends(get_db),
) -> dict[str, Any]:
    """Reject an INTERNSHIP request in PENDING_PRINCIPAL."""
    updated = process_principal_decision(
        db=db,
        req_id=payload.req_id,
        approved=False,
    )
    return enrich_request(db, updated)
