"""Gradiora Backend – Study Plan Generator Router."""

from fastapi import APIRouter, Depends, HTTPException
from fastapi.responses import FileResponse
from app.models.user import User, UserRole
from app.schemas.risk import StudyPlanRequest, StudyPlanResponse
from app.utils.security import get_current_user
import math
import os
import uuid

router = APIRouter(prefix="/study-plan", tags=["Study Plan"])


def _generate_weekly_schedule(weak_subjects: list[str], available_hours: float) -> list[dict]:
    """Generate a proportional weekly study timetable."""
    days = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"]
    hours_per_day = available_hours / 7

    # Distribute subjects across the week proportionally
    # More time allocated to subjects listed first (assumed weaker)
    total_weight = sum(range(len(weak_subjects), 0, -1))
    subject_hours = {}
    for i, subject in enumerate(weak_subjects):
        weight = len(weak_subjects) - i
        subject_hours[subject] = round((weight / total_weight) * available_hours, 1)

    schedule = []
    subject_index = 0
    subjects_list = list(subject_hours.keys())
    remaining_hours = dict(subject_hours)

    for day in days:
        day_blocks = []
        day_total = 0

        for subject in subjects_list:
            if remaining_hours.get(subject, 0) <= 0:
                continue

            block_hours = min(
                round(hours_per_day / max(len(subjects_list), 1), 1),
                remaining_hours[subject],
            )
            if block_hours > 0:
                day_blocks.append({
                    "subject": subject,
                    "hours": block_hours,
                    "activity": _get_study_activity(subject, day),
                })
                remaining_hours[subject] -= block_hours
                day_total += block_hours

        schedule.append({
            "day": day,
            "total_hours": round(day_total, 1),
            "blocks": day_blocks,
        })

    return schedule


def _get_study_activity(subject: str, day: str) -> str:
    """Suggest study activities based on day of week."""
    activities = {
        "Monday": "Review lecture notes and summarize key concepts",
        "Tuesday": "Practice problems and exercises",
        "Wednesday": "Watch supplementary videos or read reference material",
        "Thursday": "Solve past exam questions",
        "Friday": "Group study or peer discussion",
        "Saturday": "Comprehensive revision and mock tests",
        "Sunday": "Light review and create summary flashcards",
    }
    return activities.get(day, "Self-study session")


@router.post("/generate", response_model=StudyPlanResponse)
async def generate_study_plan(
    data: StudyPlanRequest,
    current_user: User = Depends(get_current_user),
):
    """Generate a personalized weekly study plan based on weak subjects."""
    if current_user.role != UserRole.STUDENT.value:
        raise HTTPException(status_code=403, detail="Only students can generate study plans")

    schedule = _generate_weekly_schedule(data.weak_subjects, data.available_hours_per_week)

    return StudyPlanResponse(
        weekly_schedule=schedule,
        total_hours=data.available_hours_per_week,
        subjects=data.weak_subjects,
        pdf_url=None,
    )


@router.post("/generate-pdf")
async def generate_study_plan_pdf(
    data: StudyPlanRequest,
    current_user: User = Depends(get_current_user),
):
    """Generate study plan and return as downloadable PDF."""
    if current_user.role != UserRole.STUDENT.value:
        raise HTTPException(status_code=403, detail="Only students can generate study plans")

    schedule = _generate_weekly_schedule(data.weak_subjects, data.available_hours_per_week)

    # Generate PDF using ReportLab
    try:
        from reportlab.lib.pagesizes import A4
        from reportlab.lib import colors
        from reportlab.platypus import SimpleDocTemplate, Table, TableStyle, Paragraph, Spacer
        from reportlab.lib.styles import getSampleStyleSheet, ParagraphStyle
        from reportlab.lib.units import inch

        pdf_dir = os.path.join(os.path.dirname(__file__), "..", "..", "generated_pdfs")
        os.makedirs(pdf_dir, exist_ok=True)
        filename = f"study_plan_{uuid.uuid4().hex[:8]}.pdf"
        filepath = os.path.join(pdf_dir, filename)

        doc = SimpleDocTemplate(filepath, pagesize=A4)
        styles = getSampleStyleSheet()
        elements = []

        # Title
        title_style = ParagraphStyle(
            "CustomTitle", parent=styles["Title"],
            fontSize=18, spaceAfter=20,
        )
        elements.append(Paragraph("Gradiora – Personalized Weekly Study Plan", title_style))
        elements.append(Paragraph(f"Student: {current_user.full_name}", styles["Normal"]))
        elements.append(Paragraph(f"Subjects: {', '.join(data.weak_subjects)}", styles["Normal"]))
        elements.append(Paragraph(f"Total Hours/Week: {data.available_hours_per_week}", styles["Normal"]))
        elements.append(Spacer(1, 0.3 * inch))

        for day_plan in schedule:
            elements.append(Paragraph(f"{day_plan['day']} ({day_plan['total_hours']}h)", styles["Heading2"]))
            if day_plan["blocks"]:
                table_data = [["Subject", "Hours", "Activity"]]
                for block in day_plan["blocks"]:
                    table_data.append([block["subject"], str(block["hours"]), block["activity"]])

                table = Table(table_data, colWidths=[1.5 * inch, 0.8 * inch, 3.5 * inch])
                table.setStyle(TableStyle([
                    ("BACKGROUND", (0, 0), (-1, 0), colors.HexColor("#0A1628")),
                    ("TEXTCOLOR", (0, 0), (-1, 0), colors.white),
                    ("FONTSIZE", (0, 0), (-1, -1), 9),
                    ("GRID", (0, 0), (-1, -1), 0.5, colors.grey),
                    ("ROWBACKGROUNDS", (0, 1), (-1, -1), [colors.white, colors.HexColor("#F0F4F8")]),
                ]))
                elements.append(table)
            else:
                elements.append(Paragraph("Rest day", styles["Normal"]))
            elements.append(Spacer(1, 0.15 * inch))

        doc.build(elements)

        return FileResponse(
            path=filepath,
            filename=filename,
            media_type="application/pdf",
        )

    except ImportError:
        raise HTTPException(status_code=500, detail="PDF generation library not available")
