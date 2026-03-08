'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import api from '@/lib/api';

export default function AdminDashboard() {
    const router = useRouter();
    const [analytics, setAnalytics] = useState(null);
    const [biasData, setBiasData] = useState(null);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        const stored = localStorage.getItem('gradiora_user');
        if (!stored) { router.push('/login'); return; }
        const parsed = JSON.parse(stored);
        if (parsed.role !== 'admin') { router.push('/login'); return; }

        Promise.all([api.getAnalytics(), api.getBiasAudit()])
            .then(([a, b]) => { setAnalytics(a); setBiasData(b); })
            .catch(() => { })
            .finally(() => setLoading(false));
    }, [router]);

    const handleLogout = () => { api.clearToken(); router.push('/login'); };

    if (loading) {
        return (
            <div className="page-wrapper">
                <nav className="navbar">
                    <div className="navbar-brand"><span className="navbar-logo">Gradiora</span></div>
                </nav>
                <main className="main-content container">
                    <div className="grid grid-4">
                        {[1, 2, 3, 4].map(i => <div key={i} className="card"><div className="skeleton skeleton-chart" /></div>)}
                    </div>
                </main>
            </div>
        );
    }

    return (
        <div className="page-wrapper">
            <nav className="navbar">
                <div className="navbar-brand">
                    <span className="navbar-logo">Gradiora</span>
                    <span className="navbar-subtitle">Admin Dashboard</span>
                </div>
                <div className="navbar-nav">
                    <a href="/admin/audit-logs" className="nav-link">Audit Logs</a>
                    <button onClick={handleLogout} className="btn btn-ghost btn-sm">Sign Out</button>
                </div>
            </nav>

            <main className="main-content container">
                <h1 style={{ fontSize: 'var(--text-2xl)', fontWeight: 'var(--font-weight-bold)', marginBottom: 'var(--space-8)' }}>
                    Institution Analytics
                </h1>

                {/* Overview Stats */}
                <div className="grid grid-4" style={{ marginBottom: 'var(--space-8)' }}>
                    <div className="card">
                        <div className="stat-card">
                            <span className="stat-label">Total Students</span>
                            <span className="stat-value">{analytics?.total_students || 0}</span>
                        </div>
                    </div>
                    <div className="card">
                        <div className="stat-card">
                            <span className="stat-label">High Risk Students</span>
                            <span className="stat-value" style={{ color: 'var(--color-risk-high)' }}>{analytics?.high_risk_count || 0}</span>
                        </div>
                    </div>
                    <div className="card">
                        <div className="stat-card">
                            <span className="stat-label">Intervention Success</span>
                            <span className="stat-value" style={{ color: 'var(--color-risk-low)' }}>{analytics?.intervention_success_rate || 0}%</span>
                        </div>
                    </div>
                    <div className="card">
                        <div className="stat-card">
                            <span className="stat-label">Medium Risk</span>
                            <span className="stat-value" style={{ color: 'var(--color-risk-medium)' }}>{analytics?.medium_risk_count || 0}</span>
                        </div>
                    </div>
                </div>

                {/* Risk Heatmap */}
                <div className="card" style={{ marginBottom: 'var(--space-8)' }}>
                    <div className="card-header">
                        <h3 className="card-title">Risk Distribution</h3>
                    </div>
                    {analytics && (
                        <div style={{ display: 'flex', gap: 'var(--space-2)', height: 32, borderRadius: 'var(--radius-sm)', overflow: 'hidden', marginTop: 'var(--space-4)' }}>
                            {analytics.high_risk_count > 0 && (
                                <div style={{ flex: analytics.high_risk_count, background: 'var(--color-risk-high)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 'var(--text-xs)', fontWeight: 'var(--font-weight-semibold)' }}>
                                    High: {analytics.high_risk_count}
                                </div>
                            )}
                            {analytics.medium_risk_count > 0 && (
                                <div style={{ flex: analytics.medium_risk_count, background: 'var(--color-risk-medium)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 'var(--text-xs)', fontWeight: 'var(--font-weight-semibold)', color: 'var(--color-bg-primary)' }}>
                                    Medium: {analytics.medium_risk_count}
                                </div>
                            )}
                            {analytics.low_risk_count > 0 && (
                                <div style={{ flex: analytics.low_risk_count, background: 'var(--color-risk-low)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 'var(--text-xs)', fontWeight: 'var(--font-weight-semibold)', color: 'var(--color-bg-primary)' }}>
                                    Low: {analytics.low_risk_count}
                                </div>
                            )}
                        </div>
                    )}
                </div>

                <div className="grid grid-2">
                    {/* Department Breakdown */}
                    <div className="card">
                        <div className="card-header">
                            <h3 className="card-title">Department Breakdown</h3>
                        </div>
                        {analytics?.department_breakdown?.length > 0 ? (
                            <div className="table-wrapper" style={{ marginTop: 'var(--space-4)' }}>
                                <table className="data-table">
                                    <thead><tr><th>Department</th><th>Students</th></tr></thead>
                                    <tbody>
                                        {analytics.department_breakdown.map((d, i) => (
                                            <tr key={i}><td>{d.department}</td><td>{d.count}</td></tr>
                                        ))}
                                    </tbody>
                                </table>
                            </div>
                        ) : (
                            <p className="text-sm text-muted mt-4">No department data available</p>
                        )}
                    </div>

                    {/* Bias Audit */}
                    <div className="card">
                        <div className="card-header">
                            <h3 className="card-title">Bias Monitoring</h3>
                            {biasData?.bias_detected && (
                                <span className="badge badge-high">Disparity Detected</span>
                            )}
                        </div>
                        {biasData?.departments?.length > 0 ? (
                            <div className="table-wrapper" style={{ marginTop: 'var(--space-4)' }}>
                                <table className="data-table">
                                    <thead><tr><th>Department</th><th>High Risk Rate</th></tr></thead>
                                    <tbody>
                                        {biasData.departments.map((d, i) => (
                                            <tr key={i}>
                                                <td>{d.department}</td>
                                                <td>
                                                    <span className={`badge ${d.high_risk_rate > 30 ? 'badge-high' : d.high_risk_rate > 15 ? 'badge-medium' : 'badge-low'}`}>
                                                        {d.high_risk_rate}%
                                                    </span>
                                                </td>
                                            </tr>
                                        ))}
                                    </tbody>
                                </table>
                            </div>
                        ) : (
                            <p className="text-sm text-muted mt-4">No bias audit data available</p>
                        )}
                        {biasData?.recommendation && (
                            <p style={{ fontSize: 'var(--text-xs)', color: 'var(--color-text-muted)', marginTop: 'var(--space-4)' }}>
                                {biasData.recommendation}
                            </p>
                        )}
                    </div>
                </div>
            </main>
        </div>
    );
}
