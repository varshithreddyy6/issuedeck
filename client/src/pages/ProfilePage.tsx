import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { PageHeader } from '../components/layout/PageHeader';
import { Avatar } from '../components/ui/Avatar';
import { LoadingBlock } from '../components/ui/Spinner';
import { useAuth } from '../context/AuthContext';
import { statsApi } from '../services/api';
import type { DashboardStats } from '../types';
import { formatDateTime } from '../utils/format';

/** Read-only profile with a small personal activity summary. */
export function ProfilePage() {
  const { user } = useAuth();
  const [stats, setStats] = useState<DashboardStats | null>(null);

  useEffect(() => {
    const controller = new AbortController();
    statsApi
      .dashboard(controller.signal)
      .then(setStats)
      .catch(() => {
        // Stats are optional on this page.
      });
    return () => controller.abort();
  }, []);

  if (!user) return <LoadingBlock label="Loading profile" />;

  return (
    <>
      <PageHeader title="Profile" subtitle="Your account information." />
      <main className="content">
        <section className="card" style={{ maxWidth: 640 }}>
          <div className="card__body">
            <div className="profile-header">
              <Avatar name={user.name} size="lg" />
              <div>
                <h2>{user.name}</h2>
                <p className="muted">{user.email}</p>
              </div>
            </div>

            <div style={{ marginTop: 'var(--space-6)' }}>
              <div className="profile-field">
                <span className="profile-field__label">Full name</span>
                <span className="profile-field__value">{user.name}</span>
              </div>
              <div className="profile-field">
                <span className="profile-field__label">Email address</span>
                <span className="profile-field__value">{user.email}</span>
              </div>
              {user.createdAt && (
                <div className="profile-field">
                  <span className="profile-field__label">Member since</span>
                  <span className="profile-field__value">{formatDateTime(user.createdAt)}</span>
                </div>
              )}
              {stats && (
                <div className="profile-field">
                  <span className="profile-field__label">Your open work</span>
                  <span className="profile-field__value">
                    {stats.myOpenIssues} open issue{stats.myOpenIssues === 1 ? '' : 's'} assigned to you
                    or created by you
                  </span>
                </div>
              )}
            </div>

            <div className="form-actions">
              <Link to="/issues" className="btn btn--secondary">
                View all issues
              </Link>
            </div>
          </div>
        </section>
      </main>
    </>
  );
}
