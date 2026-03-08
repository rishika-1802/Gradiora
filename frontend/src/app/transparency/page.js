import Link from 'next/link';

export default function TransparencyPage() {
    return (
        <div className="page-wrapper">
            <nav className="navbar">
                <div className="navbar-brand"><span className="navbar-logo">Gradiora</span></div>
                <div className="navbar-nav">
                    <Link href="/" className="btn btn-ghost btn-sm">← Back Home</Link>
                </div>
            </nav>

            <main className="main-content container" style={{ maxWidth: 800, margin: '0 auto', padding: 'var(--space-8) var(--space-6)' }}>
                <h1 style={{ fontSize: 'var(--text-2xl)', fontWeight: 'var(--font-weight-bold)', marginBottom: 'var(--space-2)' }}>
                    How Gradiora Works
                </h1>
                <p className="text-sm text-muted mb-6">
                    Transparency in how we assess risk and support students.
                </p>

                <div className="card mb-6">
                    <h2 className="card-title" style={{ marginBottom: 'var(--space-4)' }}>Risk Scoring Methodology</h2>
                    <p style={{ color: 'var(--color-text-secondary)', fontSize: 'var(--text-sm)', lineHeight: 'var(--line-height-relaxed)' }}>
                        Gradiora uses three independent machine learning models to assess student risk:
                    </p>
                    <ul style={{ color: 'var(--color-text-secondary)', fontSize: 'var(--text-sm)', lineHeight: 'var(--line-height-relaxed)', paddingLeft: 'var(--space-6)', marginTop: 'var(--space-3)' }}>
                        <li style={{ marginBottom: 'var(--space-2)' }}><strong style={{ color: 'var(--color-text-primary)' }}>Academic Risk (45% weight):</strong> Based on attendance, GPA trends, failed subjects, assignment rates, and participation.</li>
                        <li style={{ marginBottom: 'var(--space-2)' }}><strong style={{ color: 'var(--color-text-primary)' }}>Emotional Risk (30% weight):</strong> Based on voluntary self-reported stress, motivation, sleep quality, and academic confidence.</li>
                        <li style={{ marginBottom: 'var(--space-2)' }}><strong style={{ color: 'var(--color-text-primary)' }}>Financial Risk (25% weight):</strong> Based on self-reported financial difficulty and its correlation with academic indicators.</li>
                    </ul>
                </div>

                <div className="card mb-6">
                    <h2 className="card-title" style={{ marginBottom: 'var(--space-4)' }}>What We Do Not Use</h2>
                    <p style={{ color: 'var(--color-text-secondary)', fontSize: 'var(--text-sm)', lineHeight: 'var(--line-height-relaxed)' }}>
                        Gradiora explicitly prohibits the use of the following attributes in any prediction model:
                    </p>
                    <ul style={{ color: 'var(--color-risk-high)', fontSize: 'var(--text-sm)', paddingLeft: 'var(--space-6)', marginTop: 'var(--space-3)' }}>
                        <li>Gender</li><li>Caste</li><li>Religion</li><li>Ethnicity</li><li>Any other protected attribute</li>
                    </ul>
                </div>

                <div className="card mb-6">
                    <h2 className="card-title" style={{ marginBottom: 'var(--space-4)' }}>Data Privacy</h2>
                    <ul style={{ color: 'var(--color-text-secondary)', fontSize: 'var(--text-sm)', lineHeight: 'var(--line-height-relaxed)', paddingLeft: 'var(--space-6)' }}>
                        <li style={{ marginBottom: 'var(--space-2)' }}>Emotional and financial data collection requires explicit consent.</li>
                        <li style={{ marginBottom: 'var(--space-2)' }}>Students can opt out of voluntary surveys at any time.</li>
                        <li style={{ marginBottom: 'var(--space-2)' }}>Only necessary data is stored. All sensitive fields are encrypted at rest.</li>
                        <li style={{ marginBottom: 'var(--space-2)' }}>Access to risk data is logged in audit trails for compliance.</li>
                    </ul>
                </div>

                <div className="card">
                    <h2 className="card-title" style={{ marginBottom: 'var(--space-4)' }}>Bias Monitoring</h2>
                    <p style={{ color: 'var(--color-text-secondary)', fontSize: 'var(--text-sm)', lineHeight: 'var(--line-height-relaxed)' }}>
                        Gradiora continuously monitors prediction rates across departments to detect any systematic bias.
                        If disproportionate prediction rates are found, the system flags them for review.
                        Administrators can access the Bias Audit dashboard to review false positive rate distributions.
                    </p>
                </div>
            </main>
        </div>
    );
}
