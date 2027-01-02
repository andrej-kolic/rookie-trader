import type { EnvironmentVariables } from '@repo/client-types/env-schema';

const environmentVariables = {
  BUILD_ENVIRONMENT: import.meta.env.BUILD_ENVIRONMENT,
  BUNDLER: import.meta.env.BUNDLER,
  MODE: import.meta.env.MODE,
  PROD: import.meta.env.PROD,

  APP_REACT_ENV_FILE: import.meta.env.APP_REACT_ENV_FILE,
  APP_REACT_ENV_FILE_ROOT: import.meta.env.APP_REACT_ENV_FILE_ROOT,
  APP_REACT_ENV_FILE_STAGING: import.meta.env.APP_REACT_ENV_FILE_STAGING,
  APP_REACT_ENV_FILE_STAGING_LOCAL: import.meta.env
    .APP_REACT_ENV_FILE_STAGING_LOCAL,

  APP_REACT_TITLE: import.meta.env.APP_REACT_TITLE,
  APP_REACT_KRAKEN_PROXY_URL: import.meta.env.APP_REACT_KRAKEN_PROXY_URL,
  APP_REACT_VERSION: import.meta.env.APP_REACT_VERSION,
  APP_REACT_SENTRY_TRACES_SAMPLE_RATE: import.meta.env
    .APP_REACT_SENTRY_TRACES_SAMPLE_RATE,
} satisfies EnvironmentVariables;

// TODO: rename to getRuntimeEnvVariables()
export function getEnvironmentVariables() {
  return environmentVariables;
}
