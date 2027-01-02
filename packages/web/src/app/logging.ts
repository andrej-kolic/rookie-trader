import {
  configureLogging,
  consoleAppender,
  parseLevels,
  type Level,
} from '@repo/commons';

// Levels by logger name for dev builds, over the dev default `debug`; edit to
// quiet a noisy logger, such as { 'core:kraken': 'error' }. The longest
// matching name wins.
const DEV_LEVELS: Readonly<Record<string, Level>> = {};

// Read in every build, production included, so a flow can be traced on the
// live site: run localStorage.logLevels = 'core:kraken=debug' and reload.
function storedLevels(): string {
  try {
    return localStorage.getItem('logLevels') ?? '';
  } catch {
    // A sandboxed iframe or blocked storage throws; the app must still start.
    return '';
  }
}

configureLogging({
  level: import.meta.env.PROD ? 'warn' : 'debug',
  levels: {
    ...(import.meta.env.PROD ? {} : DEV_LEVELS),
    ...parseLevels(storedLevels()),
  },
  appenders: [consoleAppender],
});
