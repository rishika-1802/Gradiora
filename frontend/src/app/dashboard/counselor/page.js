'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import api from '@/lib/api';

export default function CounselorDashboard() {
    const router = useRouter();
    const [students, setStudents] = useState([]);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        const stored = localStorage.getItem('gradiora_user');
        if (!stored) { router.push('/login'); return; }
        const parsed = JSON.parse(stored);
        if (!['counselor', 'admin'].includes(parsed.role)) { router.push('/login'); return; }

        api.getFacultyStudents()
            .then(data => {
                // Sort by risk descending for priority list
                data.sort((a, b) => b.overall_risk - a.overall_risk);
                setStudents(data);
            })
            .catch(() => setStudents([]))
            .finally(() => setLoading(false));
    }, [router]);

    const handleLogout = () => { api.clearToken(); router.push('/login'); };

    const highRisk = students.filter(s => s.risk_level === 'high');
    const mediumRisk = students.filter(s => s.risk_level === 'medium');

    return (
        <div className="page-wrapper">
            <nav className="navbar">
                <div className="navbar-brand">
                    <span className="navbar-logo">Gradiora</span>
                    <span className="navbar-subtitle">Counselor Dashboard</span>
                </div>
                <div className="navbar-nav">
                    <button onClick={handleLogout} className="btn btn-ghost btn-sm">Sign Out</button>
                </div>
            </nav>

            <main className="main-content container">
                <h1 style={{ fontSize: 'var(--text-2xl)', fontWeight: 'var(--font-weight-bold)', marginBottom: 'var(--space-8)' }}>
                    Student Priority List
                </h1>

                {loading ? (
                    <div className="grid grid-2">
                        {[1, 2, 3, 4].map(i => <div key={i} className="card"><div className="skeleton skeleton-chart" /></div>)}
                    </div>
                ) : (
                    <>
                        {/* High Risk Priority */}
                        {highRisk.length > 0 && (
                            <div style={{ marginBottom: 'var(--space-8)' }}>
                                <h2 style={{ fontSize: 'var(--text-lg)', fontWeight: 'var(--font-weight-semibold)', color: 'var(--color-risk-high)', marginBottom: 'var(--space-4)' }}>
                                    High Priority ({highRisk.length})
                                </h2>
                                <div className="table-wrapper">
                                    <table className="data-table">
                                        <thead>
                                            <tr>
                                                <th>Student</th><th>Department</th><th>Risk Score</th><th>Trend</th><th>Actions</th>
                                            </tr>
                                        </thead>
                                        <tbody>
                                            {highRisk.map(s => (
                                                <tr key={s.student_id}>
                                                    <td style={{ fontWeight: 'var(--font-weight-medium)', color: 'var(--color-text-primary)' }}>
                                                        {s.full_name}<br />
                                                        <span style={{ fontSize: 'var(--text-xs)', color: 'var(--color-text-muted)' }}>{s.register_number}</span>
                                                    </td>
                                                    <td>{s.department}</td>
                                                    <td><span className="badge badge-high">{Math.round(s.overall_risk * 100)}%</span></td>
                                                    <td className={s.risk_trend === 'up' ? 'stat-change-up' : 'stat-change-down'}>
                                                        {s.risk_trend === 'up' ? '↑' : s.risk_trend === 'down' ? '↓' : '→'}
                                                    </td>
                                                    <td>
                                                        <div className="flex gap-2">
                                                            <a href={`/risk/${s.student_id}`} className="btn btn-secondary btn-sm">Details</a>
                                                            <button className="btn btn-ghost btn-sm" onClick={() => {
                                                                api.createIntervention({
                                                                    student_id: s.student_id,
                                                                    intervention_type: 'emotional',
                                                                    observations: 'Counselor follow-up initiated'
                                                                }).catch(() => { });
                                                            }}>Intervene</button>
                                                        </div>
                                                    </td>
                                                </tr>
                                            ))}
                                        </tbody>
                                    </table>
                                </div>
                            </div>
                        )}

                        {/* Medium Risk */}
                        {mediumRisk.length > 0 && (
                            <div>
                                <h2 style={{ fontSize: 'var(--text-lg)', fontWeight: 'var(--font-weight-semibold)', color: 'var(--color-risk-medium)', marginBottom: 'var(--space-4)' }}>
                                    Medium Priority ({mediumRisk.length})
                                </h2>
                                <div className="table-wrapper">
                                    <table className="data-table">
                                        <thead>
                                            <tr><th>Student</th><th>Department</th><th>Risk Score</th><th>Trend</th><th>Actions</th></tr>
                                        </thead>
                                        <tbody>
                                            {mediumRisk.map(s => (
                                                <tr key={s.student_id}>
                                                    <td style={{ fontWeight: 'var(--font-weight-medium)', color: 'var(--color-text-primary)' }}>
                                                        {s.full_name}<br />
                                                        <span style={{ fontSize: 'var(--text-xs)', color: 'var(--color-text-muted)' }}>{s.register_number}</span>
                                                    </td>
                                                    <td>{s.department}</td>
                                                    <td><span className="badge badge-medium">{Math.round(s.overall_risk * 100)}%</span></td>
                                                    <td>{s.risk_trend === 'up' ? '↑' : s.risk_trend === 'down' ? '↓' : '→'}</td>
                                                    <td>
                                                        <a href={`/risk/${s.student_id}`} className="btn btn-secondary btn-sm">Details</a>
                                                    </td>
                                                </tr>
                                            ))}
                                        </tbody>
                                    </table>
                                </div>
                            </div>
                        )}

                        {students.length === 0 && (
                            <div className="empty-state">
                                <p className="empty-state-title">No students to monitor</p>
                                <p className="empty-state-text">Student data will appear once students are registered and risk scores are computed.</p>
                            </div>
                        )}
                    </>
                )}
            </main>
        </div>
    );
}
