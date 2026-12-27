from datetime import datetime
from typing import Literal, Optional

from pydantic import BaseModel, ConfigDict, Field, field_validator, model_validator

# ---------------------------------------------------------------------------
# Shared Literal Types
# ---------------------------------------------------------------------------

LoginRole = Literal["STUDENT", "FACULTY", "HOD", "ADMIN", "PRINCIPAL"]
UserRole = Literal["STUDENT", "CR", "FACULTY", "HOD", "ADMIN", "PRINCIPAL"]
FacultyRole = Literal["FACULTY", "HOD"]
AdminRole = Literal["ADMIN", "PRINCIPAL"]

RequestType = Literal["INTERNSHIP", "HEALTH_LEAVE", "PERSONAL_LEAVE", "OTHER"]
RequestStatus = Literal[
    "PENDING_FACULTY",
    "PENDING_HOD",
    "PENDING_PRINCIPAL",
    "APPROVED",
    "REJECTED",
]


# ---------------------------------------------------------------------------
# Authentication Schemas
# ---------------------------------------------------------------------------

class LoginRequest(BaseModel):
    identifier: str = Field(
        ...,
        min_length=1,
        max_length=100,
        description="student_id for STUDENT, faculty_id for FACULTY/HOD, or username for ADMIN/PRINCIPAL",
    )
    password: str = Field(..., min_length=1, max_length=128)
    role: LoginRole

    @field_validator("identifier")
    @classmethod
    def strip_identifier(cls, value: str) -> str:
        cleaned = value.strip()
        if not cleaned:
            raise ValueError("identifier cannot be blank.")
        return cleaned


class AdminLoginRequest(BaseModel):
    username: str = Field(
        ...,
        min_length=1,
        max_length=100,
        description="Admin or Principal username",
    )
    password: str = Field(..., min_length=1, max_length=128)

    @field_validator("username")
    @classmethod
    def strip_username(cls, value: str) -> str:
        cleaned = value.strip()
        if not cleaned:
            raise ValueError("username cannot be blank.")
        return cleaned


class UserResponse(BaseModel):
    id: int
    role: UserRole
    name: str
    dept_id: Optional[int] = None
    section: Optional[str] = None
    academic_year: Optional[str] = None
    cr: Optional[bool] = None
    assigned_sections: Optional[list[str]] = None
    username: Optional[str] = None


class TokenResponse(BaseModel):
    access_token: str
    token_type: str = "bearer"
    expires_in: int
    user: UserResponse


# ---------------------------------------------------------------------------
# Department Schemas
# ---------------------------------------------------------------------------

class DepartmentBase(BaseModel):
    dept_name: str = Field(..., min_length=2, max_length=100)
    dept_sections: list[str] = Field(default_factory=list)

    @field_validator("dept_name")
    @classmethod
    def strip_dept_name(cls, value: str) -> str:
        cleaned = value.strip()
        if not cleaned:
            raise ValueError("dept_name cannot be blank.")
        return cleaned

    @field_validator("dept_sections")
    @classmethod
    def clean_sections(cls, values: list[str]) -> list[str]:
        cleaned: list[str] = []
        seen: set[str] = set()
        for item in values:
            sec = item.strip().upper()
            if not sec:
                raise ValueError("Section name cannot be empty.")
            if sec not in seen:
                seen.add(sec)
                cleaned.append(sec)
        return cleaned


class DepartmentCreate(DepartmentBase):
    pass


class DepartmentUpdate(BaseModel):
    dept_name: Optional[str] = Field(default=None, min_length=2, max_length=100)
    dept_sections: Optional[list[str]] = None

    @field_validator("dept_name")
    @classmethod
    def strip_dept_name(cls, value: Optional[str]) -> Optional[str]:
        if value is None:
            return None
        cleaned = value.strip()
        if not cleaned:
            raise ValueError("dept_name cannot be blank.")
        return cleaned

    @field_validator("dept_sections")
    @classmethod
    def clean_sections(cls, values: Optional[list[str]]) -> Optional[list[str]]:
        if values is None:
            return None
        cleaned: list[str] = []
        seen: set[str] = set()
        for item in values:
            sec = item.strip().upper()
            if not sec:
                raise ValueError("Section name cannot be empty.")
            if sec not in seen:
                seen.add(sec)
                cleaned.append(sec)
        return cleaned


class DepartmentResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    dept_id: int
    dept_name: str
    total_dept_sections: int
    dept_sections: list[str]


# ---------------------------------------------------------------------------
# Faculty Schemas
# ---------------------------------------------------------------------------

class FacultyCreate(BaseModel):
    name: str = Field(..., min_length=2, max_length=150)
    password: str = Field(..., min_length=8, max_length=128)
    dept_id: int = Field(..., gt=0)
    role: FacultyRole = "FACULTY"
    assigned_sections: list[str] = Field(default_factory=list)

    @field_validator("password")
    @classmethod
    def validate_password_bytes(cls, value: str) -> str:
        if len(value.encode("utf-8")) > 72:
            raise ValueError("Password must not exceed 72 UTF-8 bytes.")
        return value

    @field_validator("name")
    @classmethod
    def strip_name(cls, value: str) -> str:
        cleaned = value.strip()
        if not cleaned:
            raise ValueError("name cannot be blank.")
        return cleaned

    @field_validator("assigned_sections")
    @classmethod
    def clean_sections(cls, values: list[str]) -> list[str]:
        return list(dict.fromkeys(s.strip().upper() for s in values if s.strip()))


class FacultyUpdate(BaseModel):
    name: Optional[str] = Field(default=None, min_length=2, max_length=150)
    password: Optional[str] = Field(default=None, min_length=8, max_length=128)
    dept_id: Optional[int] = Field(default=None, gt=0)
    role: Optional[FacultyRole] = None
    assigned_sections: Optional[list[str]] = None

    @field_validator("password")
    @classmethod
    def validate_password_bytes(cls, value: Optional[str]) -> Optional[str]:
        if value is not None and len(value.encode("utf-8")) > 72:
            raise ValueError("Password must not exceed 72 UTF-8 bytes.")
        return value

    @field_validator("name")
    @classmethod
    def strip_name(cls, value: Optional[str]) -> Optional[str]:
        if value is None:
            return None
        cleaned = value.strip()
        if not cleaned:
            raise ValueError("name cannot be blank.")
        return cleaned

    @field_validator("assigned_sections")
    @classmethod
    def clean_sections(cls, values: Optional[list[str]]) -> Optional[list[str]]:
        if values is None:
            return None
        return list(dict.fromkeys(s.strip().upper() for s in values if s.strip()))


class FacultySectionAssign(BaseModel):
    assigned_sections: list[str] = Field(default_factory=list)

    @field_validator("assigned_sections")
    @classmethod
    def clean_sections(cls, values: list[str]) -> list[str]:
        return list(dict.fromkeys(s.strip().upper() for s in values if s.strip()))


class FacultyResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    faculty_id: int
    dept_id: int
    name: str
    role: FacultyRole
    assigned_sections: list[str]


# ---------------------------------------------------------------------------
# Student Schemas
# ---------------------------------------------------------------------------

class StudentCreate(BaseModel):
    name: str = Field(..., min_length=2, max_length=150)
    password: str = Field(..., min_length=8, max_length=128)
    dept_id: int = Field(..., gt=0)
    faculty_id: int = Field(..., gt=0)
    section: str = Field(..., min_length=1, max_length=20)
    academic_year: str = Field(..., min_length=4, max_length=20)
    cr: bool = False

    @field_validator("password")
    @classmethod
    def validate_password_bytes(cls, value: str) -> str:
        if len(value.encode("utf-8")) > 72:
            raise ValueError("Password must not exceed 72 UTF-8 bytes.")
        return value

    @field_validator("name", "academic_year")
    @classmethod
    def strip_text(cls, value: str) -> str:
        cleaned = value.strip()
        if not cleaned:
            raise ValueError("Field cannot be blank.")
        return cleaned

    @field_validator("section")
    @classmethod
    def normalize_section(cls, value: str) -> str:
        cleaned = value.strip().upper()
        if not cleaned:
            raise ValueError("section cannot be blank.")
        return cleaned


