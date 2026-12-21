import { useNavigate } from 'react-router-dom';
import { PageHeader } from '../components/layout/PageHeader';
import { Button } from '../components/ui/Button';

export function NotFoundPage() {
  const navigate = useNavigate();

  return (
    <>
      <PageHeader title="Page not found" />
      <main className="content">
        <div className="not-found">
          <div className="not-found__code">404</div>
          <h2>This page doesn't exist</h2>
          <p className="muted" style={{ maxWidth: '42ch' }}>
            The page you're looking for may have been moved, deleted, or the link
            might be incorrect.
          </p>
          <div className="row gap-3">
            <Button variant="primary" onClick={() => navigate('/dashboard')}>
              Go to dashboard
            </Button>
            <Button variant="secondary" onClick={() => navigate('/issues')}>
              Browse issues
            </Button>
          </div>
        </div>
      </main>
    </>
  );
}
