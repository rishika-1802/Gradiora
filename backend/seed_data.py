import asyncio
import random
from datetime import datetime, timezone

from sqlalchemy import select

from app.database import async_session_factory
from app.models.user import Student
from app.models.academic import AcademicRecord, Attendance
from app.models.engagement import Engagement, EmotionalSurvey, FinancialIndicator
from app.models.risk import RiskScore


def compute_risk(
    attendance,
    gpa,
    prev_gpa,
    failed_subjects,
    assignment_rate,
    participation,
    stress,
    motivation,
    sleep,
    confidence,
    financial_flag,
):
    """Simple deterministic risk model for seed data."""

    academic_risk = 0
    emotional_risk = 0
    financial_risk = 0

    # Academic risk
    if attendance < 75:
        academic_risk += 0.3
    if gpa < 7:
        academic_risk += 0.3
    if failed_subjects >= 2:
        academic_risk += 0.2
    if assignment_rate < 70:
        academic_risk += 0.2

    # Emotional risk
    emotional_risk = (
        (stress / 10) * 0.4
        + ((10 - motivation) / 10) * 0.2
        + ((10 - sleep) / 10) * 0.2
        + ((10 - confidence) / 10) * 0.2
    )

    # Financial risk
    financial_risk = 0.5 if financial_flag else 0

    overall = (0.5 * academic_risk) + (0.3 * emotional_risk) + (0.2 * financial_risk)

    if overall < 0.3:
        level = "low"
    elif overall < 0.6:
        level = "medium"
    else:
        level = "high"

    return {
        "academic_risk": round(academic_risk, 3),
        "emotional_risk": round(emotional_risk, 3),
        "financial_risk": round(financial_risk, 3),
        "overall_risk": round(overall, 3),
        "risk_level": level,
        "risk_type": "mixed",
        "explanation_text": "Generated seed data risk calculation",
    }


async def seed():
    async with async_session_factory() as session:
        result = await session.execute(select(Student))
        students = result.scalars().all()

    print(f"Found {len(students)} students.")
    if not students:
        print("No students found. Exiting.")
        return

    months_seq = [
        (10, 2023, 1),
        (11, 2023, 1),
        (12, 2023, 1),
        (1, 2024, 2),
        (2, 2024, 2),
        (3, 2024, 2),
    ]

    async with async_session_factory() as session:

        for i, student in enumerate(students):

            pattern = i % 3

            if pattern == 0:
                gpa = random.uniform(8.5, 9.0)
                attendance = random.uniform(90, 98)
                stress = random.randint(2, 4)
                fin_diff = False
            elif pattern == 1:
                gpa = random.uniform(7.5, 8.5)
                attendance = random.uniform(80, 88)
                stress = random.randint(5, 7)
                fin_diff = random.choice([True, False])
            else:
                gpa = random.uniform(6.5, 7.5)
                attendance = random.uniform(70, 78)
                stress = random.randint(7, 9)
                fin_diff = True

            has_financial_difficulty = fin_diff
            att_history = []

            for m_idx, (month, year, sem) in enumerate(months_seq):

                if pattern == 0:
                    gpa += random.uniform(-0.1, 0.1)
                    attendance += random.uniform(-2, 2)
                    participation = random.randint(4, 5)
                elif pattern == 1:
                    gpa -= random.uniform(0.1, 0.2)
                    attendance -= random.uniform(5, 8)
                    participation = 3
                else:
                    gpa -= random.uniform(0.2, 0.4)
                    attendance -= random.uniform(5, 10)
                    participation = random.randint(1, 2)

                gpa = max(0.0, min(10.0, gpa))
                attendance = max(0.0, min(100.0, attendance))

                prev_gpa = gpa + random.uniform(0.1, 0.3) if m_idx == 0 else gpa

                acad = AcademicRecord(
                    student_id=student.id,
                    semester=sem,
                    year=year,
                    current_gpa=gpa,
                    previous_gpa=prev_gpa,
                    failed_subjects_count=0 if pattern == 0 else (1 if pattern == 1 else random.randint(2, 4)),
                    assignment_submission_rate=attendance + random.uniform(-5, 5)
                )
                session.add(acad)

                sudden_drop = False
                if len(att_history) >= 2:
                    avg = sum(att_history[-2:]) / 2
                    if attendance < avg - 10:
                        sudden_drop = True

                att = Attendance(
                    student_id=student.id,
                    month=month,
                    year=year,
                    attendance_percentage=attendance,
                    sudden_drop_flag=sudden_drop
                )
                session.add(att)
                att_history.append(attendance)

                eng = Engagement(
                    student_id=student.id,
                    participation_rating=participation,
                    behavior_concern=(pattern == 2)
                )
                session.add(eng)

                emo = EmotionalSurvey(
                    student_id=student.id,
                    stress_level=stress,
                    motivation_level=max(1, min(10, 10 - stress + random.randint(-1, 1))),
                    academic_confidence=max(1, min(10, 10 - stress + random.randint(-1, 1))),
                    sleep_quality=max(1, min(10, 10 - stress + random.randint(-2, 2))),
                    month=month,
                    year=year
                )
                session.add(emo)

                if has_financial_difficulty:
                    fin = FinancialIndicator(
                        student_id=student.id,
                        has_financial_difficulty=True,
                        semester=sem,
                        year=year
                    )
                    session.add(fin)

                risk_res = compute_risk(
                    attendance,
                    gpa,
                    prev_gpa,
                    acad.failed_subjects_count,
                    acad.assignment_submission_rate,
                    participation,
                    emo.stress_level,
                    emo.motivation_level,
                    emo.sleep_quality,
                    emo.academic_confidence,
                    has_financial_difficulty
                )

                fake_date = datetime(year, month, 15, tzinfo=timezone.utc)

                rs = RiskScore(
                    student_id=student.id,
                    academic_risk=risk_res["academic_risk"],
                    emotional_risk=risk_res["emotional_risk"],
                    financial_risk=risk_res["financial_risk"],
                    overall_risk=risk_res["overall_risk"],
                    risk_level=risk_res["risk_level"],
                    risk_type=risk_res["risk_type"],
                    explanation_text=risk_res["explanation_text"],
                    month=month,
                    year=year,
                    created_at=fake_date
                )

                acad.created_at = fake_date
                att.created_at = fake_date
                eng.created_at = fake_date
                emo.created_at = fake_date

                session.add(rs)

                await session.flush()

        await session.commit()

    print("Data seeded successfully.")


if __name__ == "__main__":
    asyncio.run(seed())