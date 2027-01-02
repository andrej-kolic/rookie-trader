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

  // Every env file sets the first one to its own name, so the app can show
  // which file won. The others are set by one file each.
  APP_REACT_ENV_FILE: z.string().min(1),
  APP_REACT_ENV_FILE_ROOT: z.string().optional(),
  APP_REACT_ENV_FILE_STAGING: z.string().optional(),
  APP_REACT_ENV_FILE_STAGING_LOCAL: z.string().optional(),
});

/** The values after the check, as the app reads them from `import.meta.env`. */
export type EnvironmentVariables = z.infer<typeof environmentSchema>;
