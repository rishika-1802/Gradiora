"""Gradiora Backend – Authentication & User Schemas."""

from pydantic import BaseModel, EmailStr, Field
from datetime import datetime


# --- Registration ---

class StudentRegister(BaseModel):
    email: EmailStr
    register_number: str = Field(..., min_length=1, max_length=50)
    full_name: str = Field(..., min_length=2, max_length=255)
    phone: str | None = Field(None, max_length=20)
    college_name: str = Field(..., min_length=2, max_length=255)
    department: str = Field(..., min_length=2, max_length=255)
    year_of_study: int = Field(..., ge=1, le=6)
    semester: int = Field(..., ge=1, le=12)
    password: str = Field(..., min_length=8, max_length=128)


class FacultyRegister(BaseModel):
    email: EmailStr
    full_name: str = Field(..., min_length=2, max_length=255)
    phone: str | None = Field(None, max_length=20)
    college_name: str = Field(..., min_length=2, max_length=255)
    department: str = Field(..., min_length=2, max_length=255)
    password: str = Field(..., min_length=8, max_length=128)
    role: str = Field(default="faculty", pattern="^(faculty|counselor|admin)$")


# --- Login ---

class LoginRequest(BaseModel):
    email: EmailStr
    password: str


class TokenResponse(BaseModel):
    access_token: str
    token_type: str = "bearer"
    role: str
    user_id: str
    full_name: str


# --- User Responses ---

class UserResponse(BaseModel):
    id: str
    email: str
    full_name: str
    phone: str | None
    role: str
    is_active: bool
    consent_emotional: bool
    consent_financial: bool
    created_at: datetime

    model_config = {"from_attributes": True}


class StudentProfileResponse(BaseModel):
    id: str
    user_id: str
    register_number: str
    college_name: str
    department: str
    year_of_study: int
    semester: int
    user: UserResponse

    model_config = {"from_attributes": True}


class ConsentUpdate(BaseModel):
    consent_emotional: bool | None = None
    consent_financial: bool | None = None
