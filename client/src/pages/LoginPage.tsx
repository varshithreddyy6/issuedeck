import { useState, type FormEvent } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { AuthLayout } from '../components/layout/AuthLayout';
import { Button } from '../components/ui/Button';
import { TextInput } from '../components/ui/FormFields';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { ApiError } from '../types';
import { validateLogin, type FieldErrors } from '../utils/validation';

interface LocationState {
  from?: string;
}

export function LoginPage() {
  const { login } = useAuth();
  const { pushToast } = useToast();
  const navigate = useNavigate();
  const location = useLocation() as { state: LocationState | null };

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [errors, setErrors] = useState<FieldErrors>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault();
    setFormError(null);

    const validation = validateLogin({ email, password });
    setErrors(validation);
    if (Object.keys(validation).length > 0) return;

    setSubmitting(true);
    try {
      await login(email.trim(), password);
      pushToast('success', 'Welcome back!');
      navigate(location.state?.from ?? '/dashboard', { replace: true });
    } catch (error) {
      if (error instanceof ApiError) {
        setFormError(error.message);
        if (error.details && Array.isArray(error.details)) {
          const fieldErrors: FieldErrors = {};
          for (const detail of error.details) {
            if (typeof detail === 'object' && detail.field.startsWith('body.')) {
              fieldErrors[detail.field.replace('body.', '')] = detail.message;
            }
          }
          setErrors(fieldErrors);
        }
      } else {
        setFormError('Something went wrong. Please try again.');
      }
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <AuthLayout>
      <div className="auth-card">
        <h1 className="auth-card__title">Sign in to IssueDeck</h1>
        <p className="auth-card__subtitle">Track your team's work in one place.</p>

        {formError && (
          <div className="banner banner--error" role="alert" style={{ marginBottom: 'var(--space-4)' }}>
            {formError}
          </div>
        )}

        <form onSubmit={handleSubmit} noValidate>
          <TextInput
            label="Email"
            name="email"
            type="email"
            autoComplete="email"
            placeholder="you@example.com"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            error={errors.email}
            required
          />
          <div style={{ height: 'var(--space-4)' }} />
          <TextInput
            label="Password"
            name="password"
            type="password"
            autoComplete="current-password"
            placeholder="Your password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            error={errors.password}
            required
          />
          <div style={{ height: 'var(--space-6)' }} />
          <Button type="submit" block loading={submitting} size="lg">
            Sign in
          </Button>
        </form>

        <p className="auth-card__footer">
          New to IssueDeck? <Link to="/register">Create an account</Link>
        </p>
      </div>
    </AuthLayout>
  );
}
