"""Gradiora Backend – Counselor APIs."""

from fastapi import APIRouter, Depends
from sqlalchemy.ext.asyncio import AsyncSession
from app.database import get_db
from app.models.user import User
from app.utils.security import get_current_user

from app.routers.risk import get_faculty_student_risks
from app.routers.interventions import create_intervention
from app.schemas.risk import InterventionCreate

router = APIRouter(prefix="/counselor", tags=["Counselor"])

@router.get("/priority-list")
async def priority_list(
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    # Retrieve risk dashboard, same as faculty but essentially acting as a priority list.
    return await get_faculty_student_risks(current_user=current_user, db=db)

@router.post("/session-notes")
async def session_notes(
    data: InterventionCreate,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    # Intervention type might be 'counseling_session', but we just pass data down
    return await create_intervention(data=data, current_user=current_user, db=db)
