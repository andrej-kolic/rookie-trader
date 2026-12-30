// What the bundler apps and their build check need to know about web, so
// @repo/dev-tools never names it: the apps import this and pass it on. Plain
// data, no imports: every path is relative to web's package folder, and the
// code that reads a file turns it into a full path.
// docs/template/decisions/T0025-package-dependency-rules.md

/** The folder that holds web's .env files. */
export const envDir = '.';

/** The files every bundler copies into the build unchanged. */
export const publicDir = 'public';

/**
 * Node modules that `ts-kraken` imports and the browser doesn't have, and the
 * file each bundler puts in their place.
 */
export const polyfills = {
  ws: 'polyfills/ws.js',
  crypto: 'polyfills/crypto.js',
  dotenv: 'polyfills/dotenv.js',
} as const;

/**
 * Each page's data-testid, which only that page renders, and the file that
 * renders it: `dev-tools-check-page-split` finds each page in the build by it.
 */
export const pages = [
  {
    path: '/$pair',
    source: 'src/pages/trade/index.tsx',
    testId: 'trade-page',
  },
  {
    path: '/history',
    source: 'src/pages/history/index.tsx',
    testId: 'history-page',
  },
] as const;
