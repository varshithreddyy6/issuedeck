import { render, type RenderOptions } from '@testing-library/react';
import { vi } from 'vitest';
import type { ReactElement, ReactNode } from 'react';
import { MemoryRouter } from 'react-router-dom';
import { AuthProvider } from '../context/AuthContext';
import { ToastProvider } from '../context/ToastContext';

/** Renders a component inside the app's router + context providers. */
export function renderWithProviders(
  ui: ReactElement,
  options: RenderOptions & { route?: string } = {},
) {
  const { route = '/', ...renderOptions } = options;

  function Wrapper({ children }: { children: ReactNode }) {
    return (
      <MemoryRouter initialEntries={[route]}>
        <ToastProvider>
          <AuthProvider>{children}</AuthProvider>
        </ToastProvider>
      </MemoryRouter>
    );
  }

  return render(ui, { wrapper: Wrapper, ...renderOptions });
}

/** Builds a successful JSON Response-like object for fetch mocks. */
export function jsonResponse(data: unknown, status = 200): Response {
  return {
    ok: status >= 200 && status < 300,
    status,
    json: async () => ({ status: 'success', data }),
  } as unknown as Response;
}

/** Builds an error JSON Response-like object for fetch mocks. */
export function jsonError(message: string, status: number, code = 'BAD_REQUEST', details?: unknown): Response {
  return {
    ok: false,
    status,
    json: async () => ({ status: 'error', error: { message, code, details } }),
  } as unknown as Response;
}

/** Simple fetch mock capturing calls. */
export function mockFetchOnce(response: Response) {
  return mockFetch(() => response);
}

/**
 * URL-routing fetch mock: `routes` maps a substring of the request URL to a
 * response. Requests matching no route return an empty success payload.
 */
export function mockFetch(routes: (url: string, init?: RequestInit) => Response) {
  const calls: Array<{ url: string; init?: RequestInit }> = [];
  const original = globalThis.fetch;

  globalThis.fetch = vi.fn(async (input: RequestInfo | URL, init?: RequestInit) => {
    const url = String(input);
    calls.push({ url, init });
    return routes(url, init);
  }) as typeof fetch;

  return {
    calls,
    restore: () => {
      globalThis.fetch = original;
    },
  };
}
