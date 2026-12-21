import { fireEvent, screen, waitFor } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { LoginPage } from '../pages/LoginPage';
import { jsonError, jsonResponse, mockFetchOnce, renderWithProviders } from './test-utils';

describe('LoginPage', () => {
  it('renders the sign-in form with expected fields', () => {
    renderWithProviders(<LoginPage />, { route: '/login' });

    expect(screen.getByRole('heading', { name: /sign in to issuedeck/i })).toBeInTheDocument();
    expect(screen.getByLabelText(/email/i)).toBeInTheDocument();
    expect(screen.getByLabelText(/password/i)).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /sign in/i })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: /create an account/i })).toHaveAttribute('href', '/register');
  });

  it('shows client-side validation errors and skips the API call', async () => {
    const fetchMock = mockFetchOnce(jsonResponse({}));
    renderWithProviders(<LoginPage />, { route: '/login' });

    fireEvent.click(screen.getByRole('button', { name: /sign in/i }));

    expect(await screen.findByText('Email is required')).toBeInTheDocument();
    expect(screen.getByText('Password is required')).toBeInTheDocument();
    expect(fetchMock.calls).toHaveLength(0);
  });

  it('rejects a malformed email before calling the API', async () => {
    const fetchMock = mockFetchOnce(jsonResponse({}));
    renderWithProviders(<LoginPage />, { route: '/login' });

    fireEvent.change(screen.getByLabelText(/email/i), { target: { value: 'not-an-email' } });
    fireEvent.change(screen.getByLabelText(/password/i), { target: { value: 'Password123' } });
    fireEvent.click(screen.getByRole('button', { name: /sign in/i }));

    expect(await screen.findByText('Enter a valid email address')).toBeInTheDocument();
    expect(fetchMock.calls).toHaveLength(0);
  });

  it('submits valid credentials to the API', async () => {
    const fetchMock = mockFetchOnce(
      jsonResponse({ user: { id: 'u1', name: 'Varshith Reddy', email: 'v@example.com' }, token: 'jwt-token' }),
    );
    renderWithProviders(<LoginPage />, { route: '/login' });

    fireEvent.change(screen.getByLabelText(/email/i), { target: { value: 'varshith@example.com' } });
    fireEvent.change(screen.getByLabelText(/password/i), { target: { value: 'Password123' } });
    fireEvent.click(screen.getByRole('button', { name: /sign in/i }));

    await waitFor(() => expect(fetchMock.calls).toHaveLength(1));
    expect(fetchMock.calls[0]?.url).toContain('/api/auth/login');
    const body = JSON.parse(String(fetchMock.calls[0]?.init?.body));
    expect(body).toEqual({ email: 'varshith@example.com', password: 'Password123' });
  });

  it('surfaces server errors in an alert banner', async () => {
    mockFetchOnce(jsonError('Invalid email or password', 401, 'UNAUTHORIZED'));
    renderWithProviders(<LoginPage />, { route: '/login' });

    fireEvent.change(screen.getByLabelText(/email/i), { target: { value: 'ghost@example.com' } });
    fireEvent.change(screen.getByLabelText(/password/i), { target: { value: 'Password123' } });
    fireEvent.click(screen.getByRole('button', { name: /sign in/i }));

    expect(await screen.findByRole('alert')).toHaveTextContent('Invalid email or password');
  });

  it('maps server field validation details to the form', async () => {
    mockFetchOnce(
      jsonError('Validation failed', 400, 'BAD_REQUEST', [
        { field: 'body.email', message: 'Enter a valid email address' },
      ]),
    );
    renderWithProviders(<LoginPage />, { route: '/login' });

    fireEvent.change(screen.getByLabelText(/email/i), { target: { value: 'a@b.co' } });
    fireEvent.change(screen.getByLabelText(/password/i), { target: { value: 'Password123' } });
    fireEvent.click(screen.getByRole('button', { name: /sign in/i }));

    expect(await screen.findByText('Enter a valid email address')).toBeInTheDocument();
  });
});
