"""Gradiora Backend – Notifications API."""

from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select, update
from pydantic import BaseModel
from typing import List

from app.database import get_db
from app.models.user import User
from app.models.intervention import Notification
from app.utils.security import get_current_user

router = APIRouter(prefix="/notifications", tags=["Notifications"])


class NotificationResponse(BaseModel):
    id: str
    user_id: str
    title: str
    message: str
    is_read: bool
    notification_type: str
    created_at: str

    model_config = {"from_attributes": True}


class MarkReadRequest(BaseModel):
    notification_id: str


@router.get("/{user_id}")
async def get_notifications(
    user_id: str,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    if current_user.id != user_id and current_user.role not in ["admin"]:
        raise HTTPException(status_code=403, detail="Not authorized to view these notifications")

    result = await db.execute(
        select(Notification)
        .where(Notification.user_id == user_id)
        .order_by(Notification.created_at.desc())
    )
    notifications = result.scalars().all()

    response = []
    for n in notifications:
        response.append({
            "id": n.id,
            "user_id": n.user_id,
            "title": n.title,
            "message": n.message,
            "is_read": n.is_read,
            "type": n.notification_type,  # Expected "type", mapping from notification_type
            "created_at": n.created_at.isoformat(),
        })

    return response


@router.post("/mark-read")
async def mark_read(
    data: MarkReadRequest,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    result = await db.execute(
        select(Notification).where(Notification.id == data.notification_id)
    )
    notification = result.scalar_one_or_none()
    
    if not notification:
        raise HTTPException(status_code=404, detail="Notification not found")
        
    if notification.user_id != current_user.id and current_user.role != "admin":
        raise HTTPException(status_code=403, detail="Not authorized")

    notification.is_read = True
    await db.commit()
    return {"message": "Notification marked as read"}
