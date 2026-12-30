import { defineConfig } from 'vitest/config';

// Tests in test/ check web's own files from Node; the ones next to the code
// render in jsdom.
export default defineConfig({
  test: {
    globals: true,
    clearMocks: true,
    coverage: {
      provider: 'v8',
    },
    projects: [
      {
        extends: true,
        test: {
          name: 'jsdom',
          environment: 'jsdom',
          env: { APP_REACT_KRAKEN_PROXY_URL: 'https://api.test' },
          setupFiles: ['./test/setup.ts'],
          include: ['src/**/*.test.{ts,tsx}'],
        },
      },
      {
        extends: true,
        test: {
          name: 'node',
          environment: 'node',
          include: ['test/**/*.node.test.ts'],
        },
      },
    ],
  },
});
