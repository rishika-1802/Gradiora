'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import api from '@/lib/api';

export default function StudentRegisterPage() {
    const router = useRouter();
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState('');
    const [form, setForm] = useState({
        email: '', register_number: '', full_name: '', phone: '',
        college_name: '', department: '', year_of_study: 1, semester: 1, password: '',
    });

    const update = (field) => (e) => setForm({ ...form, [field]: e.target.value });

    const handleSubmit = async (e) => {
        e.preventDefault();
        setError('');
        setLoading(true);
        try {
            await api.registerStudent({
                ...form,
                year_of_study: parseInt(form.year_of_study),
                semester: parseInt(form.semester),
            });
            router.push('/login');
        } catch (err) {
            setError(err.message);
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="auth-wrapper">
            <div className="auth-card" style={{ maxWidth: '520px' }}>
                <div className="auth-header">
                    <h1 className="auth-title">Student Registration</h1>
                    <p className="auth-description">Create your Gradiora student account</p>
                </div>

                {error && (
                    <div style={{ padding: 'var(--space-3) var(--space-4)', background: 'var(--color-risk-high-dim)', color: 'var(--color-risk-high)', borderRadius: 'var(--radius-sm)', fontSize: 'var(--text-sm)', marginBottom: 'var(--space-5)' }}>
                        {error}
                    </div>
                )}

                <form onSubmit={handleSubmit}>
                    <div className="form-group">
                        <label htmlFor="reg-email" className="form-label">Email Address</label>
                        <input id="reg-email" type="email" className="form-input" value={form.email} onChange={update('email')} required />
                    </div>
                    <div className="form-group">
                        <label htmlFor="reg-regnum" className="form-label">Register Number</label>
                        <input id="reg-regnum" type="text" className="form-input" value={form.register_number} onChange={update('register_number')} required />
                    </div>
                    <div className="form-group">
                        <label htmlFor="reg-name" className="form-label">Full Name</label>
                        <input id="reg-name" type="text" className="form-input" value={form.full_name} onChange={update('full_name')} required />
                    </div>
                    <div className="form-group">
                        <label htmlFor="reg-phone" className="form-label">Phone Number</label>
                        <input id="reg-phone" type="tel" className="form-input" value={form.phone} onChange={update('phone')} />
                    </div>
                    <div className="form-group">
                        <label htmlFor="reg-college" className="form-label">College Name</label>
                        <input id="reg-college" type="text" className="form-input" value={form.college_name} onChange={update('college_name')} required />
                    </div>
                    <div className="form-group">
                        <label htmlFor="reg-dept" className="form-label">Department</label>
                        <input id="reg-dept" type="text" className="form-input" value={form.department} onChange={update('department')} required />
                    </div>
                    <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 'var(--space-4)' }}>
                        <div className="form-group">
                            <label htmlFor="reg-year" className="form-label">Year of Study</label>
                            <select id="reg-year" className="form-select" value={form.year_of_study} onChange={update('year_of_study')}>
                                {[1, 2, 3, 4, 5, 6].map(y => <option key={y} value={y}>Year {y}</option>)}
                            </select>
                        </div>
                        <div className="form-group">
                            <label htmlFor="reg-sem" className="form-label">Semester</label>
                            <select id="reg-sem" className="form-select" value={form.semester} onChange={update('semester')}>
                                {[1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12].map(s => <option key={s} value={s}>Semester {s}</option>)}
                            </select>
                        </div>
                    </div>
                    <div className="form-group">
                        <label htmlFor="reg-password" className="form-label">Password (min 8 characters)</label>
                        <input id="reg-password" type="password" className="form-input" value={form.password} onChange={update('password')} minLength={8} required />
                    </div>

                    <button type="submit" className={`btn btn-primary w-full btn-lg ${loading ? 'btn-loading' : ''}`} disabled={loading}>
                        <span className="btn-text">{loading ? 'Creating Account...' : 'Create Account'}</span>
                    </button>
                </form>

                <p className="text-sm text-muted text-center mt-6">
                    Already have an account? <a href="/login">Sign in</a>
                </p>
            </div>
        </div>
    );
}
