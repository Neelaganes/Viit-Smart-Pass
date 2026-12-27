from datetime import timedelta

from fastapi import HTTPException, status
from supabase import Client

from app.schemas import LoginRequest, TokenResponse, UserResponse
from app.security import (
    ACCESS_TOKEN_EXPIRE_MINUTES,
    create_access_token,
    verify_password,
)


def _invalid_credentials() -> HTTPException:
    return HTTPException(
        status_code=status.HTTP_401_UNAUTHORIZED,
        detail="Invalid credentials.",
        headers={"WWW-Authenticate": "Bearer"},
    )


def _parse_positive_id(identifier: str) -> int | None:
    try:
        value = int(identifier)
        return value if value > 0 else None
    except (TypeError, ValueError):
        return None


def _build_token_response(user: UserResponse) -> TokenResponse:
    token_payload = {
        "sub": str(user.id),
        "role": user.role,
    }
    if user.dept_id is not None:
        token_payload["dept_id"] = user.dept_id

    access_token = create_access_token(
        data=token_payload,
        expires_delta=timedelta(minutes=ACCESS_TOKEN_EXPIRE_MINUTES),
    )

    return TokenResponse(
        access_token=access_token,
        token_type="bearer",
        expires_in=ACCESS_TOKEN_EXPIRE_MINUTES * 60,
        user=user,
    )


def authenticate_admin_credentials(db: Client, username: str, password: str) -> TokenResponse:
    """Authenticate an ADMIN or PRINCIPAL account using username and password only."""
    cleaned_username = username.strip().lower()
    if not cleaned_username:
        raise _invalid_credentials()

    res = (
        db.table("admins")
        .select("admin_id, username, password_hash, role")
        .eq("username", cleaned_username)
        .limit(1)
        .execute()
    )
    if not res.data:
        raise _invalid_credentials()
    admin = res.data[0]
    if admin["role"] not in {"ADMIN", "PRINCIPAL"}:
        raise _invalid_credentials()
    if not verify_password(password, admin["password_hash"]):
        raise _invalid_credentials()

    user = UserResponse(
        id=admin["admin_id"],
        role=admin["role"],
        name=admin["username"],
        username=admin["username"],
    )
    return _build_token_response(user)


def authenticate_user(db: Client, credentials: LoginRequest) -> TokenResponse:
    """Authenticate against students, faculty, or admins via Supabase and return a signed JWT."""
    role = credentials.role
    identifier = credentials.identifier.strip()
    password = credentials.password

    if role == "STUDENT":
        student_id = _parse_positive_id(identifier)
        if student_id is None:
            raise _invalid_credentials()

        res = (
            db.table("students")
            .select("student_id, password_hash, name, dept_id, section, academic_year, cr")
            .eq("student_id", student_id)
            .limit(1)
            .execute()
        )
        if not res.data:
            raise _invalid_credentials()
        student = res.data[0]
        if not verify_password(password, student["password_hash"]):
            raise _invalid_credentials()

        user = UserResponse(
            id=student["student_id"],
            role="CR" if student["cr"] else "STUDENT",
            name=student["name"],
            dept_id=student["dept_id"],
            section=student["section"],
            academic_year=student["academic_year"],
            cr=student["cr"],
        )
        return _build_token_response(user)

    if role in {"FACULTY", "HOD"}:
        faculty_id = _parse_positive_id(identifier)
        if faculty_id is None:
            raise _invalid_credentials()

        res = (
            db.table("faculty")
            .select("faculty_id, password_hash, name, dept_id, role, assigned_sections")
            .eq("faculty_id", faculty_id)
            .eq("role", role)
            .limit(1)
            .execute()
        )
        if not res.data:
            raise _invalid_credentials()
        faculty = res.data[0]
        if not verify_password(password, faculty["password_hash"]):
            raise _invalid_credentials()

        user = UserResponse(
            id=faculty["faculty_id"],
            role=faculty["role"],
            name=faculty["name"],
            dept_id=faculty["dept_id"],
            assigned_sections=list(faculty.get("assigned_sections") or []),
        )
        return _build_token_response(user)

    if role in {"ADMIN", "PRINCIPAL"}:
        username = identifier.lower()
        res = (
            db.table("admins")
            .select("admin_id, username, password_hash, role")
            .eq("username", username)
            .eq("role", role)
            .limit(1)
            .execute()
        )
        if not res.data:
            raise _invalid_credentials()
        admin = res.data[0]
        if not verify_password(password, admin["password_hash"]):
            raise _invalid_credentials()

        user = UserResponse(
            id=admin["admin_id"],
            role=admin["role"],
            name=admin["username"],
            username=admin["username"],
        )
        return _build_token_response(user)

    raise _invalid_credentials()
