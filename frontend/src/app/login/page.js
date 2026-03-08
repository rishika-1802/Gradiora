'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import api from '@/lib/api';

export default function LoginPage() {
    const router = useRouter();
    const [email, setEmail] = useState('');
    const [password, setPassword] = useState('');
    const [error, setError] = useState('');
    const [loading, setLoading] = useState(false);

    const handleSubmit = async (e) => {
        e.preventDefault();
        setError('');
        setLoading(true);

        try {
            const data = await api.login(email, password);
            const dashboardRoutes = {
                student: '/dashboard/student',
                faculty: '/dashboard/faculty',
                counselor: '/dashboard/counselor',
                admin: '/dashboard/admin',
            };
            router.push(dashboardRoutes[data.role] || '/dashboard/student');
        } catch (err) {
            setError(err.message || 'Invalid credentials');
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="auth-wrapper">
            <div className="auth-card">
                <div className="auth-header">
                    <h1 className="auth-title">Gradiora</h1>
                    <p className="auth-description">Sign in to your account</p>
                </div>

                {error && (
                    <div style={{
                        padding: 'var(--space-3) var(--space-4)',
                        background: 'var(--color-risk-high-dim)',
                        color: 'var(--color-risk-high)',
                        borderRadius: 'var(--radius-sm)',
                        fontSize: 'var(--text-sm)',
                        marginBottom: 'var(--space-5)',
                    }}>
                        {error}
                    </div>
                )}

                <form onSubmit={handleSubmit}>
                    <div className="form-group">
                        <label htmlFor="login-email" className="form-label">Email Address</label>
                        <input
                            id="login-email"
                            type="email"
                            className="form-input"
                            placeholder="you@institution.edu"
                            value={email}
                            onChange={(e) => setEmail(e.target.value)}
                            required
                        />
                    </div>

                    <div className="form-group">
                        <label htmlFor="login-password" className="form-label">Password</label>
                        <input
                            id="login-password"
                            type="password"
                            className="form-input"
                            placeholder="Enter your password"
                            value={password}
                            onChange={(e) => setPassword(e.target.value)}
                            required
                        />
                    </div>

                    <button
                        type="submit"
                        className={`btn btn-primary w-full btn-lg ${loading ? 'btn-loading' : ''}`}
                        disabled={loading}
                    >
                        <span className="btn-text">{loading ? 'Signing in...' : 'Sign In'}</span>
                    </button>
                </form>

                <div style={{ marginTop: 'var(--space-6)', textAlign: 'center' }}>
                    <p className="text-sm text-muted">
                        New student? <a href="/register/student">Create an account</a>
                    </p>
                    <p className="text-sm text-muted" style={{ marginTop: 'var(--space-2)' }}>
                        Faculty member? <a href="/register/faculty">Faculty registration</a>
                    </p>
                </div>
            </div>
        </div>
    );
}
