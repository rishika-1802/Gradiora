'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import api from '@/lib/api';

export default function FacultyDashboard() {
    const router = useRouter();
    const [students, setStudents] = useState([]);
    const [loading, setLoading] = useState(true);
    const [filter, setFilter] = useState('all');

    // Modals
    const [observationModal, setObservationModal] = useState(null);
    const [obsText, setObsText] = useState('');
    const [obsLoading, setObsLoading] = useState(false);
    const [obsSuccess, setObsSuccess] = useState('');
    const [obsError, setObsError] = useState('');

    // Notifications
    const [notifications, setNotifications] = useState([]);
    const [showNotifications, setShowNotifications] = useState(false);

    // Academic Monitoring
    const [showMonitoring, setShowMonitoring] = useState(false);
    const [searchQuery, setSearchQuery] = useState('');
    const [selectedStudent, setSelectedStudent] = useState(null);
    const [monData, setMonData] = useState({
        attendance_percentage: '',
        participation_rating: 5,
        assignment_submission_rate: '',
        failed_subjects_count: 0,
        current_gpa: '',
        previous_gpa: '',
        behavior_concern: false,
        semester: 1,
        year: new Date().getFullYear(),
        month: new Date().getMonth() + 1
    });
    const [monLoading, setMonLoading] = useState(false);
    const [monMsg, setMonMsg] = useState('');

    useEffect(() => {
        const stored = localStorage.getItem('gradiora_user');
        if (!stored) { router.push('/login'); return; }
        const parsed = JSON.parse(stored);
        if (!['faculty', 'counselor', 'admin'].includes(parsed.role)) {
            router.push('/login'); return;
        }

        fetchData(parsed.id);
    }, [router]);

    const fetchData = (userId) => {
        setLoading(true);
        api.getFacultyStudents()
            .then(setStudents)
            .catch(() => setStudents([]))
            .finally(() => setLoading(false));

        api.getNotifications(userId)
            .then(setNotifications)
            .catch(() => setNotifications([]));
    }

    const handleLogout = () => {
        api.clearToken();
        router.push('/login');
    };

    const handleAddObservation = async () => {
        if (!obsText.trim()) { setObsError('Please enter an observation note.'); return; }
        setObsLoading(true);
        setObsError('');
        setObsSuccess('');
        try {
            await api.createIntervention({
                student_id: observationModal.student.student_id,
                intervention_type: 'general',
                observations: obsText.trim(),
            });
            setObsSuccess('Observation recorded successfully.');
            setObsText('');
            setTimeout(() => { setObservationModal(null); setObsSuccess(''); }, 1500);
        } catch (err) {
            setObsError(err.message || 'Failed to save observation. Please try again.');
        } finally {
            setObsLoading(false);
        }
    };

    const handleSearchStudent = () => {
        const found = students.find(s =>
            s.register_number.toLowerCase().includes(searchQuery.toLowerCase()) ||
            s.full_name.toLowerCase().includes(searchQuery.toLowerCase())
        );
        setSelectedStudent(found || null);
        if (!found) setMonMsg('Student not found');
        else setMonMsg('');
    };

    const handleSaveAcademicMonitor = async () => {
        if (!selectedStudent) return;
        setMonLoading(true);
        try {
            await api.updateFacultyAcademic({
                student_id: selectedStudent.student_id,
                attendance_percentage: Number(monData.attendance_percentage),
                current_gpa: Number(monData.current_gpa),
                previous_gpa: monData.previous_gpa ? Number(monData.previous_gpa) : null,
                failed_subjects_count: Number(monData.failed_subjects_count),
                assignment_submission_rate: Number(monData.assignment_submission_rate),
                semester: Number(monData.semester),
                year: Number(monData.year),
                month: Number(monData.month),
            });

            await api.updateFacultyEngagement({
                student_id: selectedStudent.student_id,
                participation_rating: Number(monData.participation_rating),
                behavior_concern: monData.behavior_concern,
            });

            setMonMsg('Academic Data Saved successfully. Risk recalculated.');
            // Refresh data
            const stored = localStorage.getItem('gradiora_user');
            if (stored) fetchData(JSON.parse(stored).id);
            setTimeout(() => {
                setShowMonitoring(false);
                setSelectedStudent(null);
                setSearchQuery('');
                setMonMsg('');
            }, 2000);
        } catch (err) {
            setMonMsg(err.message || 'Failed to update data.');
        } finally {
            setMonLoading(false);
        }
    };

    const handleNotificationClick = async (n) => {
        try {
            await api.markNotificationRead(n.id);
            setNotifications(prev => prev.map(x => x.id === n.id ? { ...x, is_read: true } : x));
        } catch (e) { }
    };

    const unreadCount = notifications.filter(n => !n.is_read).length;
    const filtered = filter === 'all' ? students : students.filter(s => s.risk_level === filter);
    const highCount = students.filter(s => s.risk_level === 'high').length;
    const mediumCount = students.filter(s => s.risk_level === 'medium').length;
    const lowCount = students.filter(s => s.risk_level === 'low').length;

    return (
        <div className="page-wrapper">
            <nav className="navbar">
                <div className="navbar-brand">
                    <span className="navbar-logo">Gradiora</span>
                    <span className="navbar-subtitle">Faculty Dashboard</span>
                </div>
                <div className="navbar-nav">
                    <button
                        className="btn btn-outline btn-sm"
                        onClick={() => setShowMonitoring(true)}
                    >
                        Academic Monitoring
                    </button>
                    <div style={{ position: 'relative' }}>
                        <button
                            onClick={() => setShowNotifications(!showNotifications)}
                            className="btn btn-ghost btn-sm"
                            style={{ position: 'relative' }}
                        >
                            🔔
                            {unreadCount > 0 && (
                                <span style={{
                                    position: 'absolute', top: 2, right: 2,
                                    background: 'var(--color-risk-high)', color: '#fff',
                                    borderRadius: '50%', width: 16, height: 16,
                                    fontSize: 10, display: 'flex', alignItems: 'center', justifyContent: 'center',
                                    fontWeight: 'bold',
                                }}>{unreadCount}</span>
                            )}
                        </button>
                        {showNotifications && (
                            <div style={{
                                position: 'absolute', right: 0, top: '110%', width: 340,
                                background: 'var(--color-bg-secondary)', border: '1px solid var(--color-border)',
                                borderRadius: 'var(--radius-md)', boxShadow: 'var(--shadow-lg)',
                                zIndex: 1000, maxHeight: 400, overflowY: 'auto',
                            }}>
                                <div style={{ padding: 'var(--space-3) var(--space-4)', borderBottom: '1px solid var(--color-border)', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                                    <span style={{ fontWeight: 'var(--font-weight-semibold)', fontSize: 'var(--text-sm)' }}>Notifications</span>
                                    <button onClick={() => setShowNotifications(false)} style={{ background: 'none', border: 'none', cursor: 'pointer', color: 'var(--color-text-muted)' }}>✕</button>
                                </div>
                                {notifications.length === 0 ? (
                                    <div style={{ padding: 'var(--space-6)', textAlign: 'center', color: 'var(--color-text-muted)', fontSize: 'var(--text-sm)' }}>No notifications</div>
                                ) : (
                                    notifications.slice(0, 20).map(n => (
                                        <div key={n.id}
                                            onClick={() => handleNotificationClick(n)}
                                            style={{
                                                padding: 'var(--space-3) var(--space-4)',
                                                borderBottom: '1px solid var(--color-border)',
                                                background: n.is_read ? 'transparent' : 'var(--color-accent-teal-dim)',
                                                cursor: 'pointer'
                                            }}>
                                            <p style={{ fontSize: 'var(--text-sm)', fontWeight: 'var(--font-weight-semibold)', color: 'var(--color-text-primary)', marginBottom: 2 }}>{n.title}</p>
                                            <p style={{ fontSize: 'var(--text-xs)', color: 'var(--color-text-secondary)' }}>{n.message}</p>
                                        </div>
                                    ))
                                )}
                            </div>
                        )}
                    </div>
                    <button onClick={handleLogout} className="btn btn-ghost btn-sm">Sign Out</button>
                </div>
            </nav>

            <main className="main-content container">
                <div className="grid grid-4" style={{ marginBottom: 'var(--space-8)' }}>
                    <div className="card" onClick={() => setFilter('all')} style={{ cursor: 'pointer' }}>
                        <div className="stat-card">
                            <span className="stat-label">Total Students</span>
                            <span className="stat-value">{students.length}</span>
                        </div>
                    </div>
                    <div className="card" onClick={() => setFilter('high')} style={{ cursor: 'pointer' }}>
                        <div className="stat-card">
                            <span className="stat-label">High Risk</span>
                            <span className="stat-value" style={{ color: 'var(--color-risk-high)' }}>{highCount}</span>
                        </div>
                    </div>
                    <div className="card" onClick={() => setFilter('medium')} style={{ cursor: 'pointer' }}>
                        <div className="stat-card">
                            <span className="stat-label">Medium Risk</span>
                            <span className="stat-value" style={{ color: 'var(--color-risk-medium)' }}>{mediumCount}</span>
                        </div>
                    </div>
                    <div className="card" onClick={() => setFilter('low')} style={{ cursor: 'pointer' }}>
                        <div className="stat-card">
                            <span className="stat-label">Low Risk</span>
                            <span className="stat-value" style={{ color: 'var(--color-risk-low)' }}>{lowCount}</span>
                        </div>
                    </div>
                </div>

                <div className="flex items-center justify-between mb-6">
                    <h2 style={{ fontSize: 'var(--text-xl)', fontWeight: 'var(--font-weight-semibold)' }}>
                        Student Overview {filter !== 'all' && `— ${filter.charAt(0).toUpperCase() + filter.slice(1)} Risk`}
                    </h2>
                    <div className="flex gap-2">
                        {['all', 'high', 'medium', 'low'].map(f => (
                            <button key={f} onClick={() => setFilter(f)}
                                className={`btn btn-sm ${filter === f ? 'btn-primary' : 'btn-ghost'}`}>
                                {f.charAt(0).toUpperCase() + f.slice(1)}
                            </button>
                        ))}
                    </div>
                </div>

                {loading ? (
                    <div className="grid grid-3">
                        {[1, 2, 3, 4, 5, 6].map(i => (
                            <div key={i} className="card"><div className="skeleton skeleton-chart" /></div>
                        ))}
                    </div>
                ) : filtered.length === 0 ? (
                    <div className="empty-state">
                        <p className="empty-state-title">No students found</p>
                        <p className="empty-state-text">
                            {filter === 'all' ? 'No students in the system yet' : `No ${filter} risk students`}
                        </p>
                    </div>
                ) : (
                    <div className="grid grid-3">
                        {filtered.map(student => (
                            <div key={student.student_id} className="card">
                                <div className="card-header">
                                    <div>
                                        <h3 className="card-title">{student.full_name}</h3>
                                        <p className="card-subtitle">{student.register_number} — {student.department}</p>
                                    </div>
                                    <span className={`badge badge-${student.risk_level}`}>{student.risk_level}</span>
                                </div>

                                <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--space-4)', marginBottom: 'var(--space-4)' }}>
                                    <div className={`risk-circle risk-${student.risk_level}`} style={{ width: 56, height: 56, fontSize: 'var(--text-lg)' }}>
                                        {Math.round(student.overall_risk * 100)}%
                                    </div>
                                    <div>
                                        <p style={{ fontSize: 'var(--text-sm)', color: 'var(--color-text-secondary)' }}>
                                            Overall Risk Score
                                        </p>
                                        <p className={`stat-change ${student.risk_trend === 'up' ? 'stat-change-up' : student.risk_trend === 'down' ? 'stat-change-down' : ''}`}>
                                            {student.risk_trend === 'up' ? '↑ Rising' : student.risk_trend === 'down' ? '↓ Declining' : '→ Stable'}
                                        </p>
                                    </div>
                                </div>

                                {student.behavior_concern && (
                                    <div style={{ padding: 'var(--space-2) var(--space-3)', background: 'var(--color-risk-high-dim)', borderRadius: 'var(--radius-sm)', marginBottom: 'var(--space-4)' }}>
                                        <span style={{ fontSize: 'var(--text-xs)', color: 'var(--color-risk-high)', fontWeight: 'var(--font-weight-semibold)' }}>
                                            ⚠ Behavior Concern Flagged
                                        </span>
                                    </div>
                                )}

                                <div className="flex gap-2" style={{ flexWrap: 'wrap' }}>
                                    <a href={`/dashboard/faculty/student/${student.student_id}`} className="btn btn-secondary btn-sm">View Details</a>
                                    <button className="btn btn-ghost btn-sm" onClick={() => {
                                        setObservationModal({ student });
                                        setObsText('');
                                        setObsError('');
                                        setObsSuccess('');
                                    }}>Add Observation</button>
                                </div>
                            </div>
                        ))}
                    </div>
                )}
            </main>

            {/* Academic Monitoring Modal */}
            {showMonitoring && (
                <div style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.6)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 2000 }}>
                    <div className="card" style={{ width: '100%', maxWidth: 600, maxHeight: '90vh', overflowY: 'auto' }}>
                        <div className="card-header">
                            <h3 className="card-title">Student Academic Monitoring</h3>
                            <button onClick={() => setShowMonitoring(false)} style={{ background: 'none', border: 'none', cursor: 'pointer', fontSize: 20 }}>✕</button>
                        </div>

                        <div className="flex gap-2" style={{ marginBottom: 'var(--space-4)' }}>
                            <input
                                className="form-input"
                                placeholder="Search Register Number or Name"
                                value={searchQuery}
                                onChange={e => setSearchQuery(e.target.value)}
                            />
                            <button className="btn btn-primary" onClick={handleSearchStudent}>Search</button>
                        </div>

                        {selectedStudent && (
                            <div style={{ display: 'grid', gap: 'var(--space-4)', gridTemplateColumns: '1fr 1fr' }}>
                                <div>
                                    <label className="form-label">Attendance Percentage</label>
                                    <input type="number" className="form-input" value={monData.attendance_percentage} onChange={e => setMonData({ ...monData, attendance_percentage: e.target.value })} />
                                </div>
                                <div>
                                    <label className="form-label">Participation Rating (1-5)</label>
                                    <input type="number" min="1" max="5" className="form-input" value={monData.participation_rating} onChange={e => setMonData({ ...monData, participation_rating: e.target.value })} />
                                </div>
                                <div>
                                    <label className="form-label">Assignment Submission Rate (%)</label>
                                    <input type="number" className="form-input" value={monData.assignment_submission_rate} onChange={e => setMonData({ ...monData, assignment_submission_rate: e.target.value })} />
                                </div>
                                <div>
                                    <label className="form-label">Failed Subjects Count</label>
                                    <input type="number" className="form-input" value={monData.failed_subjects_count} onChange={e => setMonData({ ...monData, failed_subjects_count: e.target.value })} />
                                </div>
                                <div>
                                    <label className="form-label">Current GPA (out of 10)</label>
                                    <input type="number" step="0.1" className="form-input" value={monData.current_gpa} onChange={e => setMonData({ ...monData, current_gpa: e.target.value })} />
                                </div>
                                <div>
                                    <label className="form-label">Previous GPA</label>
                                    <input type="number" step="0.1" className="form-input" value={monData.previous_gpa} onChange={e => setMonData({ ...monData, previous_gpa: e.target.value })} />
                                </div>
                                <div style={{ gridColumn: 'span 2' }}>
                                    <label style={{ display: 'flex', alignItems: 'center', gap: 'var(--space-2)' }}>
                                        <input type="checkbox" checked={monData.behavior_concern} onChange={e => setMonData({ ...monData, behavior_concern: e.target.checked })} />
                                        Behavior Concern Flag (Yes/No)
                                    </label>
                                </div>

                                <div style={{ gridColumn: 'span 2' }}>
                                    {monMsg && <p style={{ color: 'var(--color-primary)', fontSize: '14px', marginBottom: '10px' }}>{monMsg}</p>}
                                    <div className="flex gap-2">
                                        <button className={`btn btn-primary ${monLoading ? 'btn-loading' : ''}`} onClick={handleSaveAcademicMonitor} disabled={monLoading}>
                                            Save Academic Update & Recalculate Risk
                                        </button>
                                    </div>
                                </div>
                            </div>
                        )}
                        {!selectedStudent && monMsg && <p>{monMsg}</p>}
                    </div>
                </div>
            )}

            {/* Add Observation Modal */}
            {observationModal && (
                <div style={{
                    position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.6)',
                    display: 'flex', alignItems: 'center', justifyContent: 'center',
                    zIndex: 2000, padding: 'var(--space-4)',
                }}>
                    <div className="card" style={{ width: '100%', maxWidth: 480 }}>
                        <div className="card-header">
                            <h3 className="card-title">Add Observation</h3>
                            <button onClick={() => setObservationModal(null)} style={{ background: 'none', border: 'none', cursor: 'pointer', color: 'var(--color-text-muted)', fontSize: 20 }}>✕</button>
                        </div>
                        <p style={{ fontSize: 'var(--text-sm)', color: 'var(--color-text-secondary)', marginBottom: 'var(--space-4)' }}>
                            Student: <strong>{observationModal.student.full_name}</strong> ({observationModal.student.register_number})
                        </p>
                        <div className="form-group">
                            <label className="form-label">Observation Notes</label>
                            <textarea
                                className="form-textarea"
                                rows={4}
                                placeholder="Describe the observation or intervention needed..."
                                value={obsText}
                                onChange={e => setObsText(e.target.value)}
                            />
                        </div>
                        {obsError && (
                            <div style={{ padding: 'var(--space-2) var(--space-3)', background: 'var(--color-risk-high-dim)', color: 'var(--color-risk-high)', borderRadius: 'var(--radius-sm)', fontSize: 'var(--text-sm)', marginBottom: 'var(--space-3)' }}>
                                {obsError}
                            </div>
                        )}
                        {obsSuccess && (
                            <div style={{ padding: 'var(--space-2) var(--space-3)', background: 'var(--color-risk-low-dim)', color: 'var(--color-risk-low)', borderRadius: 'var(--radius-sm)', fontSize: 'var(--text-sm)', marginBottom: 'var(--space-3)' }}>
                                {obsSuccess}
                            </div>
                        )}
                        <div className="flex gap-3" style={{ marginTop: 'var(--space-2)' }}>
                            <button className="btn btn-ghost btn-sm" onClick={() => setObservationModal(null)}>Cancel</button>
                            <button
                                className={`btn btn-primary btn-sm ${obsLoading ? 'btn-loading' : ''}`}
                                disabled={obsLoading}
                                onClick={handleAddObservation}
                            >
                                <span className="btn-text">{obsLoading ? 'Saving...' : 'Save Observation'}</span>
                            </button>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
}
