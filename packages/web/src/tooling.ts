// What the bundler apps and their build checks need to know about web, so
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
 * The file whose guard lines `dev-tools-check-env-guards` must find, so that a
 * build which drops or keeps them proves the env guards work.
 */
export const envGuardsFile = 'src/app/env-guards.ts';

/**
 * The module that starts the fake backend and Kraken, as web imports it: not a
 * path. `dev-tools-check-env-guards` fails when its file is in a script the
 * page loads before the app starts, since the app must load it through
 * import().
 */
export const mockModule = '@repo/core/mocks/browser';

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
