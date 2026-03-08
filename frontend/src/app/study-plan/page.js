'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import api from '@/lib/api';

export default function StudyPlanPage() {
    const router = useRouter();
    const [loading, setLoading] = useState(false);
    const [plan, setPlan] = useState(null);
    const [subjects, setSubjects] = useState('');
    const [hours, setHours] = useState(15);

    useEffect(() => {
        const stored = localStorage.getItem('gradiora_user');
        if (!stored) router.push('/login');
    }, [router]);

    const handleGenerate = async (e) => {
        e.preventDefault();
        const subjectList = subjects.split(',').map(s => s.trim()).filter(Boolean);
        if (subjectList.length === 0) return;

        setLoading(true);
        try {
            const data = await api.generateStudyPlan({
                weak_subjects: subjectList,
                available_hours_per_week: parseFloat(hours),
            });
            setPlan(data);
        } catch (err) {
            console.error(err);
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="page-wrapper">
            <nav className="navbar">
                <div className="navbar-brand"><span className="navbar-logo">Gradiora</span></div>
                <div className="navbar-nav">
                    <a href="/dashboard/student" className="nav-link">Dashboard</a>
                </div>
            </nav>

            <main className="main-content container" style={{ maxWidth: 800, margin: '0 auto', padding: 'var(--space-8) var(--space-6)' }}>
                <h1 style={{ fontSize: 'var(--text-2xl)', fontWeight: 'var(--font-weight-bold)', marginBottom: 'var(--space-2)' }}>
                    Study Plan Generator
                </h1>
                <p className="text-sm text-muted mb-6">
                    Enter your weak subjects and available study hours to generate a personalized weekly schedule.
                </p>

                <form onSubmit={handleGenerate} style={{ marginBottom: 'var(--space-8)' }}>
                    <div className="form-group">
                        <label htmlFor="sp-subjects" className="form-label">Weak Subjects (comma-separated)</label>
                        <input id="sp-subjects" type="text" className="form-input" value={subjects}
                            onChange={(e) => setSubjects(e.target.value)}
                            placeholder="Mathematics, Physics, Data Structures" required />
                    </div>
                    <div className="form-group">
                        <label htmlFor="sp-hours" className="form-label">Available Study Hours per Week</label>
                        <input id="sp-hours" type="number" className="form-input" value={hours}
                            onChange={(e) => setHours(e.target.value)}
                            min="1" max="80" required />
                    </div>
                    <button type="submit" className={`btn btn-primary btn-lg ${loading ? 'btn-loading' : ''}`} disabled={loading}>
                        <span className="btn-text">{loading ? 'Generating...' : 'Generate Plan'}</span>
                    </button>
                </form>

                {plan && (
                    <div>
                        <div className="flex items-center justify-between mb-6">
                            <h2 style={{ fontSize: 'var(--text-xl)', fontWeight: 'var(--font-weight-semibold)' }}>
                                Your Weekly Schedule
                            </h2>
                            <span className="text-sm text-muted">{plan.total_hours}h total</span>
                        </div>

                        <div className="grid" style={{ gap: 'var(--space-4)' }}>
                            {plan.weekly_schedule.map((day, i) => (
                                <div key={i} className="card" style={{ padding: 'var(--space-4) var(--space-6)' }}>
                                    <div className="flex items-center justify-between mb-4">
                                        <h3 style={{ fontSize: 'var(--text-base)', fontWeight: 'var(--font-weight-semibold)' }}>
                                            {day.day}
                                        </h3>
                                        <span className="badge badge-low">{day.total_hours}h</span>
                                    </div>
                                    {day.blocks.length > 0 ? (
                                        <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-3)' }}>
                                            {day.blocks.map((block, j) => (
                                                <div key={j} style={{
                                                    display: 'flex', justifyContent: 'space-between', alignItems: 'center',
                                                    padding: 'var(--space-3)', background: 'var(--color-bg-secondary)',
                                                    borderRadius: 'var(--radius-sm)', borderLeft: '3px solid var(--color-accent-teal)',
                                                }}>
                                                    <div>
                                                        <span style={{ fontSize: 'var(--text-sm)', fontWeight: 'var(--font-weight-medium)', color: 'var(--color-text-primary)' }}>
                                                            {block.subject}
                                                        </span>
                                                        <p style={{ fontSize: 'var(--text-xs)', color: 'var(--color-text-muted)', marginTop: 2 }}>
                                                            {block.activity}
                                                        </p>
                                                    </div>
                                                    <span style={{ fontSize: 'var(--text-sm)', color: 'var(--color-accent-teal)', fontWeight: 'var(--font-weight-semibold)' }}>
                                                        {block.hours}h
                                                    </span>
                                                </div>
                                            ))}
                                        </div>
                                    ) : (
                                        <p className="text-sm text-muted">Rest day</p>
                                    )}
                                </div>
                            ))}
                        </div>
                    </div>
                )}
            </main>
        </div>
    );
}
