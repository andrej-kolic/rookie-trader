import { globSync } from 'node:fs';
import type { SizeLimitConfig } from 'size-limit';

const SENTRY_FILES = 'dist/assets/sentry-*.js';

/**
 * Size limits for a bundler app's production build, shared by all bundler apps.
 * Paths are relative to the app folder; every app writes its build to `dist/`.
 * Sizes are Brotli-compressed, as served to users.
 * Measure a build with a backend address, as production ships it: with
 * APP_REACT_KRAKEN_PROXY_URL="mock", MSW's code counts as the app's.
 */
const sizeLimitConfig = [
  {
    name: 'JavaScript',
    path: ['dist/assets/*.js', `!${SENTRY_FILES}`],
    limit: '350 kB',
  },
  {
    name: 'CSS',
    path: 'dist/assets/*.css',
    limit: '11 kB',
  },
  {
    name: 'Everything downloaded',
    path: [
      'dist/**/*',
      '!dist/**/*.map',
      // Every build copies MSW's service worker from public/, but only a
      // page with the mocked API downloads it.
      '!dist/mockServiceWorker.js',
      // Every build has each font in one file per alphabet, but a browser
      // downloads only those a page's text uses: for English, just the Latin
      // ones. It downloads the .woff copies only if it can't read .woff2.
      '!dist/assets/*-{cyrillic,latin-ext,vietnamese}*.woff2',
      '!dist/assets/*.woff',
      `!${SENTRY_FILES}`,
    ],
    limit: '450 kB',
  },
  // Only builds with APP_REACT_SENTRY_DSN have the file; size-limit fails a
  // check that finds none.
  // A features build always has a DSN (docs/template/build-profiles.md), so
  // there a missing file fails the check.
  ...(process.env.BUILD_PROFILE === 'features' ||
  globSync(SENTRY_FILES).length > 0
    ? [{ name: 'Sentry', path: SENTRY_FILES, limit: '57 kB' }]
    : []),
] satisfies SizeLimitConfig;

export default sizeLimitConfig;
