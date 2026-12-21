import type { ReactNode } from 'react';

/**
 * Split-screen layout for the login / register pages:
 * brand pitch on the left, form panel on the right.
 */
export function AuthLayout({ children }: { children: ReactNode }) {
  return (
    <div className="auth-layout">
      <aside className="auth-layout__aside">
        <div className="auth-layout__brand">
          <span className="sidebar__brand-mark" aria-hidden="true">
            <svg width="16" height="16" viewBox="0 0 16 16" fill="none">
              <rect x="1" y="2.5" width="14" height="2.6" rx="1.3" fill="#fff" />
              <rect x="1" y="6.7" width="14" height="2.6" rx="1.3" fill="#c7d2fe" />
              <rect x="1" y="10.9" width="8.5" height="2.6" rx="1.3" fill="#a5b4fc" />
            </svg>
          </span>
          IssueDeck
        </div>

        <div className="auth-layout__pitch">
          <h2>Ship better work, together.</h2>
          <p>
            IssueDeck helps small development teams create, prioritise and track
            bugs, features and tasks — without the heavyweight process.
          </p>
          <ul className="auth-layout__features">
            <li>
              <span className="auth-layout__check" aria-hidden="true">✓</span>
              Prioritised issue tracking with due dates
            </li>
            <li>
              <span className="auth-layout__check" aria-hidden="true">✓</span>
              Fast search, filters and team assignment
            </li>
            <li>
              <span className="auth-layout__check" aria-hidden="true">✓</span>
              Dashboard insights for the whole team
            </li>
          </ul>
        </div>

        <p className="auth-layout__footnote">
          Built with MongoDB, Express, React and Node.js.
        </p>
      </aside>

      <main className="auth-layout__panel">{children}</main>
    </div>
  );
}
