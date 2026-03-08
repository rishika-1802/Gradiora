/* eslint-disable react-hooks/set-state-in-effect */
'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';

export default function HomePage() {
  const router = useRouter();
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
    const token = localStorage.getItem('gradiora_token');
    const user = localStorage.getItem('gradiora_user');
    if (token && user) {
      const parsed = JSON.parse(user);
      const dashboardRoutes = {
        student: '/dashboard/student',
        faculty: '/dashboard/faculty',
        counselor: '/dashboard/counselor',
        admin: '/dashboard/admin',
      };
      router.push(dashboardRoutes[parsed.role] || '/dashboard/student');
    }
  }, [router]);

  if (!mounted) return null;

  return (
    <div className="page-wrapper">
      {/* Navbar */}
      <nav className="navbar">
        <div className="navbar-brand">
          <span className="navbar-logo">Gradiora</span>
          <span className="navbar-subtitle">Student Success & Early Support</span>
        </div>
        <div className="navbar-nav">
          <a href="/login" className="nav-link">Sign In</a>
          <a href="/register/student" className="btn btn-primary btn-sm">Get Started</a>
        </div>
      </nav>

      {/* Hero Section */}
      <main className="main-content">
        <div className="container">
          <section style={{
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            textAlign: 'center',
            padding: 'var(--space-16) 0',
            maxWidth: '720px',
            margin: '0 auto',
          }}>
            <h1 style={{
              fontSize: 'clamp(2rem, 5vw, 3rem)',
              fontWeight: 'var(--font-weight-bold)',
              lineHeight: 'var(--line-height-tight)',
              marginBottom: 'var(--space-6)',
              color: 'var(--color-text-primary)',
            }}>
              Identify Risk Early.
              <br />
              <span style={{ color: 'var(--color-accent-teal)' }}>Support Students Proactively.</span>
            </h1>
            <p style={{
              fontSize: 'var(--text-lg)',
              color: 'var(--color-text-secondary)',
              lineHeight: 'var(--line-height-relaxed)',
              marginBottom: 'var(--space-8)',
            }}>
              Gradiora combines academic data, behavioral signals, and AI-driven risk analysis
              to help institutions identify struggling students and deliver timely, personalized interventions.
            </p>
            <div className="flex gap-4">
              <a href="/register/student" className="btn btn-primary btn-lg">Student Sign Up</a>
              <a href="/register/faculty" className="btn btn-secondary btn-lg">Faculty Sign Up</a>
            </div>
          </section>

          {/* Feature Grid */}
          <section style={{ padding: 'var(--space-12) 0' }}>
            <div className="grid grid-3">
              <div className="card">
                <div className="card-header">
                  <h3 className="card-title">Risk Detection</h3>
                </div>
                <p style={{ color: 'var(--color-text-secondary)', fontSize: 'var(--text-sm)' }}>
                  Three independent AI models analyze academic, emotional, and financial risk factors
                  to produce an overall dropout probability with explainable outputs.
                </p>
              </div>
              <div className="card">
                <div className="card-header">
                  <h3 className="card-title">Early Warnings</h3>
                </div>
                <p style={{ color: 'var(--color-text-secondary)', fontSize: 'var(--text-sm)' }}>
                  Automated alerts trigger when attendance drops, GPA declines, or stress scores spike.
                  Faculty are notified immediately so no student is overlooked.
                </p>
              </div>
              <div className="card">
                <div className="card-header">
                  <h3 className="card-title">Intervention Workflows</h3>
                </div>
                <p style={{ color: 'var(--color-text-secondary)', fontSize: 'var(--text-sm)' }}>
                  Structured support pathways for academic, emotional, and financial challenges including
                  personalized study plans, counselor booking, and resource recommendations.
                </p>
              </div>
            </div>
          </section>

          {/* Transparency Note */}
          <section style={{
            padding: 'var(--space-8)',
            background: 'var(--color-bg-card)',
            border: '1px solid var(--color-border)',
            borderRadius: 'var(--radius-md)',
            marginBottom: 'var(--space-12)',
          }}>
            <h3 style={{
              fontSize: 'var(--text-lg)',
              fontWeight: 'var(--font-weight-semibold)',
              marginBottom: 'var(--space-4)',
            }}>
              Built on Transparency and Ethics
            </h3>
            <p style={{ color: 'var(--color-text-secondary)', fontSize: 'var(--text-sm)', lineHeight: 'var(--line-height-relaxed)' }}>
              Gradiora is designed as a Student Success & Early Support System, not a surveillance tool.
              We never use gender, caste, religion, ethnicity, or any protected attribute in our prediction models.
              All emotional and financial data collection requires explicit consent, and students can opt out at any time.
              Every prediction comes with a plain-language explanation of contributing factors.
            </p>
          </section>
        </div>
      </main>

      {/* Footer */}
      <footer style={{
        padding: 'var(--space-6)',
        borderTop: '1px solid var(--color-border)',
        textAlign: 'center',
      }}>
        <p style={{ fontSize: 'var(--text-xs)', color: 'var(--color-text-muted)' }}>
          &copy; 2026 Gradiora. Student Success & Early Support System.
        </p>
      </footer>
    </div>
  );
}
