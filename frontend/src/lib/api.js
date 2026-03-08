/**
 * Gradiora Frontend – API Client
 */

const API_BASE = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8000/api/v1';

class ApiClient {
    constructor() {
        this.token = null;
        if (typeof window !== 'undefined') {
            this.token = localStorage.getItem('gradiora_token');
        }
    }

    setToken(token) {
        this.token = token;
        if (typeof window !== 'undefined') {
            localStorage.setItem('gradiora_token', token);
        }
    }

    clearToken() {
        this.token = null;
        if (typeof window !== 'undefined') {
            localStorage.removeItem('gradiora_token');
            localStorage.removeItem('gradiora_user');
        }
    }

    async request(endpoint, options = {}) {
        const url = `${API_BASE}${endpoint}`;
        const headers = {
            'Content-Type': 'application/json',
            ...options.headers,
        };

        if (this.token) {
            headers['Authorization'] = `Bearer ${this.token}`;
        }

        const response = await fetch(url, {
            ...options,
            headers,
        });

        if (response.status === 401) {
            this.clearToken();
            if (typeof window !== 'undefined') {
                window.location.href = '/login';
            }
            throw new Error('Session expired');
        }

        if (!response.ok) {
            const error = await response.json().catch(() => ({ detail: 'Request failed' }));
            let msg = error.detail || 'Request failed';
            msg = typeof msg === 'object' ? JSON.stringify(msg) : msg;
            throw new Error(msg);
        }

        if (response.headers.get('content-type')?.includes('application/json')) {
            return response.json();
        }
        return response;
    }

    get(endpoint) {
        return this.request(endpoint);
    }

    post(endpoint, data) {
        return this.request(endpoint, {
            method: 'POST',
            body: JSON.stringify(data),
        });
    }

    patch(endpoint, data) {
        return this.request(endpoint, {
            method: 'PATCH',
            body: JSON.stringify(data),
        });
    }

    // Auth
    async login(email, password) {
        const data = await this.post('/auth/login', { email, password });
        this.setToken(data.access_token);
        if (typeof window !== 'undefined') {
            localStorage.setItem('gradiora_user', JSON.stringify({
                id: data.user_id,
                role: data.role,
                full_name: data.full_name,
            }));
        }
        return data;
    }

    async registerStudent(data) {
        return this.post('/auth/register/student', data);
    }

    async registerFaculty(data) {
        return this.post('/auth/register/faculty', data);
    }

    // Dashboard
    getStudentDashboard() {
        return this.get('/dashboard/student');
    }

    getFacultyStudents() {
        return this.get('/risk/faculty/students');
    }

    getFacultyStudent(studentId) {
        return this.get(`/faculty/student/${studentId}`);
    }

    updateFacultyAcademic(data) {
        return this.post('/faculty/update-academic', data);
    }

    updateFacultyEngagement(data) {
        return this.post('/faculty/update-engagement', data);
    }

    // Risk
    getMyRiskScores() {
        return this.get('/risk/me');
    }

    getMyCurrentRisk() {
        return this.get('/risk/me/current');
    }

    getStudentRiskScores(studentId) {
        return this.get(`/risk/${studentId}`);
    }

    getRiskExplanation(studentId) {
        return this.get(`/risk/explain/${studentId}`);
    }

    // Academic
    submitAcademicRecord(data) {
        return this.post('/academic/records', data);
    }

    getAcademicRecords() {
        return this.get('/academic/records');
    }

    getStudentAcademicRecords(studentId) {
        return this.get(`/academic/records/${studentId}`);
    }

    submitAttendance(data) {
        return this.post('/academic/attendance', data);
    }

    getStudentAttendance(studentId) {
        return this.get(`/academic/attendance/${studentId}`);
    }

    submitEngagement(data) {
        return this.post('/academic/engagement', data);
    }

    submitEmotionalSurvey(data) {
        return this.post('/academic/survey/emotional', data);
    }

    submitFinancialIndicator(data) {
        return this.post('/academic/financial', data);
    }

    // Interventions
    createIntervention(data) {
        return this.post('/interventions', data);
    }

    updateIntervention(id, data) {
        return this.patch(`/interventions/${id}`, data);
    }

    getStudentInterventions(studentId) {
        return this.get(`/interventions/student/${studentId}`);
    }

    // Bookings
    createBooking(data) {
        return this.post('/bookings', data);
    }

    getMyBookings() {
        return this.get('/bookings/me');
    }

    // Notifications
    getNotifications(userId) {
        return this.get(`/notifications/${userId}`);
    }

    markNotificationRead(id) {
        return this.post(`/notifications/mark-read`, { notification_id: id });
    }

    // Study Plan
    generateStudyPlan(data) {
        return this.post('/study-plan/generate', data);
    }

    // Admin
    getAnalytics() {
        return this.get('/admin/institution-analytics');
    }

    getBiasAudit() {
        return this.get('/admin/bias-audit');
    }

    getAuditLogs() {
        return this.get('/admin/audit-logs');
    }

    // Consent
    updateConsent(data) {
        return this.patch('/auth/consent', data);
    }

    getProfile() {
        return this.get('/auth/me');
    }
}

const api = new ApiClient();
export default api;
