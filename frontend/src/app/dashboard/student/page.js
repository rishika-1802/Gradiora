/* eslint-disable react-hooks/set-state-in-effect */
'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import api from '@/lib/api';
import {
    LineChart, Line, BarChart, Bar, XAxis, YAxis,
    Tooltip as RechartsTooltip, ResponsiveContainer, CartesianGrid, Legend
} from 'recharts';

const monthNames = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
const formatMonth = (m) => monthNames[parseInt(m, 10) - 1] || `M${m}`;

export default function StudentDashboard() {
    const router = useRouter();
    const [data, setData] = useState(null);
    const [loading, setLoading] = useState(true);
    const [user, setUser] = useState(null);
    const [finSubmitting, setFinSubmitting] = useState(false);
    const [finForm, setFinForm] = useState({
        working_part_time: false,
        work_hours: 0,
        tuition_difficulty: 1,
        scholarship_dependent: false,
        financial_pressure_study_impact: 1,
    });

    useEffect(() => {
        const stored = localStorage.getItem('gradiora_user');
        if (!stored) { router.push('/login'); return; }
        const parsed = JSON.parse(stored);
        if (parsed.role !== 'student') { router.push('/login'); return; }
        setUser(parsed);

        api.getStudentDashboard()
            .then(setData)
            .catch(() => setData(null))
            .finally(() => setLoading(false));
    }, [router]);

    const handleLogout = () => {
        api.clearToken();
        router.push('/login');
    };

    const handleFinancialSubmit = async (e) => {
        e.preventDefault();
        if (!user) return;
        setFinSubmitting(true);
        try {
            const has_diff = Number(finForm.tuition_difficulty) > 2 || Number(finForm.financial_pressure_study_impact) > 3;
            const res = await api.submitFinancialIndicator({
                working_part_time: finForm.working_part_time,
                work_hours: Number(finForm.work_hours),
                tuition_difficulty: Number(finForm.tuition_difficulty),
                scholarship_dependent: finForm.scholarship_dependent,
                financial_pressure_study_impact: Number(finForm.financial_pressure_study_impact),
                has_financial_difficulty: has_diff,
                semester: data?.user?.semester || 1,
                year: new Date().getFullYear(),
            });
            setData(prev => ({ ...prev, financial_indicator_submitted: true }));
            alert(res?.message || 'Successfully submitted financial self-assessment.');
        } catch (err) {
            console.error('Failed to submit financial indicator:', err);
            alert(err.message || 'Failed to submit. Check privacy settings.');
        } finally {
            setFinSubmitting(false);
        }
    };

    if (loading) {
        return (
            <div className="page-wrapper">
                <nav className="navbar">
                    <div className="navbar-brand"><span className="navbar-logo">Gradiora</span></div>
                </nav>
                <main className="main-content container">
                    <div className="grid grid-4" style={{ gap: '24px' }}>
                        {[1, 2, 3, 4].map(i => (
                            <div key={i} className="card" style={{ borderRadius: '12px' }}><div className="skeleton skeleton-chart" /></div>
                        ))}
                    </div>
                </main>
            </div>
        );
    }

    const risk = data?.risk_current;
    const riskLevel = risk?.risk_level || 'low';
    const riskPct = risk ? Math.round(risk.overall_risk * 100) : 0;
    const academicRisk = risk?.academic_risk ?? 0;
    const emotionalRisk = risk?.emotional_risk ?? 0;
    const financialRisk = risk?.financial_risk ?? 0;

    // Process Risk Data
    const riskData = data?.risk_trend ? [...data.risk_trend].map(r => ({
        name: formatMonth(r.month),
        risk: parseFloat(r.overall_risk.toFixed(3)),
        level: r.risk_level,
        score: parseFloat(r.overall_risk.toFixed(3))
    })) : [];

    // Process GPA Data (Aggregate by semester)
    const aggregatedGPA = data?.academic_trend?.reduce((acc, curr) => {
        const key = `S${curr.semester}-${curr.year || 0}`;
        if (!acc[key]) acc[key] = { semester: curr.semester, year: curr.year || 0, total: 0, count: 0 };
        acc[key].total += curr.gpa;
        acc[key].count += 1;
        return acc;
    }, {});
    const gpaData = aggregatedGPA ? Object.values(aggregatedGPA).map(d => ({
        name: `S${d.semester}`,
        gpa: parseFloat((d.total / d.count).toFixed(2))
    })).sort((a, b) => {
        if (a.year !== b.year) return (a.year || 0) - (b.year || 0);
        return a.semester - b.semester;
    }) : [];

    // Process Attendance Data
    const attendanceData = data?.attendance_trend ? [...data.attendance_trend].map(r => ({
        name: formatMonth(r.month),
        percentage: parseFloat(Number(r.percentage).toFixed(1))
    })) : [];

    // Process Emotional Data
    const emotionalData = data?.emotional_trend ? [...data.emotional_trend].map(r => ({
        name: formatMonth(r.month),
        stress: r.stress,
        motivation: r.motivation,
        sleep: r.sleep
    })) : [];

    const CustomRiskTooltip = ({ active, payload, label }) => {
        if (active && payload && payload.length) {
            return (
                <div style={{ background: '#fff', border: '1px solid #ccc', padding: '12px', borderRadius: '8px', boxShadow: '0 4px 6px rgba(0,0,0,0.1)' }}>
                    <p style={{ margin: '0 0 8px 0', fontWeight: 'bold', fontSize: '14px' }}>Month: {label}</p>
                    <p style={{ margin: '0 0 4px 0', fontSize: '14px', color: '#333' }}>Risk Score: <strong>{payload[0].payload.score}</strong></p>
                    <p style={{ margin: 0, fontSize: '14px', color: '#555' }}>Risk Level: <span style={{ textTransform: 'capitalize' }}>{payload[0].payload.level}</span></p>
                </div>
            );
        }
        return null;
    };

    return (
        <div className="page-wrapper">
            {/* Navbar */}
            <nav className="navbar">
                <div className="navbar-brand">
                    <span className="navbar-logo">Gradiora</span>
                    <span className="navbar-subtitle">Student Dashboard</span>
                </div>
                <div className="navbar-nav">
                    <a href="/study-plan" className="nav-link">Study Plan</a>
                    <a href="/booking" className="nav-link">Book Support</a>
                    <a href="/self-assessment" className="nav-link">Self-Assessment</a>
                    <button onClick={handleLogout} className="btn btn-ghost btn-sm">Sign Out</button>
                </div>
            </nav>

            <main className="main-content container">
                {/* Welcome Header */}
                <div style={{ marginBottom: '24px' }}>
                    <h1 style={{ fontSize: 'var(--text-2xl)', fontWeight: 'var(--font-weight-bold)' }}>
                        Welcome back, {data?.user?.full_name || user?.full_name || 'Student'}
                    </h1>
                    <p className="text-sm text-muted" style={{ marginTop: '8px' }}>
                        {data?.user?.department} — Semester {data?.user?.semester}
                    </p>
                </div>

                {/* ROW 1: 2/3 Risk Trend, 1/3 Risk Level Indicator Card */}
                <div style={{
                    display: 'flex',
                    gap: '24px',
                    marginBottom: '24px',
                    alignItems: 'stretch'
                }}>
                    <div className="card" style={{ flex: '2 1 0%', minWidth: 0, borderRadius: '12px', display: 'flex', flexDirection: 'column' }}>
                        <div className="card-header" style={{ padding: '24px 24px 0 24px' }}>
                            <h3 className="card-title" style={{ textAlign: 'left', margin: 0 }}>Dropout Risk Trend</h3>
                        </div>
                        <div style={{ padding: '24px', flex: 1, minHeight: '300px' }}>
                            {riskData.length > 0 ? (
                                <ResponsiveContainer width="100%" height="100%">
                                    <LineChart data={riskData} margin={{ top: 10, right: 30, left: 0, bottom: 0 }}>
                                        <defs>
                                            <linearGradient id="colorRisk" x1="0" y1="0" x2="1" y2="0">
                                                <stop offset="0%" stopColor="#f87171" />
                                                <stop offset="100%" stopColor="#dc2626" />
                                            </linearGradient>
                                        </defs>
                                        <CartesianGrid strokeDasharray="3 3" vertical={false} />
                                        <XAxis dataKey="name" style={{ fontSize: '12px' }} />
                                        <YAxis style={{ fontSize: '12px' }} tickFormatter={(val) => val === 0 ? '0' : val.toFixed(1)} />
                                        <RechartsTooltip content={<CustomRiskTooltip />} />
                                        <Line
                                            type="monotone"
                                            dataKey="risk"
                                            stroke="url(#colorRisk)"
                                            strokeWidth={3}
                                            dot={{ r: 4, fill: '#dc2626' }}
                                            activeDot={{ r: 6 }}
                                        />
                                    </LineChart>
                                </ResponsiveContainer>
                            ) : (
                                <div className="empty-state">
                                    <p className="empty-state-text">No risk data available yet</p>
                                </div>
                            )}
                        </div>
                    </div>

                    <div className="card" style={{ flex: '1 1 0%', minWidth: 0, borderRadius: '12px', display: 'flex', flexDirection: 'column' }}>
                        <div className="card-header" style={{ padding: '24px 24px 0 24px' }}>
                            <h3 className="card-title" style={{ textAlign: 'left', margin: 0 }}>Risk Indicator</h3>
                        </div>
                        <div style={{ padding: '24px', flex: 1, display: 'flex', flexDirection: 'column', gap: '16px' }}>
                            <div className="stat-card" style={{ background: 'var(--color-bg-elevated)', padding: '16px', borderRadius: '8px', border: '1px solid var(--color-border)' }}>
                                <span className="stat-label">Overall Risk</span>
                                <div className="risk-indicator" style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', margin: '16px 0' }}>
                                    <div className={`risk-circle risk-${riskLevel}`} style={{ width: 72, height: 72, margin: '0 auto', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                                        {riskPct}%
                                    </div>
                                </div>
                                <div style={{ textAlign: 'center' }}>
                                    <span className={`badge badge-${riskLevel}`}>{riskLevel} risk</span>
                                </div>
                            </div>

                            <div className="stat-card" style={{ display: 'flex', justifyContent: 'space-between', padding: '12px', background: 'var(--color-bg-elevated)', borderRadius: '8px', border: '1px solid var(--color-border)' }}>
                                <span className="stat-label" style={{ margin: 0, color: 'var(--color-accent-blue)' }}>Academic Risk</span>
                                <span className="stat-value" style={{ fontSize: '16px', fontWeight: 'bold', color: 'var(--color-text-primary)' }}>{academicRisk.toFixed(3)}</span>
                            </div>

                            <div className="stat-card" style={{ display: 'flex', justifyContent: 'space-between', padding: '12px', background: 'var(--color-bg-elevated)', borderRadius: '8px', border: '1px solid var(--color-border)' }}>
                                <span className="stat-label" style={{ margin: 0, color: 'var(--color-risk-medium)' }}>Emotional Risk</span>
                                <span className="stat-value" style={{ fontSize: '16px', fontWeight: 'bold', color: 'var(--color-text-primary)' }}>{emotionalRisk.toFixed(3)}</span>
                            </div>

                            <div className="stat-card" style={{ display: 'flex', justifyContent: 'space-between', padding: '12px', background: 'var(--color-bg-elevated)', borderRadius: '8px', border: '1px solid var(--color-border)' }}>
                                <span className="stat-label" style={{ margin: 0, color: 'var(--color-accent-teal)' }}>Financial Risk</span>
                                <span className="stat-value" style={{ fontSize: '16px', fontWeight: 'bold', color: 'var(--color-text-primary)' }}>{financialRisk.toFixed(3)}</span>
                            </div>
                        </div>
                    </div>
                </div>

                {/* ROW 2: 1/2 GPA Trend, 1/2 Attendance Trend */}
                <div style={{
                    display: 'flex',
                    gap: '24px',
                    marginBottom: '24px',
                    alignItems: 'stretch'
                }}>
                    <div className="card" style={{ flex: '1 1 0%', minWidth: 0, borderRadius: '12px', display: 'flex', flexDirection: 'column' }}>
                        <div className="card-header" style={{ padding: '24px 24px 0 24px' }}>
                            <h3 className="card-title" style={{ textAlign: 'left', margin: 0 }}>GPA Trend</h3>
                        </div>
                        <div style={{ padding: '24px', flex: 1, minHeight: '300px' }}>
                            {gpaData.length > 0 ? (
                                <ResponsiveContainer width="100%" height="100%">
                                    <BarChart data={gpaData} margin={{ top: 10, right: 30, left: 0, bottom: 0 }}>
                                        <CartesianGrid strokeDasharray="3 3" vertical={false} />
                                        <XAxis dataKey="name" style={{ fontSize: '12px' }} />
                                        <YAxis style={{ fontSize: '12px' }} domain={[0, 'auto']} />
                                        <RechartsTooltip
                                            formatter={(value) => [value, 'GPA']}
                                            cursor={{ fill: 'rgba(0,0,0,0.05)' }}
                                            contentStyle={{ borderRadius: '8px' }}
                                        />
                                        <Bar dataKey="gpa" fill="var(--color-accent-teal)" radius={[4, 4, 0, 0]} />
                                    </BarChart>
                                </ResponsiveContainer>
                            ) : (
                                <div className="empty-state">
                                    <p className="empty-state-text">No academic data available</p>
                                </div>
                            )}
                        </div>
                    </div>

                    <div className="card" style={{ flex: '1 1 0%', minWidth: 0, borderRadius: '12px', display: 'flex', flexDirection: 'column' }}>
                        <div className="card-header" style={{ padding: '24px 24px 0 24px' }}>
                            <h3 className="card-title" style={{ textAlign: 'left', margin: 0 }}>Attendance Trend</h3>
                        </div>
                        <div style={{ padding: '24px', flex: 1, minHeight: '300px' }}>
                            {attendanceData.length > 0 ? (
                                <ResponsiveContainer width="100%" height="100%">
                                    <BarChart data={attendanceData} margin={{ top: 10, right: 30, left: 0, bottom: 0 }}>
                                        <CartesianGrid strokeDasharray="3 3" vertical={false} />
                                        <XAxis dataKey="name" style={{ fontSize: '12px' }} />
                                        <YAxis style={{ fontSize: '12px' }} domain={[0, 100]} tickFormatter={(val) => val === 0 ? '0' : `${Number(val.toFixed(1))}%`} />
                                        <RechartsTooltip
                                            formatter={(value) => [`${value}%`, 'Attendance']}
                                            cursor={{ fill: 'rgba(0,0,0,0.05)' }}
                                            contentStyle={{ borderRadius: '8px' }}
                                        />
                                        <Bar dataKey="percentage" fill="var(--color-primary)" radius={[4, 4, 0, 0]} />
                                    </BarChart>
                                </ResponsiveContainer>
                            ) : (
                                <div className="empty-state">
                                    <p className="empty-state-text">No attendance data available</p>
                                </div>
                            )}
                        </div>
                    </div>
                </div>

                {/* ROW 3: Full width Emotional Wellbeing Trend */}
                <div className="card" style={{ marginBottom: '24px', borderRadius: '12px', display: 'flex', flexDirection: 'column', minWidth: 0 }}>
                    <div className="card-header" style={{ padding: '24px 24px 0 24px' }}>
                        <h3 className="card-title" style={{ textAlign: 'left', margin: 0 }}>Emotional Wellbeing Trend</h3>
                    </div>
                    <div style={{ padding: '24px', height: '350px' }}>
                        {emotionalData.length > 0 ? (
                            <ResponsiveContainer width="100%" height="100%">
                                <LineChart data={emotionalData} margin={{ top: 10, right: 30, left: 0, bottom: 0 }}>
                                    <CartesianGrid strokeDasharray="3 3" vertical={false} />
                                    <XAxis dataKey="name" style={{ fontSize: '12px' }} />
                                    <YAxis style={{ fontSize: '12px' }} domain={[0, 10]} />
                                    <RechartsTooltip contentStyle={{ borderRadius: '8px' }} />
                                    <Line type="monotone" dataKey="stress" name="Stress" stroke="#EF4444" strokeWidth={2} />
                                    <Line type="monotone" dataKey="motivation" name="Motivation" stroke="#10B981" strokeWidth={2} />
                                    <Line type="monotone" dataKey="sleep" name="Sleep" stroke="#3B82F6" strokeWidth={2} />
                                    <Legend iconType="circle" wrapperStyle={{ paddingTop: '10px' }} />
                                </LineChart>
                            </ResponsiveContainer>
                        ) : (
                            <div className="empty-state">
                                <p className="empty-state-text">Complete the self-assessment to see emotional data</p>
                            </div>
                        )}
                    </div>
                </div>

                {/* Risk Explanation */}
                {risk?.explanation_text && (
                    <div className="card" style={{ marginBottom: '24px', borderRadius: '12px', padding: '24px' }}>
                        <div className="card-header" style={{ padding: '0 0 16px 0' }}>
                            <h3 className="card-title" style={{ margin: 0 }}>Risk Analysis</h3>
                            <span className={`badge badge-${riskLevel}`}>{risk.risk_type} risk</span>
                        </div>
                        <p style={{ color: 'var(--color-text-secondary)', fontSize: 'var(--text-sm)', lineHeight: 'var(--line-height-relaxed)', margin: 0 }}>
                            {risk.explanation_text}
                        </p>
                    </div>
                )}

                {/* Financial Input Card (if not submitted) */}
                {data?.financial_indicator_submitted === false && (
                    <div className="card" style={{ marginBottom: '24px', borderRadius: '12px', padding: '24px', background: 'var(--color-bg-primary)', border: '1px solid var(--color-border)' }}>
                        <h3 className="card-title" style={{ margin: '0 0 16px 0' }}>Financial Self-Assessment</h3>
                        <form onSubmit={handleFinancialSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
                            <div className="form-group" style={{ display: 'flex', alignItems: 'center', gap: '12px', margin: 0 }}>
                                <label className="form-label" style={{ margin: 0, minWidth: '300px' }}>Are you currently working part-time?</label>
                                <select className="form-input" style={{ width: 'auto' }} value={finForm.working_part_time ? 'Yes' : 'No'} onChange={e => setFinForm({ ...finForm, working_part_time: e.target.value === 'Yes' })}>
                                    <option value="No">No</option>
                                    <option value="Yes">Yes</option>
                                </select>
                            </div>

                            <div className="form-group" style={{ display: 'flex', alignItems: 'center', gap: '12px', margin: 0 }}>
                                <label className="form-label" style={{ margin: 0, minWidth: '300px' }}>How many hours per week do you work? ({finForm.work_hours})</label>
                                <input type="range" min="0" max="40" className="form-input" style={{ flex: 1 }} value={finForm.work_hours} onChange={e => setFinForm({ ...finForm, work_hours: e.target.value })} />
                            </div>

                            <div className="form-group" style={{ display: 'flex', alignItems: 'center', gap: '12px', margin: 0 }}>
                                <label className="form-label" style={{ margin: 0, minWidth: '300px' }}>How difficult is paying your tuition?</label>
                                <select className="form-input" style={{ flex: 1 }} value={finForm.tuition_difficulty} onChange={e => setFinForm({ ...finForm, tuition_difficulty: e.target.value })}>
                                    <option value="1">1 - No difficulty</option>
                                    <option value="2">2 - Slight difficulty</option>
                                    <option value="3">3 - Moderate difficulty</option>
                                    <option value="4">4 - Very difficult</option>
                                    <option value="5">5 - Extremely difficult</option>
                                </select>
                            </div>

                            <div className="form-group" style={{ display: 'flex', alignItems: 'center', gap: '12px', margin: 0 }}>
                                <label className="form-label" style={{ margin: 0, minWidth: '300px' }}>Are you dependent on scholarships or financial aid?</label>
                                <select className="form-input" style={{ width: 'auto' }} value={finForm.scholarship_dependent ? 'Yes' : 'No'} onChange={e => setFinForm({ ...finForm, scholarship_dependent: e.target.value === 'Yes' })}>
                                    <option value="No">No</option>
                                    <option value="Yes">Yes</option>
                                </select>
                            </div>

                            <div className="form-group" style={{ display: 'flex', alignItems: 'center', gap: '12px', margin: 0 }}>
                                <label className="form-label" style={{ margin: 0, minWidth: '300px' }}>How much does financial pressure affect your study time?</label>
                                <select className="form-input" style={{ flex: 1 }} value={finForm.financial_pressure_study_impact} onChange={e => setFinForm({ ...finForm, financial_pressure_study_impact: e.target.value })}>
                                    {[1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map(v => <option key={v} value={v}>{v}</option>)}
                                </select>
                            </div>

                            <div style={{ marginTop: '8px' }}>
                                <button type="submit" disabled={finSubmitting} className="btn btn-primary btn-sm">Submit Assessment</button>
                            </div>
                        </form>
                    </div>
                )}

                {/* Quick Actions */}
                <div className="grid grid-3" style={{ gap: '24px' }}>
                    <a href="/study-plan" className="card" style={{ textDecoration: 'none', cursor: 'pointer', borderRadius: '12px', padding: '24px' }}>
                        <h3 className="card-title" style={{ margin: '0 0 8px 0' }}>Generate Study Plan</h3>
                        <p className="card-subtitle" style={{ margin: 0 }}>Get a personalized weekly schedule based on your weak areas</p>
                    </a>
                    <a href="/booking" className="card" style={{ textDecoration: 'none', cursor: 'pointer', borderRadius: '12px', padding: '24px' }}>
                        <h3 className="card-title" style={{ margin: '0 0 8px 0' }}>Book Support Session</h3>
                        <p className="card-subtitle" style={{ margin: 0 }}>Connect with a mentor, counselor, or financial aid officer</p>
                    </a>
                    <a href="/self-assessment" className="card" style={{ textDecoration: 'none', cursor: 'pointer', borderRadius: '12px', padding: '24px' }}>
                        <h3 className="card-title" style={{ margin: '0 0 8px 0' }}>Self-Assessment</h3>
                        <p className="card-subtitle" style={{ margin: 0 }}>Complete your monthly emotional wellbeing survey</p>
                    </a>
                </div>
            </main>
        </div>
    );
}
