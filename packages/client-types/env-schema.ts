import { z } from 'zod';

/**
 * Describes the `import.meta.env` values that the bundlers put into the app.
 * The build fails when a value is wrong, and also when an `APP_REACT_*`
 * variable is missing from this list, so add a new variable here first.
 */
export const environmentSchema = z.strictObject({
  BUILD_ENVIRONMENT: z.enum(['development', 'staging', 'production']),
  BUNDLER: z.enum(['app-vite', 'app-webpack', 'app-esbuild']),
  MODE: z.string().min(1),
  // This is true in a build and false on a dev server.
  PROD: z.boolean(),

  // The backend's URL. The API functions append paths such as "/login", so a
  // slash at the end is dropped. Without the protocol check, "localhost:3000"
  // would pass as a URL whose protocol is "localhost:".
  APP_REACT_KRAKEN_PROXY_URL: z
    .url({
      protocol: /^https?$/,
      error: 'must be a URL such as https://api.example.com',
    })
    .transform((url) => url.replace(/\/+$/, '')),

  // The title is optional because `packages/web/.env`, which sets it, is not in
  // git, so CI builds for development and production have none.
  APP_REACT_TITLE: z.string().optional(),

  // Every env file sets the first one to its own name, so the app can show
  // which file won. The others are set by one file each.
  APP_REACT_ENV_FILE: z.string().min(1),
  APP_REACT_ENV_FILE_ROOT: z.string().optional(),
  APP_REACT_ENV_FILE_STAGING: z.string().optional(),
  APP_REACT_ENV_FILE_STAGING_LOCAL: z.string().optional(),
});

/** The values after the check, as the app reads them from `import.meta.env`. */
export type EnvironmentVariables = z.infer<typeof environmentSchema>;