class StudentUpdate(BaseModel):
    name: Optional[str] = Field(default=None, min_length=2, max_length=150)
    password: Optional[str] = Field(default=None, min_length=8, max_length=128)
    dept_id: Optional[int] = Field(default=None, gt=0)
    faculty_id: Optional[int] = Field(default=None, gt=0)
    section: Optional[str] = Field(default=None, min_length=1, max_length=20)
    academic_year: Optional[str] = Field(default=None, min_length=4, max_length=20)
    cr: Optional[bool] = None

    @field_validator("password")
    @classmethod
    def validate_password_bytes(cls, value: Optional[str]) -> Optional[str]:
        if value is not None and len(value.encode("utf-8")) > 72:
            raise ValueError("Password must not exceed 72 UTF-8 bytes.")
        return value

    @field_validator("section")
    @classmethod
    def normalize_section(cls, value: Optional[str]) -> Optional[str]:
        if value is None:
            return None
        cleaned = value.strip().upper()
        if not cleaned:
            raise ValueError("section cannot be blank.")
        return cleaned


class StudentCRUpdate(BaseModel):
    cr: bool


class StudentResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    student_id: int
    dept_id: int
    faculty_id: int
    section: str
    name: str
    cr: bool
    academic_year: str


# ---------------------------------------------------------------------------
# Admin Schemas
# ---------------------------------------------------------------------------

class AdminCreate(BaseModel):
    username: str = Field(..., min_length=3, max_length=100)
    password: str = Field(..., min_length=8, max_length=128)
    role: AdminRole

    @field_validator("password")
    @classmethod
    def validate_password_bytes(cls, value: str) -> str:
        if len(value.encode("utf-8")) > 72:
            raise ValueError("Password must not exceed 72 UTF-8 bytes.")
        return value

    @field_validator("username")
    @classmethod
    def strip_username(cls, value: str) -> str:
        cleaned = value.strip().lower()
        if not cleaned:
            raise ValueError("username cannot be blank.")
        return cleaned


class AdminResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    admin_id: int
    username: str
    role: AdminRole


# ---------------------------------------------------------------------------
# Request Schemas
# ---------------------------------------------------------------------------

class RequestCreate(BaseModel):
    from_datetime: datetime
    to_datetime: datetime
    req_type: RequestType
    reason: Optional[str] = Field(default=None, max_length=1000)

    @field_validator("reason")
    @classmethod
    def clean_reason(cls, value: Optional[str]) -> Optional[str]:
        if value is None:
            return None
        cleaned = value.strip()
        return cleaned or None

    @field_validator("from_datetime", "to_datetime")
    @classmethod
    def require_timezone_aware(cls, value: datetime) -> datetime:
        if value.tzinfo is None or value.utcoffset() is None:
            raise ValueError("Datetime values must include a timezone offset.")
        return value

    @model_validator(mode="after")
    def validate_duration(self) -> "RequestCreate":
        if self.to_datetime <= self.from_datetime:
            raise ValueError("to_datetime must be later than from_datetime.")
        return self


class RequestStatusUpdate(BaseModel):
    approved: bool


class RequestResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    req_id: int
    student_id: int
    fac_id: int
    fac_approval: Optional[bool] = None
    hod_approval: Optional[bool] = None
    principal_approval: Optional[bool] = None
    from_datetime: datetime
    to_datetime: datetime
    req_type: RequestType
    req_status: RequestStatus
    reason: Optional[str] = None
    student_name: Optional[str] = None
    dept_id: Optional[int] = None
    dept_name: Optional[str] = None
    section: Optional[str] = None
    academic_year: Optional[str] = None
    created_at: datetime
    updated_at: datetime
