"""Gradiora Backend – Authentication Router."""

from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select
from app.database import get_db
from app.models.user import User, Student, Faculty, UserRole, StudentPrivacyPreferences
from app.schemas.auth import (
    StudentRegister, FacultyRegister, LoginRequest, TokenResponse,
    UserResponse, ConsentUpdate,
)
from app.utils.security import hash_password, verify_password, create_access_token, get_current_user

router = APIRouter(prefix="/auth", tags=["Authentication"])


@router.post("/register/student", response_model=UserResponse, status_code=201)
async def register_student(data: StudentRegister, db: AsyncSession = Depends(get_db)):
    """Register a new student account."""
    # Check email uniqueness
    existing = await db.execute(select(User).where(User.email == data.email))
    if existing.scalar_one_or_none():
        raise HTTPException(status_code=400, detail="Email already registered")

    # Check register number uniqueness
    existing_reg = await db.execute(
        select(Student).where(Student.register_number == data.register_number)
    )
    if existing_reg.scalar_one_or_none():
        raise HTTPException(status_code=400, detail="Register number already exists")

    # Create user
    user = User(
        email=data.email,
        hashed_password=hash_password(data.password),
        full_name=data.full_name,
        phone=data.phone,
        role=UserRole.STUDENT.value,
    )
    db.add(user)
    await db.flush()

    # Create student profile
    student = Student(
        user_id=user.id,
        register_number=data.register_number,
        college_name=data.college_name,
        department=data.department,
        year_of_study=data.year_of_study,
        semester=data.semester,
    )
    db.add(student)
    await db.flush()

    return user


@router.post("/register/faculty", response_model=UserResponse, status_code=201)
async def register_faculty(data: FacultyRegister, db: AsyncSession = Depends(get_db)):
    """Register a new faculty/counselor/admin account."""
    existing = await db.execute(select(User).where(User.email == data.email))
    if existing.scalar_one_or_none():
        raise HTTPException(status_code=400, detail="Email already registered")

    user = User(
        email=data.email,
        hashed_password=hash_password(data.password),
        full_name=data.full_name,
        phone=data.phone,
        role=data.role,
    )
    db.add(user)
    await db.flush()

    faculty = Faculty(
        user_id=user.id,
        college_name=data.college_name,
        department=data.department,
    )
    db.add(faculty)
    await db.flush()

    return user


@router.post("/login", response_model=TokenResponse)
async def login(data: LoginRequest, db: AsyncSession = Depends(get_db)):
    """Authenticate user and return JWT token."""
    result = await db.execute(select(User).where(User.email == data.email))
    user = result.scalar_one_or_none()

    if not user or not verify_password(data.password, user.hashed_password):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid email or password",
        )

    if not user.is_active:
        raise HTTPException(status_code=403, detail="Account is deactivated")

    access_token = create_access_token(data={"sub": user.id, "role": user.role})
    return TokenResponse(
        access_token=access_token,
        role=user.role,
        user_id=user.id,
        full_name=user.full_name,
    )


@router.get("/me", response_model=UserResponse)
async def get_profile(current_user: User = Depends(get_current_user)):
    """Get current user profile."""
    return current_user


@router.patch("/consent")
async def update_consent(
    data: ConsentUpdate,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """Update privacy consent preferences."""
    if current_user.role == UserRole.STUDENT.value:
        student_result = await db.execute(select(Student).where(Student.user_id == current_user.id))
        student = student_result.scalar_one_or_none()
        if student:
            pref_result = await db.execute(select(StudentPrivacyPreferences).where(StudentPrivacyPreferences.student_id == student.id))
            pref = pref_result.scalar_one_or_none()
            if not pref:
                pref = StudentPrivacyPreferences(student_id=student.id)
                db.add(pref)
            
            if data.consent_emotional is not None:
                pref.emotional_data_consent = data.consent_emotional
                current_user.consent_emotional = data.consent_emotional
            if data.consent_financial is not None:
                pref.financial_data_consent = data.consent_financial
                current_user.consent_financial = data.consent_financial
            db.add(pref)
            
    if data.consent_emotional is not None:
        current_user.consent_emotional = data.consent_emotional
    if data.consent_financial is not None:
        current_user.consent_financial = data.consent_financial
    db.add(current_user)
    await db.flush()
    return {"message": "Consent updated"}
