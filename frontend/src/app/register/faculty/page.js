'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import api from '@/lib/api';

export default function FacultyRegisterPage() {
    const router = useRouter();
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState('');
    const [form, setForm] = useState({
        email: '', full_name: '', phone: '', college_name: '', department: '', password: '', role: 'faculty',
    });

    const update = (field) => (e) => setForm({ ...form, [field]: e.target.value });

    const handleSubmit = async (e) => {
        e.preventDefault();
        setError('');
        setLoading(true);
        try {
            await api.registerFaculty(form);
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
                    <h1 className="auth-title">Faculty Registration</h1>
                    <p className="auth-description">Create your Gradiora faculty account</p>
                </div>

                {error && (
                    <div style={{ padding: 'var(--space-3) var(--space-4)', background: 'var(--color-risk-high-dim)', color: 'var(--color-risk-high)', borderRadius: 'var(--radius-sm)', fontSize: 'var(--text-sm)', marginBottom: 'var(--space-5)' }}>
                        {error}
                    </div>
                )}

                <form onSubmit={handleSubmit}>
                    <div className="form-group">
                        <label htmlFor="fac-email" className="form-label">Email Address</label>
                        <input id="fac-email" type="email" className="form-input" value={form.email} onChange={update('email')} required />
                    </div>
                    <div className="form-group">
                        <label htmlFor="fac-name" className="form-label">Full Name</label>
                        <input id="fac-name" type="text" className="form-input" value={form.full_name} onChange={update('full_name')} required />
                    </div>
                    <div className="form-group">
                        <label htmlFor="fac-phone" className="form-label">Phone Number</label>
                        <input id="fac-phone" type="tel" className="form-input" value={form.phone} onChange={update('phone')} />
                    </div>
                    <div className="form-group">
                        <label htmlFor="fac-college" className="form-label">College Name</label>
                        <input id="fac-college" type="text" className="form-input" value={form.college_name} onChange={update('college_name')} required />
                    </div>
                    <div className="form-group">
                        <label htmlFor="fac-dept" className="form-label">Department</label>
                        <input id="fac-dept" type="text" className="form-input" value={form.department} onChange={update('department')} required />
                    </div>
                    <div className="form-group">
                        <label htmlFor="fac-role" className="form-label">Role</label>
                        <select id="fac-role" className="form-select" value={form.role} onChange={update('role')}>
                            <option value="faculty">Faculty</option>
                            <option value="counselor">Counselor</option>
                            <option value="admin">Admin / Senior Faculty</option>
                        </select>
                    </div>
                    <div className="form-group">
                        <label htmlFor="fac-password" className="form-label">Password (min 8 characters)</label>
                        <input id="fac-password" type="password" className="form-input" value={form.password} onChange={update('password')} minLength={8} required />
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
