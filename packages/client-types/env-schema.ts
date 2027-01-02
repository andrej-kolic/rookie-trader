import { z } from 'zod';

const BACKEND_URL_MESSAGE =
  'must be "mock" or a URL such as https://api.example.com';

/**
 * Describes the `import.meta.env` values that the bundlers put into the app.
 * The build fails when a value is wrong, and also when an `APP_REACT_*`
 * variable is missing from this list, so add a new variable here first.
 */
export const environmentSchema = z.strictObject({
  BUILD_ENVIRONMENT: z.enum(['development', 'staging', 'production']),
  BUNDLER: z.enum(['web-vite', 'web-rspack', 'web-esbuild']),
  MODE: z.string().min(1),
  // This is true in a build and false on a dev server.
  PROD: z.boolean(),
  // The git commit the build is made from, for the Sentry release name; unset
  // outside a git checkout.
  GIT_COMMIT: z
    .string()
    .regex(/^[0-9a-f]{40}$/)
    .optional(),

  // The backend's URL, or "mock" to run the app on a fake backend and a fake
  // Kraken. The API functions append paths such as "/login", so a slash at the
  // end is dropped. Without the protocol check, "localhost:3000" would pass as
  // a URL whose protocol is "localhost:".
  APP_REACT_KRAKEN_PROXY_URL: z
    .union(
      [
        z.literal('mock'),
        z.url({ protocol: /^https?$/, error: BACKEND_URL_MESSAGE }),
      ],
      BACKEND_URL_MESSAGE,
    )
    .transform((url) => url.replace(/\/+$/, '')),

  APP_REACT_TITLE: z.string().min(1),
  // Regex recommended by semver.org: https://semver.org/#is-there-a-suggested-regular-expression-regex-to-check-a-semver-string
  APP_REACT_VERSION: z
    .string()
    .regex(
      /^(0|[1-9]\d*)\.(0|[1-9]\d*)\.(0|[1-9]\d*)(?:-((?:0|[1-9]\d*|\d*[a-zA-Z-][0-9a-zA-Z-]*)(?:\.(?:0|[1-9]\d*|\d*[a-zA-Z-][0-9a-zA-Z-]*))*))?(?:\+([0-9a-zA-Z-]+(?:\.[0-9a-zA-Z-]+)*))?$/,
      'must be a semver version like 1.2.3 or 1.2.3-rc.1',
    ),

  // Test switches: `pnpm check:env-guards` checks that every build keeps the
  // code GUARD_ON guards and drops the code GUARD_OFF guards.
  // Optional, like a real switch; GUARD_ON is "true" in packages/web/.env, and
  // no committed file sets GUARD_OFF.
  APP_REACT_GUARD_ON: z.literal('true').optional(),
  APP_REACT_GUARD_OFF: z.literal('true').optional(),

  // Every env file sets the first one to its own name, so the app can show
  // which file won. The others are set by one file each.
  APP_REACT_ENV_FILE: z.string().min(1),
  APP_REACT_ENV_FILE_ROOT: z.string().optional(),
  APP_REACT_ENV_FILE_STAGING: z.string().optional(),
  APP_REACT_ENV_FILE_STAGING_LOCAL: z.string().optional(),

  // Unset turns error reporting off; see docs/template/error-reporting.md.
  // An empty value counts as unset: CI passes an empty string when the repo
  // variable doesn't exist.
  APP_REACT_SENTRY_DSN: z
    .union([z.url(), z.literal('')])
    .transform((value) => value || undefined)
    .optional(),
  // Share of visits that send Web Vitals, 0 to 1; only builds with
  // APP_REACT_SENTRY_DSN use it.
  // Unset or empty is 0.1: z.coerce.number() alone would turn "" into 0 and
  // stop Web Vitals silently.
  APP_REACT_SENTRY_TRACES_SAMPLE_RATE: z
    .union([
      z.literal('').transform(() => undefined),
      z.coerce.number().min(0).max(1),
    ])
    .optional()
    .transform((value) => value ?? 0.1),
});

/** The values after the check, as the app reads them from `import.meta.env`. */
export type EnvironmentVariables = z.infer<typeof environmentSchema>;
