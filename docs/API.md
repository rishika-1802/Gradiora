# Gradiora – API Documentation

## Base URL

```
http://localhost:8000/api/v1
```

Interactive documentation is available at:
- Swagger UI: `http://localhost:8000/api/docs`
- ReDoc: `http://localhost:8000/api/redoc`

---

## Authentication

All protected endpoints require a JWT Bearer token in the `Authorization` header:

```
Authorization: Bearer <access_token>
```

### Register Student

```
POST /auth/register/student
```

**Body:**
```json
{
  "email": "student@institution.edu",
  "register_number": "2024CS001",
  "full_name": "Jane Doe",
  "phone": "+91-9876543210",
  "college_name": "Example College",
  "department": "Computer Science",
  "year_of_study": 2,
  "semester": 3,
  "password": "securepass123"
}
```

**Response:** `201 Created`
```json
{
  "id": 1,
  "email": "student@institution.edu",
  "full_name": "Jane Doe",
  "role": "student",
  "message": "Registration successful"
}
```

### Login

```
POST /auth/login
```

**Body:**
```json
{
  "email": "student@institution.edu",
  "password": "securepass123"
}
```

**Response:** `200 OK`
```json
{
  "access_token": "eyJhbGciOiJIUzI1NiIs...",
  "token_type": "bearer",
  "user_id": 1,
  "role": "student",
  "full_name": "Jane Doe"
}
```

---

## Risk Scores

### Get My Risk Scores (Student)

```
GET /risk/me
Authorization: Bearer <token>
```

**Response:**
```json
[
  {
    "id": 1,
    "academic_risk": 0.35,
    "emotional_risk": 0.45,
    "financial_risk": 0.10,
    "overall_risk": 0.32,
    "risk_level": "low",
    "risk_type": "emotional",
    "explanation_text": "Reported stress level: 7/10; Motivation level: 4/10",
    "month": 3,
    "year": 2026
  }
]
```

### Get Risk Explanation (Faculty/Admin)

```
GET /risk/{student_id}/explain
Authorization: Bearer <token>
```

**Response:**
```json
{
  "student_id": 5,
  "overall_risk": 0.72,
  "risk_level": "high",
  "top_factors": [
    {
      "factor": "Low Attendance",
      "description": "Current attendance is 58.0%, below the 75% threshold",
      "impact": 0.17,
      "category": "academic"
    },
    {
      "factor": "GPA Decline",
      "description": "GPA decreased by 1.20 points from previous semester",
      "impact": 0.12,
      "category": "academic"
    }
  ],
  "shap_values": {
    "attendance_percentage": -0.17,
    "gpa_delta": -0.12
  }
}
```

---

## Academic Data

### Submit Attendance

```
POST /academic/attendance
Authorization: Bearer <token>
```

**Body:**
```json
{
  "student_id": 5,
  "attendance_percentage": 72.5,
  "month": 3,
  "year": 2026
}
```

**Note:** If attendance drops by more than 15% from the previous month, a `sudden_drop_flag` is automatically set.

---

## Interventions

### Create Intervention (Faculty/Counselor)

```
POST /interventions
Authorization: Bearer <token>
```

**Body:**
```json
{
  "student_id": 5,
  "intervention_type": "academic",
  "observations": "Student struggling with Data Structures. Recommended tutoring sessions."
}
```

The system automatically records the student's `risk_before` score and creates a notification.

---

## Study Plan

### Generate Study Plan

```
POST /study-plan/generate
Authorization: Bearer <token>
```

**Body:**
```json
{
  "weak_subjects": ["Mathematics", "Data Structures", "Physics"],
  "available_hours_per_week": 15
}
```

**Response:**
```json
{
  "weak_subjects": ["Mathematics", "Data Structures", "Physics"],
  "total_hours": 15,
  "weekly_schedule": [
    {
      "day": "Monday",
      "total_hours": 3.0,
      "blocks": [
        { "subject": "Mathematics", "hours": 1.5, "activity": "Problem solving & concept review" },
        { "subject": "Data Structures", "hours": 1.5, "activity": "Practice implementations" }
      ]
    }
  ]
}
```

---

## Admin Analytics

### Institution Analytics (Admin only)

```
GET /admin/analytics
Authorization: Bearer <token>
```

**Response:**
```json
{
  "total_students": 450,
  "high_risk_count": 32,
  "medium_risk_count": 85,
  "low_risk_count": 333,
  "intervention_success_rate": 67.5,
  "department_breakdown": [
    { "department": "Computer Science", "count": 120 },
    { "department": "Mechanical Engineering", "count": 95 }
  ]
}
```

### Bias Audit (Admin only)

```
GET /admin/bias-audit
Authorization: Bearer <token>
```

**Response:**
```json
{
  "bias_detected": false,
  "global_average_high_risk_rate": 7.1,
  "max_deviation": 3.2,
  "departments": [
    { "department": "CS", "total_students": 120, "average_risk": 0.28, "high_risk_rate": 5.8 },
    { "department": "ME", "total_students": 95, "average_risk": 0.31, "high_risk_rate": 9.5 }
  ],
  "recommendation": "No significant bias detected across departments."
}
```

---

## Error Responses

All errors follow this format:

```json
{
  "detail": "Error description"
}
```

| Status Code | Description |
|-------------|-------------|
| 400 | Bad Request – Invalid input |
| 401 | Unauthorized – Missing or invalid token |
| 403 | Forbidden – Insufficient role permissions |
| 404 | Not Found – Resource doesn't exist |
| 500 | Internal Server Error |

---

## Rate Limiting

Rate limiting is recommended at the Nginx level for production deployments. The default configuration does not enforce rate limits in development.
