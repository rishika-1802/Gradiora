import asyncio
import uuid
from datetime import datetime, timezone

from app.database import async_session_factory
from app.models.user import User, Student, UserRole
from passlib.context import CryptContext

pwd_context = CryptContext(schemes=["bcrypt"], deprecated="auto")

async def create_missing_students():
    async with async_session_factory() as session:
        # Check how many students exist
        from sqlalchemy import select
        result = await session.execute(select(Student))
        existing_count = len(result.scalars().all())
        
        need = max(0, 3 - existing_count)
        if need == 0:
            print("Already have enough students.")
            return

        for i in range(need):
            hashed_pwd = pwd_context.hash("password123")
            user = User(
                id=str(uuid.uuid4()),
                email=f"dummy_student_{existing_count+i}@example.com",
                hashed_password=hashed_pwd,
                full_name=f"Dummy Student {existing_count+i}",
                phone="1234567890",
                role=UserRole.STUDENT.value,
                consent_emotional=True,
                consent_financial=True
            )
            session.add(user)
            await session.flush()

            student = Student(
                id=str(uuid.uuid4()),
                user_id=user.id,
                register_number=f"REG202300{existing_count+i}",
                college_name="Engineering College",
                department="Computer Science",
                year_of_study=3,
                semester=6
            )
            session.add(student)
        
        await session.commit()
        print(f"Created {need} dummy students.")

if __name__ == "__main__":
    asyncio.run(create_missing_students())
