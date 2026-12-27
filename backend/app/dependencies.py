from collections.abc import Callable

import jwt
from fastapi import Depends, HTTPException, status
from fastapi.security import HTTPAuthorizationCredentials, HTTPBearer
from supabase import Client

from app.database import get_db
from app.schemas import UserResponse
from app.security import decode_access_token

__all__ = [
    "get_db",
    "get_current_user",
    "require_roles",
    "require_student",
    "require_cr",
    "require_faculty",
    "require_hod",
    "require_faculty_or_hod",
    "require_admin",
    "require_principal",
]

bearer_scheme = HTTPBearer(auto_error=False)

VALID_ROLES = {"STUDENT", "CR", "FACULTY", "HOD", "ADMIN", "PRINCIPAL"}


def _unauthorized(detail: str = "Invalid or expired authentication token.") -> HTTPException:
    return HTTPException(
        status_code=status.HTTP_401_UNAUTHORIZED,
        detail=detail,
        headers={"WWW-Authenticate": "Bearer"},
    )


def get_current_user(
    credentials: HTTPAuthorizationCredentials | None = Depends(bearer_scheme),
    db: Client = Depends(get_db),
) -> UserResponse:
    """Validate the Bearer JWT and return the live authenticated user from Supabase."""
    if credentials is None or credentials.scheme.lower() != "bearer":
        raise _unauthorized("Authentication credentials were not provided.")

    try:
        payload = decode_access_token(credentials.credentials)
    except jwt.ExpiredSignatureError:
        raise _unauthorized("Token has expired.")
    except jwt.InvalidTokenError:
        raise _unauthorized()

    sub = payload.get("sub")
    token_role = payload.get("role")

    if not sub or token_role not in VALID_ROLES:
        raise _unauthorized()

    try:
        user_id = int(sub)
    except (TypeError, ValueError):
        raise _unauthorized()

    if user_id <= 0:
        raise _unauthorized()

    # Re-fetch from the role-specific table to prevent cross-table ID collisions
    # and ensure revoked/changed privileges take effect immediately.
    if token_role in {"STUDENT", "CR"}:
        res = (
            db.table("students")
            .select("student_id, name, dept_id, section, academic_year, cr")
            .eq("student_id", user_id)
            .limit(1)
            .execute()
        )
        if not res.data:
            raise _unauthorized("User account not found.")
        student = res.data[0]
        live_role = "CR" if student["cr"] else "STUDENT"
        return UserResponse(
            id=student["student_id"],
            role=live_role,
            name=student["name"],
            dept_id=student["dept_id"],
            section=student["section"],
            academic_year=student["academic_year"],
            cr=student["cr"],
        )

    if token_role in {"FACULTY", "HOD"}:
        res = (
            db.table("faculty")
            .select("faculty_id, name, dept_id, role, assigned_sections")
            .eq("faculty_id", user_id)
            .limit(1)
            .execute()
        )
        if not res.data or res.data[0]["role"] != token_role:
            raise _unauthorized("User account not found or role mismatch.")
        faculty = res.data[0]
        return UserResponse(
            id=faculty["faculty_id"],
            role=faculty["role"],
            name=faculty["name"],
            dept_id=faculty["dept_id"],
            assigned_sections=list(faculty.get("assigned_sections") or []),
        )

    res = (
        db.table("admins")
        .select("admin_id, username, role")
        .eq("admin_id", user_id)
        .limit(1)
        .execute()
    )
    if not res.data or res.data[0]["role"] != token_role:
        raise _unauthorized("User account not found or role mismatch.")
    admin = res.data[0]
    return UserResponse(
        id=admin["admin_id"],
        role=admin["role"],
        name=admin["username"],
        username=admin["username"],
    )


def require_roles(*allowed_roles: str) -> Callable[..., UserResponse]:
    """Dependency factory enforcing that the authenticated user has one of the allowed roles."""
    allowed = set(allowed_roles)

    def _checker(current_user: UserResponse = Depends(get_current_user)) -> UserResponse:
        if current_user.role not in allowed:
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail="You do not have permission to access this resource.",
            )
        return current_user

    return _checker


require_student = require_roles("STUDENT", "CR")
require_cr = require_roles("CR")
require_faculty = require_roles("FACULTY")
require_hod = require_roles("HOD")
require_faculty_or_hod = require_roles("FACULTY", "HOD")
require_admin = require_roles("ADMIN")
require_principal = require_roles("PRINCIPAL")
