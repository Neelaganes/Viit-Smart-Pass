from typing import Union

from fastapi import APIRouter, Depends
from supabase import Client

from app.dependencies import get_current_user, get_db
from app.schemas import AdminLoginRequest, LoginRequest, TokenResponse, UserResponse
from app.services.auth_service import authenticate_admin_credentials, authenticate_user

router = APIRouter(prefix="/auth", tags=["Authentication"])


@router.post("/login", response_model=TokenResponse)
def login(
    credentials: Union[LoginRequest, AdminLoginRequest],
    db: Client = Depends(get_db),
) -> TokenResponse:
    """Authenticate using {identifier, password, role} (college portal) or {username, password} (admin/principal)."""
    if isinstance(credentials, AdminLoginRequest):
        return authenticate_admin_credentials(db, credentials.username, credentials.password)
    return authenticate_user(db, credentials)


@router.get("/me", response_model=UserResponse)
def read_current_user(
    current_user: UserResponse = Depends(get_current_user),
) -> UserResponse:
    """Return the currently authenticated user's profile details."""
    return current_user
