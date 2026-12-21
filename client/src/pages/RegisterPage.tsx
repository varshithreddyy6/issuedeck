import { useState, type FormEvent } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { AuthLayout } from '../components/layout/AuthLayout';
import { Button } from '../components/ui/Button';
import { TextInput } from '../components/ui/FormFields';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { ApiError } from '../types';
import { validateRegister, type FieldErrors } from '../utils/validation';

export function RegisterPage() {
  const { register } = useAuth();
  const { pushToast } = useToast();
  const navigate = useNavigate();

  const [values, setValues] = useState({
    name: '',
    email: '',
    password: '',
    confirmPassword: '',
  });
  const [errors, setErrors] = useState<FieldErrors>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const update = (field: keyof typeof values) => (event: { target: { value: string } }) => {
    setValues((current) => ({ ...current, [field]: event.target.value }));
  };

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault();
    setFormError(null);

    const validation = validateRegister(values);
    setErrors(validation);
    if (Object.keys(validation).length > 0) return;

    setSubmitting(true);
    try {
      await register(values.name.trim(), values.email.trim(), values.password);
      pushToast('success', 'Account created — welcome to IssueDeck!');
      navigate('/dashboard', { replace: true });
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
        <h1 className="auth-card__title">Create your account</h1>
        <p className="auth-card__subtitle">Start tracking issues with your team in minutes.</p>

        {formError && (
          <div className="banner banner--error" role="alert" style={{ marginBottom: 'var(--space-4)' }}>
            {formError}
          </div>
        )}

        <form onSubmit={handleSubmit} noValidate>
          <TextInput
            label="Full name"
            name="name"
            autoComplete="name"
            placeholder="e.g. Varshith Reddy"
            value={values.name}
            onChange={update('name')}
            error={errors.name}
            required
          />
          <div style={{ height: 'var(--space-4)' }} />
          <TextInput
            label="Email"
            name="email"
            type="email"
            autoComplete="email"
            placeholder="you@example.com"
            value={values.email}
            onChange={update('email')}
            error={errors.email}
            required
          />
          <div style={{ height: 'var(--space-4)' }} />
          <TextInput
            label="Password"
            name="password"
            type="password"
            autoComplete="new-password"
            placeholder="At least 8 characters"
            value={values.password}
            onChange={update('password')}
            error={errors.password}
            hint="Minimum 8 characters."
            required
          />
          <div style={{ height: 'var(--space-4)' }} />
          <TextInput
            label="Confirm password"
            name="confirmPassword"
            type="password"
            autoComplete="new-password"
            placeholder="Repeat your password"
            value={values.confirmPassword}
            onChange={update('confirmPassword')}
            error={errors.confirmPassword}
            required
          />
          <div style={{ height: 'var(--space-6)' }} />
          <Button type="submit" block loading={submitting} size="lg">
            Create account
          </Button>
        </form>

        <p className="auth-card__footer">
          Already have an account? <Link to="/login">Sign in</Link>
        </p>
      </div>
    </AuthLayout>
  );
}
