import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    environment: 'node',
    include: ['src/tests/**/*.test.ts'],
    setupFiles: ['src/tests/setup.ts'],
    testTimeout: 30_000,
    hookTimeout: 60_000,
    // Run test files sequentially: they share one in-memory MongoDB.
    fileParallelism: false,
  },
});
