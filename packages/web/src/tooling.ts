// What the bundler apps need to know about web, so @repo/dev-tools never names
// it: the apps import this and pass it on. Plain data, no imports: every path
// is relative to web's package folder, and the code that reads a file turns it
// into a full path.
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
