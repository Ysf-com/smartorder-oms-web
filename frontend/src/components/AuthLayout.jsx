import '../styles/auth.css';

export function BrandLogo({ size = 24 }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="#ffffff"
      strokeWidth="1.75"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="M12 2.5L20 7v10l-8 4.5L4 17V7l8-4.5z" />
      <path d="M12 11.5L20 7" />
      <path d="M12 11.5v10" />
      <path d="M12 11.5L4 7" />
      <path d="M8 4.75L16 9.25" />
    </svg>
  );
}

export default function AuthLayout({ children, showBrand = false }) {
  return (
    <main className="auth-page">
      <section className="auth-card">
        {showBrand && (
          <div className="auth-brand">
            <div className="auth-brand-badge">
              <BrandLogo size={24} />
            </div>
            <div className="auth-brand-wordmark">
              <span className="auth-brand-primary">smartorder</span>
              <span className="auth-brand-accent">.oms</span>
            </div>
          </div>
        )}
        {children}
      </section>
    </main>
  );
}
