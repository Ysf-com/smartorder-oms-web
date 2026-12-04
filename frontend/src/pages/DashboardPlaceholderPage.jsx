import { BrandLogo } from '../components/AuthLayout';
import { useAuth } from '../context/useAuth';
import '../styles/auth.css';

export default function DashboardPlaceholderPage() {
  const { user, logout } = useAuth();

  return (
    <div className="workspace-shell">
      <header className="workspace-topbar">
        <div className="workspace-brand">
          <div className="workspace-brand-badge">
            <BrandLogo size={20} />
          </div>
          <div className="auth-brand-wordmark">
            <span className="auth-brand-primary">smartorder</span>
            <span className="auth-brand-accent">.oms</span>
          </div>
        </div>

        <div className="workspace-user-area">
          <span className="workspace-role-pill">{user?.role}</span>
          <span style={{ fontSize: '13px', fontWeight: 600 }}>{user?.username}</span>
          <button type="button" className="workspace-logout-btn" onClick={logout}>
            Logout
          </button>
        </div>
      </header>

      <main className="workspace-content">
        <section className="workspace-card">
          <h1 style={{ margin: '0 0 8px', fontSize: '20px', color: '#1f2937' }}>
            Selamat datang, {user?.username}
          </h1>
          <p style={{ margin: '0 0 16px', fontSize: '13.5px', color: '#4b5563', lineHeight: 1.55 }}>
            Sesi autentikasi JWT aktif untuk akun <strong>{user?.email}</strong> dengan peran{' '}
            <strong>{user?.role}</strong>. Akun ADMIN dan OWNER memiliki hak akses operasional yang
            setara pada SmartOrder OMS.
          </p>
        </section>
      </main>
    </div>
  );
}
