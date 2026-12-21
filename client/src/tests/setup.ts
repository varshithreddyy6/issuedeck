import '@testing-library/jest-dom/vitest';
import { afterEach, vi } from 'vitest';
import { cleanup } from '@testing-library/react';

// Unmount components between tests and reset fetch mocks.
afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
  localStorage.clear();
});
