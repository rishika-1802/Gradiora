'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import api from '@/lib/api';

export default function SelfAssessmentPage() {
    const router = useRouter();
    const [loading, setLoading] = useState(false);
    const [submitted, setSubmitted] = useState(false);
    const [error, setError] = useState('');
    const [form, setForm] = useState({
        stress_level: 5, motivation_level: 5, academic_confidence: 5, sleep_quality: 5,
        month: new Date().getMonth() + 1, year: new Date().getFullYear(),
    });

    const [checkingConsent, setCheckingConsent] = useState(true);
    const [consentStatus, setConsentStatus] = useState('prompt'); // 'prompt', 'granted', 'declined'

    useEffect(() => {
        const stored = localStorage.getItem('gradiora_user');
        if (!stored) {
            router.push('/login');
            return;
        }
        api.getProfile().then(profile => {
            if (profile.consent_emotional) {
                setConsentStatus('granted');
            }
        }).catch(console.error).finally(() => {
            setCheckingConsent(false);
        });

        api.getStudentDashboard().then(dashboardData => {
            const currentMonth = new Date().getMonth() + 1;
            const currentYear = new Date().getFullYear();
            const hasSubmittedThisMonth = dashboardData?.emotional_trend?.some(
                t => t.month === currentMonth && t.year === currentYear
            );
            if (hasSubmittedThisMonth) {
                setSubmitted(true);
            }
        }).catch(console.error);
    }, [router]);

    const handleConsent = async (granted) => {
        setLoading(true);
        try {
            await api.updateConsent({ consent_emotional: granted });
            setConsentStatus(granted ? 'granted' : 'declined');
        } catch (err) {
            setError('Failed to update privacy preferences.');
        } finally {
            setLoading(false);
        }
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        setLoading(true);
        setError('');
        try {
            await api.submitEmotionalSurvey({
                ...form,
                stress_level: parseInt(form.stress_level),
                motivation_level: parseInt(form.motivation_level),
                academic_confidence: parseInt(form.academic_confidence),
                sleep_quality: parseInt(form.sleep_quality),
            });
            setSubmitted(true);
        } catch (err) {
            setError(err.message || 'Submission failed. Please try again.');
        } finally {
            setLoading(false);
        }
    };

    const SliderInput = ({ label, value, onChange, id, description }) => (
        <div className="form-group">
            <label htmlFor={id} className="form-label">{label}</label>
            <p style={{ fontSize: 'var(--text-xs)', color: 'var(--color-text-muted)', marginBottom: 'var(--space-2)' }}>{description}</p>
            <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--space-4)' }}>
                <span style={{ fontSize: 'var(--text-xs)', color: 'var(--color-text-muted)' }}>1</span>
                <input
                    id={id} type="range" min="1" max="10" value={value} onChange={onChange}
                    style={{ flex: 1, accentColor: 'var(--color-accent-teal)' }}
                />
                <span style={{ fontSize: 'var(--text-xs)', color: 'var(--color-text-muted)' }}>10</span>
                <span style={{
                    minWidth: 36, textAlign: 'center', padding: 'var(--space-1) var(--space-2)',
                    background: 'var(--color-bg-elevated)', borderRadius: 'var(--radius-sm)',
                    fontSize: 'var(--text-sm)', fontWeight: 'var(--font-weight-semibold)',
                }}>{value}</span>
            </div>
        </div>
    );

    if (submitted) {
        return (
            <div className="auth-wrapper">
                <div className="auth-card" style={{ textAlign: 'center' }}>
                    <h2 style={{ fontSize: 'var(--text-xl)', fontWeight: 'var(--font-weight-bold)', color: 'var(--color-risk-low)', marginBottom: 'var(--space-4)' }}>
                        ✓ Assessment Submitted
                    </h2>
                    <p className="text-sm text-muted" style={{ marginBottom: 'var(--space-6)' }}>
                        You have already completed the self-assessment for this month.
                        Your risk profile has been updated. You can view the updated insights on your dashboard.
                    </p>
                    <a href="/dashboard/student" className="btn btn-primary">Back to Dashboard</a>
                </div>
            </div>
        );
    }

    return (
        <div className="page-wrapper">
            <nav className="navbar">
                <div className="navbar-brand"><span className="navbar-logo">Gradiora</span></div>
                <div className="navbar-nav">
                    <a href="/dashboard/student" className="nav-link">Dashboard</a>
                </div>
            </nav>

            <main className="main-content container" style={{ maxWidth: 600, margin: '0 auto', padding: 'var(--space-8) var(--space-6)' }}>
                <h1 style={{ fontSize: 'var(--text-2xl)', fontWeight: 'var(--font-weight-bold)', marginBottom: 'var(--space-2)' }}>
                    Monthly Self-Assessment
                </h1>
                <p className="text-sm text-muted mb-6">
                    This voluntary survey helps us understand your wellbeing and provide better support.
                    Your responses are private and used only to generate personalised insights for you.
                </p>

                {error && (
                    <div style={{ padding: 'var(--space-3) var(--space-4)', background: 'var(--color-risk-high-dim)', color: 'var(--color-risk-high)', borderRadius: 'var(--radius-sm)', fontSize: 'var(--text-sm)', marginBottom: 'var(--space-5)' }}>
                        {error}
                    </div>
                )}

                {checkingConsent ? (
                    <div style={{ padding: 'var(--space-8)', textAlign: 'center' }}>
                        <div className="skeleton skeleton-text" style={{ width: 200, margin: '0 auto', height: 24 }}></div>
                    </div>
                ) : consentStatus === 'prompt' ? (
                    <div className="card" style={{ padding: 'var(--space-6)', textAlign: 'center' }}>
                        <h2 style={{ fontSize: 'var(--text-xl)', marginBottom: 'var(--space-4)' }}>Privacy & Data Usage</h2>
                        <p className="text-sm text-muted mb-6" style={{ textAlign: 'left' }}>
                            Gradiora uses emotional and behavioral data to better understand student wellbeing and identify early signs of academic risk.
                            If you consent, your responses to this voluntary survey will be used by our AI risk pipeline to provide personalized interventions.
                            <br /><br />
                            You can decline without affecting your access to the platform, and the system will simply use your academic data instead.
                        </p>
                        <div className="flex gap-4" style={{ justifyContent: 'center' }}>
                            <button onClick={() => handleConsent(false)} className="btn btn-ghost" disabled={loading}>
                                Decline Optional Data
                            </button>
                            <button onClick={() => handleConsent(true)} className={`btn btn-primary ${loading ? 'btn-loading' : ''}`} disabled={loading}>
                                Accept Consent
                            </button>
                        </div>
                    </div>
                ) : consentStatus === 'declined' ? (
                    <div className="card" style={{ padding: 'var(--space-6)', textAlign: 'center' }}>
                        <h2 style={{ fontSize: 'var(--text-xl)', marginBottom: 'var(--space-4)', color: 'var(--color-text-primary)' }}>Survey Skipped</h2>
                        <p className="text-sm text-muted mb-6">
                            You have declined optional data collection. Your system evaluations will continue using your academic and attendance data only.
                        </p>
                        <a href="/dashboard/student" className="btn btn-primary">Return to Dashboard</a>
                    </div>
                ) : (
                    <form onSubmit={handleSubmit}>
                        <SliderInput label="Stress Level" id="stress" value={form.stress_level}
                            onChange={(e) => setForm({ ...form, stress_level: e.target.value })}
                            description="1 = No stress at all, 10 = Extremely stressed" />

                        <SliderInput label="Motivation Level" id="motivation" value={form.motivation_level}
                            onChange={(e) => setForm({ ...form, motivation_level: e.target.value })}
                            description="1 = Very unmotivated, 10 = Highly motivated" />

                        <SliderInput label="Academic Confidence" id="confidence" value={form.academic_confidence}
                            onChange={(e) => setForm({ ...form, academic_confidence: e.target.value })}
                            description="1 = Not confident at all, 10 = Very confident" />

                        <SliderInput label="Sleep Quality" id="sleep" value={form.sleep_quality}
                            onChange={(e) => setForm({ ...form, sleep_quality: e.target.value })}
                            description="1 = Very poor sleep, 10 = Excellent sleep" />

                        <div style={{
                            padding: 'var(--space-3) var(--space-4)',
                            background: 'var(--color-bg-elevated)',
                            borderRadius: 'var(--radius-sm)',
                            fontSize: 'var(--text-xs)',
                            color: 'var(--color-text-muted)',
                            marginBottom: 'var(--space-5)',
                            marginTop: 'var(--space-2)',
                        }}>
                            🔒 By submitting, you consent to Gradiora using these responses to compute your emotional wellbeing score. You can stop participating at any time.
                        </div>

                        <button type="submit" className={`btn btn-primary w-full btn-lg mt-6 ${loading ? 'btn-loading' : ''}`} disabled={loading}>
                            <span className="btn-text">{loading ? 'Submitting...' : 'Submit Assessment'}</span>
                        </button>
                    </form>
                )}
            </main>
        </div>
    );
}
