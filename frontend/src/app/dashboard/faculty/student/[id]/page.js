'use client';

import { useState, useEffect } from 'react';
import { useRouter, useParams } from 'next/navigation';
import api from '@/lib/api';
import { LineChart, Line, BarChart, Bar, Cell, XAxis, YAxis, Tooltip as RechartsTooltip, ResponsiveContainer, CartesianGrid } from 'recharts';

export default function StudentDetailPage() {
    const router = useRouter();
    const { id: studentId } = useParams();

    const [riskScores, setRiskScores] = useState([]);
    const [interventions, setInterventions] = useState([]);
    const [academicRecords, setAcademicRecords] = useState([]);
    const [attendanceRecords, setAttendanceRecords] = useState([]);
    const [studentInfo, setStudentInfo] = useState(null);
    const [loading, setLoading] = useState(true);

    // Actions
    const [obsText, setObsText] = useState('');
    const [obsLoading, setObsLoading] = useState(false);
    const [obsSuccess, setObsSuccess] = useState('');
    const [obsError, setObsError] = useState('');

    const [academicForm, setAcademicForm] = useState({
        attendance_percentage: '',
        current_gpa: '',
        previous_gpa: '',
        failed_subjects_count: '0',
        assignment_submission_rate: '100',
        semester: '',
        year: new Date().getFullYear().toString(),
        month: (new Date().getMonth() + 1).toString()
    });
    const [academicLoading, setAcademicLoading] = useState(false);
    const [academicSuccess, setAcademicSuccess] = useState('');
    const [academicError, setAcademicError] = useState('');

    // XAI
    const [showExplainModal, setShowExplainModal] = useState(false);
    const [explanation, setExplanation] = useState(null);
    const [explainLoading, setExplainLoading] = useState(false);

    useEffect(() => {
        const stored = localStorage.getItem('gradiora_user');
        if (!stored) { router.push('/login'); return; }
        const parsed = JSON.parse(stored);
        if (!['faculty', 'counselor', 'admin'].includes(parsed.role)) {
            router.push('/login'); return;
        }

        if (!studentId) return;

        Promise.all([
            api.getStudentRiskScores(studentId).catch(() => []),
            api.getStudentInterventions(studentId).catch(() => []),
            api.getFacultyStudent(studentId).catch(() => null),
            api.getStudentAcademicRecords(studentId).catch(() => []),
            api.getStudentAttendance(studentId).catch(() => [])
        ]).then(([risks, ivs, info, acad, att]) => {
            setRiskScores(risks);
            setInterventions(ivs);
            setStudentInfo(info);
            setAcademicRecords(acad);
            setAttendanceRecords(att);
        }).finally(() => setLoading(false));
    }, [router, studentId]);

    const handleAddObservation = async () => {
        if (!obsText.trim()) { setObsError('Please enter an observation note.'); return; }
        setObsLoading(true);
        setObsError('');
        setObsSuccess('');
        try {
            const result = await api.createIntervention({
                student_id: studentId,
                intervention_type: 'general',
                observations: obsText.trim(),
            });
            setInterventions(prev => [result, ...prev]);
            setObsSuccess('Observation recorded successfully.');
            setObsText('');
        } catch (err) {
            setObsError(err.message || 'Failed to save observation.');
        } finally {
            setObsLoading(false);
        }
    };

    const handleAddAcademicLog = async () => {
        if (!academicForm.attendance_percentage || !academicForm.current_gpa || !academicForm.semester) {
            setAcademicError('Please fill out all required fields.');
            return;
        }
        setAcademicLoading(true);
        setAcademicError('');
        setAcademicSuccess('');
        try {
            const data = {
                student_id: studentId,
                attendance_percentage: parseFloat(academicForm.attendance_percentage),
                current_gpa: parseFloat(academicForm.current_gpa),
                previous_gpa: academicForm.previous_gpa ? parseFloat(academicForm.previous_gpa) : null,
                failed_subjects_count: parseInt(academicForm.failed_subjects_count),
                assignment_submission_rate: parseFloat(academicForm.assignment_submission_rate),
                semester: parseInt(academicForm.semester),
                year: parseInt(academicForm.year),
                month: parseInt(academicForm.month)
            };
            await api.updateFacultyAcademic(data);

            // Refresh
            const [risks, acad, att] = await Promise.all([
                api.getStudentRiskScores(studentId),
                api.getStudentAcademicRecords(studentId),
                api.getStudentAttendance(studentId)
            ]);
            setRiskScores(risks);
            setAcademicRecords(acad);
            setAttendanceRecords(att);

            setAcademicSuccess('Academic log added successfully.');
            setAcademicForm(prev => ({ ...prev, attendance_percentage: '', current_gpa: '', previous_gpa: '' }));
        } catch (err) {
            setAcademicError(err.message || 'Failed to save academic log.');
        } finally {
            setAcademicLoading(false);
        }
    };

    const handleExplain = async () => {
        setShowExplainModal(true);
        if (!explanation) {
            setExplainLoading(true);
            try {
                const expl = await api.getRiskExplanation(studentId);
                setExplanation(expl);
            } catch (err) {
                console.error(err);
            } finally {
                setExplainLoading(false);
            }
        }
    };

    const latest = riskScores[0];
    const riskLevel = latest?.risk_level || 'low';

    if (loading) {
        return (
            <div className="page-wrapper">
                <nav className="navbar">
                    <div className="navbar-brand"><span className="navbar-logo">Gradiora</span></div>
                </nav>
                <main className="main-content container">
                    <div className="grid grid-2">
                        {[1, 2, 3, 4].map(i => <div key={i} className="card"><div className="skeleton skeleton-chart" /></div>)}
                    </div>
                </main>
            </div>
        );
    }

    const trendData = [...riskScores].reverse().map(r => ({
        name: `M${r.month}`,
        risk: r.overall_risk
    }));

    const gpaData = [...academicRecords].reverse().map(r => ({
        name: `S${r.semester} ${r.year}`,
        gpa: r.current_gpa
    }));

    const attData = [...attendanceRecords].reverse().map(r => ({
        name: `M${r.month} ${r.year}`,
        attendance: r.attendance_percentage
    }));

    const driverData = latest ? [
        { name: 'Academic', value: Math.round(latest.academic_risk * 100), fill: 'var(--color-accent-blue)' },
        { name: 'Emotional', value: Math.round(latest.emotional_risk * 100), fill: 'var(--color-risk-medium)' },
        { name: 'Financial', value: Math.round(latest.financial_risk * 100), fill: 'var(--color-accent-teal)' }
    ] : [];

    const shapData = explanation?.shap_values ? Object.entries(explanation.shap_values).map(([k, v]) => ({ feature: k, impact: v }))
        : explanation?.top_factors?.map(f => ({ feature: f, impact: 0.15 })) || [];

    return (
        <div className="page-wrapper">
            <nav className="navbar">
                <div className="navbar-brand">
                    <span className="navbar-logo">Gradiora</span>
                    <span className="navbar-subtitle">Student Risk Detail</span>
                </div>
                <div className="navbar-nav">
                    <a href="/dashboard/faculty" className="btn btn-ghost btn-sm">← Back to Dashboard</a>
                </div>
            </nav>

            <main className="main-content container">
                {/* Profile Summary & Actions */}
                <div className="card" style={{ marginBottom: 'var(--space-8)' }}>
                    <div className="flex" style={{ justifyContent: 'space-between', alignItems: 'center' }}>
                        <div>
                            <h2 style={{ fontSize: 'var(--text-xl)', fontWeight: 'var(--font-weight-bold)' }}>{studentInfo?.full_name || 'Student Profile'}</h2>
                            <p style={{ color: 'var(--color-text-secondary)', marginTop: 'var(--space-1)' }}>
                                {studentInfo?.register_number} • {studentInfo?.department} • Year {studentInfo?.year_of_study} • Semester {studentInfo?.semester}
                            </p>
                            <p style={{ color: 'var(--color-text-muted)', fontSize: 'var(--text-sm)' }}>{studentInfo?.college_name}</p>
                        </div>
                        <div className="flex gap-2">
                            <button className="btn btn-outline btn-sm">Schedule Meeting</button>
                            <button className="btn btn-primary btn-sm" onClick={() => document.getElementById('academic-form').scrollIntoView()}>Add Academic Log</button>
                        </div>
                    </div>
                </div>

                {/* Risk Overview */}
                <div className="grid grid-4" style={{ marginBottom: 'var(--space-8)' }}>
                    <div className="card" style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center' }}>
                        <span className="stat-label">Overall Risk</span>
                        <div className={`risk-circle risk-${riskLevel}`} style={{ width: 72, height: 72, margin: 'var(--space-2) 0', fontSize: '1.5rem' }}>
                            {Math.round((latest?.overall_risk ?? 0) * 100)}%
                        </div>
                        <span className={`badge badge-${riskLevel}`}>{riskLevel.toUpperCase()} RISK</span>
                        {
                            (
                                <button className="btn btn-ghost btn-sm" style={{ marginTop: 'var(--space-2)', color: `var(--color-risk-${riskLevel})` }} onClick={handleExplain}>
                                    Why is this student {riskLevel} risk?
                                </button>
                            )
                        }
                    </div >
                    <div className="card" style={{ gridColumn: 'span 3', display: 'flex', gap: 'var(--space-8)' }}>
                        <div style={{ flex: 1, display: 'flex', flexDirection: 'column', gap: 'var(--space-4)' }}>
                            <h3 style={{ fontSize: 'var(--text-md)', fontWeight: 'var(--font-weight-semibold)', marginBottom: 'var(--space-2)' }}>Risk Driver Breakdown</h3>

                            <div className="stat-card" style={{ display: 'flex', justifyContent: 'space-between', padding: '12px', background: 'var(--color-bg-elevated)', borderRadius: '8px', border: '1px solid var(--color-border)' }}>
                                <span className="stat-label" style={{ margin: 0, color: 'var(--color-accent-blue)' }}>Academic Risk</span>
                                <span className="stat-value" style={{ fontSize: '16px', fontWeight: 'bold' }}>{(latest?.academic_risk ?? 0).toFixed(3)}</span>
                            </div>

                            <div className="stat-card" style={{ display: 'flex', justifyContent: 'space-between', padding: '12px', background: 'var(--color-bg-elevated)', borderRadius: '8px', border: '1px solid var(--color-border)' }}>
                                <span className="stat-label" style={{ margin: 0, color: 'var(--color-risk-medium)' }}>Emotional Risk</span>
                                <span className="stat-value" style={{ fontSize: '16px', fontWeight: 'bold' }}>{(latest?.emotional_risk ?? 0).toFixed(3)}</span>
                            </div>

                            <div className="stat-card" style={{ display: 'flex', justifyContent: 'space-between', padding: '12px', background: 'var(--color-bg-elevated)', borderRadius: '8px', border: '1px solid var(--color-border)' }}>
                                <span className="stat-label" style={{ margin: 0, color: 'var(--color-accent-teal)' }}>Financial Risk</span>
                                <span className="stat-value" style={{ fontSize: '16px', fontWeight: 'bold' }}>{(latest?.financial_risk ?? 0).toFixed(3)}</span>
                            </div>
                        </div>
                    </div>
                </div>

                {/* Charts Row */}
                <div className="grid grid-3" style={{ marginBottom: 'var(--space-8)' }}>
                    <div className="card">
                        <h3 className="card-title" style={{ marginBottom: 'var(--space-4)' }}>Risk Probability Trend</h3>
                        <ResponsiveContainer width="100%" height={200}>
                            <LineChart data={trendData}>
                                <CartesianGrid strokeDasharray="3 3" vertical={false} />
                                <XAxis dataKey="name" style={{ fontSize: '12px' }} />
                                <YAxis style={{ fontSize: '12px' }} />
                                <RechartsTooltip />
                                <Line type="monotone" dataKey="risk" stroke="var(--color-risk-high)" strokeWidth={3} dot={{ r: 4 }} activeDot={{ r: 6 }} />
                            </LineChart>
                        </ResponsiveContainer>
                    </div>
                    <div className="card">
                        <h3 className="card-title" style={{ marginBottom: 'var(--space-4)' }}>GPA Trend</h3>
                        <ResponsiveContainer width="100%" height={200}>
                            <LineChart data={gpaData}>
                                <CartesianGrid strokeDasharray="3 3" vertical={false} />
                                <XAxis dataKey="name" style={{ fontSize: '12px' }} />
                                <YAxis domain={['dataMin - 1', 'dataMax + 1']} style={{ fontSize: '12px' }} />
                                <RechartsTooltip />
                                <Line type="monotone" dataKey="gpa" stroke="var(--color-accent-blue)" strokeWidth={3} dot={{ r: 4 }} activeDot={{ r: 6 }} />
                            </LineChart>
                        </ResponsiveContainer>
                    </div>
                    <div className="card">
                        <h3 className="card-title" style={{ marginBottom: 'var(--space-4)' }}>Attendance Trend</h3>
                        <ResponsiveContainer width="100%" height={200}>
                            <LineChart data={attData}>
                                <CartesianGrid strokeDasharray="3 3" vertical={false} />
                                <XAxis dataKey="name" style={{ fontSize: '12px' }} />
                                <YAxis domain={[0, 100]} style={{ fontSize: '12px' }} />
                                <RechartsTooltip />
                                <Line type="monotone" dataKey="attendance" stroke="var(--color-accent-teal)" strokeWidth={3} dot={{ r: 4 }} activeDot={{ r: 6 }} />
                            </LineChart>
                        </ResponsiveContainer>
                    </div>
                </div >

                {/* Risk Timeline / History */}
                < div className="card" style={{ marginBottom: 'var(--space-8)' }}>
                    <h3 className="card-title" style={{ marginBottom: 'var(--space-4)' }}>Risk Level Timeline</h3>
                    <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-3)' }}>
                        {[...riskScores].map(r => (
                            <div key={r.id} style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: 'var(--space-3)', background: 'var(--color-bg-elevated)', borderRadius: 'var(--radius-sm)', borderLeft: `4px solid ${r.risk_level === 'high' ? 'var(--color-risk-high)' : r.risk_level === 'medium' ? 'var(--color-risk-medium)' : 'var(--color-risk-low)'}` }}>
                                <span style={{ fontWeight: '500', color: 'var(--color-text-primary)' }}>Month {r.month}, {r.year}</span>
                                <span className={`badge badge-${r.risk_level}`}>{r.risk_level.toUpperCase()}</span>
                            </div>
                        ))}
                    </div>
                </div >

                {/* Academic History Table */}
                < div className="card" style={{ marginBottom: 'var(--space-8)' }}>
                    <div className="card-header">
                        <h3 className="card-title">Academic History</h3>
                    </div>
                    {
                        academicRecords.length === 0 ? (
                            <div className="empty-state" style={{ padding: 'var(--space-6)' }}>
                                <p className="empty-state-text">No academic logs recorded yet.</p>
                            </div>
                        ) : (
                            <div style={{ overflowX: 'auto' }}>
                                <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left', fontSize: 'var(--text-sm)' }}>
                                    <thead>
                                        <tr style={{ borderBottom: '1px solid var(--color-border)', color: 'var(--color-text-secondary)' }}>
                                            <th style={{ padding: 'var(--space-3)' }}>Semester / Year</th>
                                            <th style={{ padding: 'var(--space-3)' }}>GPA</th>
                                            <th style={{ padding: 'var(--space-3)' }}>Failed Subjects</th>
                                            <th style={{ padding: 'var(--space-3)' }}>Assignment %</th>
                                            <th style={{ padding: 'var(--space-3)' }}>Logged Date</th>
                                        </tr>
                                    </thead>
                                    <tbody>
                                        {academicRecords.map(r => (
                                            <tr key={r.id} style={{ borderBottom: '1px solid var(--color-border)' }}>
                                                <td style={{ padding: 'var(--space-3)' }}>Sem {r.semester}, {r.year}</td>
                                                <td style={{ padding: 'var(--space-3)' }}>{r.current_gpa.toFixed(2)}</td>
                                                <td style={{ padding: 'var(--space-3)' }}>{r.failed_subjects_count}</td>
                                                <td style={{ padding: 'var(--space-3)' }}>{r.assignment_submission_rate}%</td>
                                                <td style={{ padding: 'var(--space-3)', color: 'var(--color-text-muted)' }}>{new Date(r.created_at).toLocaleString()}</td>
                                            </tr>
                                        ))}
                                    </tbody>
                                </table>
                            </div>
                        )
                    }
                </div >

                <div className="grid grid-2" style={{ marginBottom: 'var(--space-8)' }}>
                    {/* Add Academic Log Form */}
                    <div className="card" id="academic-form">
                        <div className="card-header">
                            <h3 className="card-title">Add Academic Log</h3>
                        </div>
                        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 'var(--space-4)' }}>
                            <div className="form-group">
                                <label className="form-label">Semester</label>
                                <input type="number" className="form-input" value={academicForm.semester} onChange={(e) => setAcademicForm({ ...academicForm, semester: e.target.value })} />
                            </div>
                            <div className="form-group">
                                <label className="form-label">Month</label>
                                <input type="number" className="form-input" value={academicForm.month} onChange={(e) => setAcademicForm({ ...academicForm, month: e.target.value })} />
                            </div>
                            <div className="form-group">
                                <label className="form-label">Year</label>
                                <input type="number" className="form-input" value={academicForm.year} onChange={(e) => setAcademicForm({ ...academicForm, year: e.target.value })} />
                            </div>
                            <div className="form-group">
                                <label className="form-label">Attendance %</label>
                                <input type="number" className="form-input" value={academicForm.attendance_percentage} onChange={(e) => setAcademicForm({ ...academicForm, attendance_percentage: e.target.value })} />
                            </div>
                            <div className="form-group">
                                <label className="form-label">Current GPA</label>
                                <input type="number" step="0.01" className="form-input" value={academicForm.current_gpa} onChange={(e) => setAcademicForm({ ...academicForm, current_gpa: e.target.value })} />
                            </div>
                            <div className="form-group">
                                <label className="form-label">Previous GPA</label>
                                <input type="number" step="0.01" className="form-input" value={academicForm.previous_gpa} onChange={(e) => setAcademicForm({ ...academicForm, previous_gpa: e.target.value })} />
                            </div>
                            <div className="form-group">
                                <label className="form-label">Failed Subjects</label>
                                <input type="number" className="form-input" value={academicForm.failed_subjects_count} onChange={(e) => setAcademicForm({ ...academicForm, failed_subjects_count: e.target.value })} />
                            </div>
                            <div className="form-group">
                                <label className="form-label">Assignment Submission %</label>
                                <input type="number" className="form-input" value={academicForm.assignment_submission_rate} onChange={(e) => setAcademicForm({ ...academicForm, assignment_submission_rate: e.target.value })} />
                            </div>
                        </div>

                        {academicError && (
                            <div style={{ padding: 'var(--space-2) var(--space-3)', background: 'var(--color-risk-high-dim)', color: 'var(--color-risk-high)', borderRadius: 'var(--radius-sm)', fontSize: 'var(--text-sm)', margin: 'var(--space-3) 0' }}>
                                {academicError}
                            </div>
                        )}
                        {academicSuccess && (
                            <div style={{ padding: 'var(--space-2) var(--space-3)', background: 'var(--color-risk-low-dim)', color: 'var(--color-risk-low)', borderRadius: 'var(--radius-sm)', fontSize: 'var(--text-sm)', margin: 'var(--space-3) 0' }}>
                                {academicSuccess}
                            </div>
                        )}
                        <button
                            className={`btn btn-primary btn-sm ${academicLoading ? 'btn-loading' : ''}`}
                            disabled={academicLoading}
                            onClick={handleAddAcademicLog}
                            style={{ width: '100%', marginTop: 'var(--space-4)' }}
                        >
                            <span className="btn-text">{academicLoading ? 'Saving...' : 'Save Academic Log'}</span>
                        </button>
                    </div>

                    {/* Intervention History */}
                    <div className="card">
                        <div className="card-header">
                            <h3 className="card-title">Intervention History</h3>
                            <span className="badge badge-medium">{interventions.length}</span>
                        </div>
                        {interventions.length === 0 ? (
                            <div className="empty-state" style={{ padding: 'var(--space-6)' }}>
                                <p className="empty-state-text">No interventions recorded yet.</p>
                            </div>
                        ) : (
                            <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-3)', maxHeight: 500, overflowY: 'auto' }}>
                                {interventions.map(iv => (
                                    <div key={iv.id} style={{ padding: 'var(--space-3)', background: 'var(--color-bg-elevated)', borderRadius: 'var(--radius-sm)', borderLeft: `3px solid ${iv.status === 'resolved' ? 'var(--color-risk-low)' : iv.status === 'ongoing' ? 'var(--color-risk-medium)' : 'var(--color-accent-teal)'}` }}>
                                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 4 }}>
                                            <span style={{ fontSize: 'var(--text-xs)', fontWeight: 'var(--font-weight-semibold)', textTransform: 'capitalize', color: 'var(--color-text-primary)' }}>{iv.intervention_type}</span>
                                            <span className={`badge badge-${iv.status === 'resolved' ? 'low' : iv.status === 'ongoing' ? 'medium' : 'medium'}`} style={{ fontSize: 10 }}>{iv.status}</span>
                                        </div>
                                        {iv.observations && (
                                            <p style={{ fontSize: 'var(--text-xs)', color: 'var(--color-text-secondary)' }}>{iv.observations}</p>
                                        )}
                                        <p style={{ fontSize: 10, color: 'var(--color-text-muted)', marginTop: 4 }}>
                                            {new Date(iv.created_at).toLocaleDateString()}
                                        </p>
                                    </div>
                                ))}
                            </div>
                        )}
                    </div>
                </div>
            </main >

            {/* Explain AI Modal */}
            {
                showExplainModal && (
                    <div style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.6)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 2000 }}>
                        <div className="card" style={{ width: '100%', maxWidth: 600 }}>
                            <div className="card-header">
                                <h3 className="card-title" style={{ textTransform: 'capitalize' }}>Why is this student {riskLevel} risk?</h3>
                                <button onClick={() => setShowExplainModal(false)} style={{ background: 'none', border: 'none', cursor: 'pointer', fontSize: 20 }}>✕</button>
                            </div>
                            {explainLoading ? (
                                <div style={{ padding: 'var(--space-8)', textAlign: 'center' }}><div className="skeleton skeleton-chart" /></div>
                            ) : explanation ? (
                                <div>
                                    <p style={{ fontSize: 'var(--text-sm)', color: 'var(--color-text-primary)', marginBottom: 'var(--space-4)', fontStyle: 'italic', background: 'var(--color-bg-elevated)', padding: 'var(--space-3)', borderRadius: 'var(--radius-sm)' }}>
                                        {explanation.explanation_text || "This student’s risk increased mainly due to recent academic dropping factors."}
                                    </p>

                                    <h4 style={{ fontSize: 'var(--text-sm)', fontWeight: '600', marginBottom: 'var(--space-3)' }}>Top Contributing Factors (SHAP Values)</h4>
                                    <ResponsiveContainer width="100%" height={220}>
                                        <BarChart data={shapData} layout="vertical" margin={{ left: 40, right: 30 }}>
                                            <CartesianGrid strokeDasharray="3 3" horizontal={false} />
                                            <XAxis type="number" hide />
                                            <YAxis dataKey="feature" type="category" width={100} style={{ fontSize: '11px' }} />
                                            <RechartsTooltip formatter={(value) => `${value > 0 ? '+' : ''}${parseFloat(value).toFixed(2)} impact`} />
                                            <Bar dataKey="impact" >
                                                {
                                                    shapData.map((entry, index) => (
                                                        <Cell key={`cell-${index}`} fill={entry.impact > 0 ? 'var(--color-risk-high)' : 'var(--color-accent-blue)'} />
                                                    ))
                                                }
                                            </Bar>
                                        </BarChart>
                                    </ResponsiveContainer>
                                </div>
                            ) : (
                                <p style={{ color: 'var(--color-risk-high)' }}>Failed to load risk explanation.</p>
                            )}
                            <div style={{ marginTop: 'var(--space-4)', textAlign: 'right' }}>
                                <button className="btn btn-ghost btn-sm" onClick={() => setShowExplainModal(false)}>Close</button>
                            </div>
                        </div>
                    </div>
                )
            }
        </div >
    );
}
