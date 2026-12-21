import { useEffect, useState } from 'react';
import { NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { Avatar } from '../ui/Avatar';
import { Button } from '../ui/Button';

/**
 * Authenticated application shell: fixed sidebar + content area.
 * On small screens the sidebar collapses into a slide-in drawer.
 */
export function AppShell() {
  const { user, logout } = useAuth();
  const { pushToast } = useToast();
  const navigate = useNavigate();
  const location = useLocation();
  const [drawerOpen, setDrawerOpen] = useState(false);

  // Close the mobile drawer whenever navigation happens.
  useEffect(() => {
    setDrawerOpen(false);
  }, [location.pathname]);

  const handleLogout = () => {
    logout();
    pushToast('info', 'You have been signed out.');
    navigate('/login', { replace: true });
  };

  return (
    <div className="app-shell">
      {/* Mobile top bar */}
      <header className="mobile-bar">
        <Button
          variant="ghost"
          size="sm"
          aria-label="Open navigation menu"
          onClick={() => setDrawerOpen(true)}
          style={{ color: '#fff' }}
        >
          <MenuIcon />
        </Button>
        <span className="mobile-bar__title">IssueDeck</span>
        {user && <Avatar name={user.name} size="sm" />}
      </header>

      {/* Sidebar / drawer */}
      <aside className={`sidebar ${drawerOpen ? 'sidebar--open' : ''}`}>
        <NavLink to="/dashboard" className="sidebar__brand">
          <span className="sidebar__brand-mark" aria-hidden="true">
            <svg width="16" height="16" viewBox="0 0 16 16" fill="none">
              <rect x="1" y="2.5" width="14" height="2.6" rx="1.3" fill="#fff" />
              <rect x="1" y="6.7" width="14" height="2.6" rx="1.3" fill="#c7d2fe" />
              <rect x="1" y="10.9" width="8.5" height="2.6" rx="1.3" fill="#a5b4fc" />
            </svg>
          </span>
          IssueDeck
        </NavLink>

        <div className="sidebar__section-label">Workspace</div>
        <nav className="sidebar__nav" aria-label="Main navigation">
          <NavLink
            to="/dashboard"
            className={({ isActive }) => `sidebar__link ${isActive ? 'active' : ''}`}
          >
            <SidebarIcon kind="dashboard" />
            Dashboard
          </NavLink>
          <NavLink
            to="/issues"
            className={({ isActive }) => `sidebar__link ${isActive ? 'active' : ''}`}
          >
            <SidebarIcon kind="issues" />
            Issues
          </NavLink>
          <NavLink
            to="/issues/new"
            className={({ isActive }) => `sidebar__link ${isActive ? 'active' : ''}`}
          >
            <SidebarIcon kind="new" />
            New Issue
          </NavLink>
          <NavLink
            to="/profile"
            className={({ isActive }) => `sidebar__link ${isActive ? 'active' : ''}`}
          >
            <SidebarIcon kind="profile" />
            Profile
          </NavLink>
        </nav>

        <div className="sidebar__spacer" />

        {user && (
          <div className="sidebar__user">
            <Avatar name={user.name} size="sm" />
            <div className="sidebar__user-info">
              <div className="sidebar__user-name">{user.name}</div>
              <div className="sidebar__user-email">{user.email}</div>
            </div>
            <button
              type="button"
              className="sidebar__logout"
              onClick={handleLogout}
              aria-label="Sign out"
              title="Sign out"
            >
              <LogoutIcon />
            </button>
          </div>
        )}
      </aside>

      {drawerOpen && (
        <div
          className="sidebar__backdrop sidebar__backdrop--visible"
          role="presentation"
          onClick={() => setDrawerOpen(false)}
        />
      )}

      {/* Main content */}
      <div className="main-column">
        <Outlet />
      </div>
    </div>
  );
}

function MenuIcon() {
  return (
    <svg width="18" height="18" viewBox="0 0 18 18" fill="none" stroke="currentColor" strokeWidth="1.8">
      <path d="M2.5 4.5h13M2.5 9h13M2.5 13.5h13" strokeLinecap="round" />
    </svg>
  );
}

function LogoutIcon() {
  return (
    <svg width="17" height="17" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.7">
      <path d="M12.5 14v1.5a1.5 1.5 0 0 1-1.5 1.5H5a1.5 1.5 0 0 1-1.5-1.5v-11A1.5 1.5 0 0 1 5 3h6a1.5 1.5 0 0 1 1.5 1.5V6" strokeLinecap="round" />
      <path d="M8.5 10h8m0 0-2.75-2.75M16.5 10l-2.75 2.75" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

function SidebarIcon({ kind }: { kind: 'dashboard' | 'issues' | 'new' | 'profile' }) {
  const common = {
    width: 18,
    height: 18,
    viewBox: '0 0 20 20',
    fill: 'none',
    stroke: 'currentColor',
    strokeWidth: 1.7,
    className: 'sidebar__link-icon',
  } as const;

  switch (kind) {
    case 'dashboard':
      return (
        <svg {...common}>
          <rect x="3" y="3" width="6" height="8" rx="1.5" />
          <rect x="11" y="3" width="6" height="5" rx="1.5" />
          <rect x="3" y="13" width="6" height="4" rx="1.5" />
          <rect x="11" y="10" width="6" height="7" rx="1.5" />
        </svg>
      );
    case 'issues':
      return (
        <svg {...common}>
          <circle cx="10" cy="10" r="7" />
          <path d="M10 6.5v4M10 13.25v.25" strokeLinecap="round" />
        </svg>
      );
    case 'new':
      return (
        <svg {...common}>
          <circle cx="10" cy="10" r="7" />
          <path d="M10 7v6M7 10h6" strokeLinecap="round" />
        </svg>
      );
    case 'profile':
      return (
        <svg {...common}>
          <circle cx="10" cy="7" r="3" />
          <path d="M4.5 16.5c.8-2.6 2.9-4 5.5-4s4.7 1.4 5.5 4" strokeLinecap="round" />
        </svg>
      );
  }
}
