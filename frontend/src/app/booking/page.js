'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import api from '@/lib/api';

export default function BookingPage() {
    const router = useRouter();
    const [loading, setLoading] = useState(false);
    const [submitted, setSubmitted] = useState(false);
    const [form, setForm] = useState({
        support_type: 'academic_mentor',
        preferred_datetime: '',
        notes: '',
    });

    useEffect(() => {
        const stored = localStorage.getItem('gradiora_user');
        if (!stored) router.push('/login');
    }, [router]);

    const handleSubmit = async (e) => {
        e.preventDefault();
        setLoading(true);
        try {
            await api.createBooking({
                ...form,
                preferred_datetime: form.preferred_datetime ? new Date(form.preferred_datetime).toISOString() : null,
            });
            setSubmitted(true);
        } catch (err) {
            console.error(err);
        } finally {
            setLoading(false);
        }
    };

    if (submitted) {
        return (
            <div className="auth-wrapper">
                <div className="auth-card" style={{ textAlign: 'center' }}>
                    <h2 style={{ fontSize: 'var(--text-xl)', fontWeight: 'var(--font-weight-bold)', color: 'var(--color-risk-low)', marginBottom: 'var(--space-4)' }}>
                        Booking Confirmed
                    </h2>
                    <p className="text-sm text-muted mb-6">
                        Your support session has been requested. The relevant authority will be notified.
                    </p>
                    <a href="/dashboard/student" className="btn btn-primary">Back to Dashboard</a>
                </div>
            </div>
        );
    }

    const supportTypes = [
        { value: 'academic_mentor', label: 'Academic Mentor', desc: 'Get help with coursework, study strategies, and academic planning' },
        { value: 'counselor', label: 'Counselor', desc: 'Speak with a counselor about personal or emotional challenges' },
        { value: 'financial_aid', label: 'Financial Aid Officer', desc: 'Discuss financial support, scholarships, and fee assistance' },
    ];

    return (
        <div className="page-wrapper">
            <nav className="navbar">
                <div className="navbar-brand"><span className="navbar-logo">Gradiora</span></div>
                <div className="navbar-nav"><a href="/dashboard/student" className="nav-link">Dashboard</a></div>
            </nav>

            <main className="main-content container" style={{ maxWidth: 600, margin: '0 auto', padding: 'var(--space-8) var(--space-6)' }}>
                <h1 style={{ fontSize: 'var(--text-2xl)', fontWeight: 'var(--font-weight-bold)', marginBottom: 'var(--space-2)' }}>
                    Book Support Session
                </h1>
                <p className="text-sm text-muted mb-6">
                    Choose the type of support you need and select a preferred time slot.
                </p>

                <form onSubmit={handleSubmit}>
                    {/* Support Type Selection */}
                    <div className="form-group">
                        <label className="form-label">Support Type</label>
                        <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-3)' }}>
                            {supportTypes.map(type => (
                                <label key={type.value} style={{
                                    display: 'flex', alignItems: 'flex-start', gap: 'var(--space-3)',
                                    padding: 'var(--space-4)', background: form.support_type === type.value ? 'var(--color-accent-teal-dim)' : 'var(--color-bg-secondary)',
                                    border: `1px solid ${form.support_type === type.value ? 'var(--color-accent-teal)' : 'var(--color-border)'}`,
                                    borderRadius: 'var(--radius-md)', cursor: 'pointer',
                                    transition: 'all var(--duration-fast) var(--ease-out)',
                                }}>
                                    <input type="radio" name="support_type" value={type.value}
                                        checked={form.support_type === type.value}
                                        onChange={(e) => setForm({ ...form, support_type: e.target.value })}
                                        style={{ marginTop: 2, accentColor: 'var(--color-accent-teal)' }} />
                                    <div>
                                        <span style={{ fontWeight: 'var(--font-weight-medium)', color: 'var(--color-text-primary)', fontSize: 'var(--text-sm)' }}>
                                            {type.label}
                                        </span>
                                        <p style={{ fontSize: 'var(--text-xs)', color: 'var(--color-text-muted)', marginTop: 2 }}>
                                            {type.desc}
                                        </p>
                                    </div>
                                </label>
                            ))}
                        </div>
                    </div>

                    <div className="form-group">
                        <label htmlFor="bk-datetime" className="form-label">Preferred Date & Time</label>
                        <input id="bk-datetime" type="datetime-local" className="form-input" value={form.preferred_datetime}
                            onChange={(e) => setForm({ ...form, preferred_datetime: e.target.value })} />
                    </div>

                    <div className="form-group">
                        <label htmlFor="bk-notes" className="form-label">Additional Notes (optional)</label>
                        <textarea id="bk-notes" className="form-textarea" rows={3} value={form.notes}
                            onChange={(e) => setForm({ ...form, notes: e.target.value })}
                            placeholder="Describe what you need help with..." />
                    </div>

                    <button type="submit" className={`btn btn-primary w-full btn-lg ${loading ? 'btn-loading' : ''}`} disabled={loading}>
                        <span className="btn-text">{loading ? 'Booking...' : 'Confirm Booking'}</span>
                    </button>
                </form>
            </main>
        </div>
    );
}
