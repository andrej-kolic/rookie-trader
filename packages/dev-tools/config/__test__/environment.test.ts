import { execFileSync } from 'node:child_process';
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import {
  defineEnvironmentVariables,
  loadEnvironmentVariables,
  readBuildEnvironment,
  readEnvFiles,
} from '../environment';

const REQUIRED = [
  'APP_REACT_TITLE="Test App"',
  'APP_REACT_ENV_FILE=".env"',
  'APP_REACT_VERSION="1.2.3"',
  'APP_REACT_KRAKEN_PROXY_URL="https://api.test"',
].join('\n');
const BUNDLER_VALUES = { BUNDLER: 'web-vite', MODE: 'staging', PROD: true };

let envDir: string;
let originalEnv: NodeJS.ProcessEnv;

function writeEnvFile(contents: string, name = '.env') {
  writeFileSync(join(envDir, name), contents);
}

function load({
  buildEnvironment = 'staging',
  devServer = false,
  customEnvVars = BUNDLER_VALUES,
}: {
  buildEnvironment?: string;
  devServer?: boolean;
  customEnvVars?: Record<string, string | boolean>;
} = {}) {
  return loadEnvironmentVariables({
    envDir,
    buildEnvironment,
    devServer,
    customEnvVars,
  });
}

beforeEach(() => {
  envDir = mkdtempSync(join(tmpdir(), 'dev-tools-env-'));
  // The loader writes into process.env, so each test gets its own copy without
  // the shell's APP_REACT_* values and profile.
  originalEnv = process.env;
  process.env = Object.fromEntries(
    Object.entries(originalEnv).filter(
      ([key]) => !key.startsWith('APP_REACT') && key !== 'BUILD_PROFILE',
    ),
  );
});

afterEach(() => {
  process.env = originalEnv;
  rmSync(envDir, { recursive: true, force: true });
});

describe('loadEnvironmentVariables', () => {
  it('returns the values of the files and the bundler', () => {
    writeEnvFile(`${REQUIRED}\nOTHER="x"`);

    expect(load()).toEqual({
      APP_REACT_TITLE: 'Test App',
      APP_REACT_ENV_FILE: '.env',
      APP_REACT_KRAKEN_PROXY_URL: 'https://api.test',
      APP_REACT_VERSION: '1.2.3',
      APP_REACT_SENTRY_TRACES_SAMPLE_RATE: 0.1,
      BUILD_ENVIRONMENT: 'staging',
      ...BUNDLER_VALUES,
    });
  });

  it("lets the environment's file beat .env, and the shell beat both", () => {
    writeEnvFile(`${REQUIRED}\nAPP_REACT_TITLE="Base"`);
    writeEnvFile(
      'APP_REACT_ENV_FILE=".env.staging"\nAPP_REACT_TITLE="Staging"',
      '.env.staging',
    );
    process.env.APP_REACT_TITLE = 'Shell';

    expect(load()).toMatchObject({
      APP_REACT_ENV_FILE: '.env.staging',
      APP_REACT_TITLE: 'Shell',
    });
  });

  it('throws naming the title when it is empty', () => {
    writeEnvFile(REQUIRED);
    process.env.APP_REACT_TITLE = '';

    expect(() => load()).toThrow(/APP_REACT_TITLE/);
  });

  it('drops the slash at the end of the backend URL', () => {
    writeEnvFile(REQUIRED);
    process.env.APP_REACT_KRAKEN_PROXY_URL = 'http://localhost:3000/';

    expect(load().APP_REACT_KRAKEN_PROXY_URL).toBe('http://localhost:3000');
  });

  it('accepts "mock" instead of the backend URL', () => {
    writeEnvFile(REQUIRED);
    process.env.APP_REACT_KRAKEN_PROXY_URL = 'mock';

    expect(load().APP_REACT_KRAKEN_PROXY_URL).toBe('mock');
  });

  it('throws naming the backend URL when it is missing', () => {
    writeEnvFile('APP_REACT_ENV_FILE=".env"');

    expect(() => load()).toThrow(/APP_REACT_KRAKEN_PROXY_URL/);
  });

  it.each(['', 'api.test', 'localhost:3000'])(
    'throws when the backend URL is "%s"',
    (url) => {
      writeEnvFile(REQUIRED);
      process.env.APP_REACT_KRAKEN_PROXY_URL = url;

      expect(() => load()).toThrow(/must be "mock" or a URL such as/);
    },
  );

  it('throws when APP_REACT_SENTRY_DSN is not a URL', () => {
    writeEnvFile(`${REQUIRED}\nAPP_REACT_SENTRY_DSN="not-a-url"`);

    expect(() => load()).toThrow(/APP_REACT_SENTRY_DSN/);
  });

  it('reads APP_REACT_SENTRY_TRACES_SAMPLE_RATE as a number', () => {
    writeEnvFile(`${REQUIRED}\nAPP_REACT_SENTRY_TRACES_SAMPLE_RATE="0.25"`);

    expect(load().APP_REACT_SENTRY_TRACES_SAMPLE_RATE).toBe(0.25);
  });

  it('treats an empty APP_REACT_SENTRY_TRACES_SAMPLE_RATE as unset', () => {
    process.env.APP_REACT_SENTRY_TRACES_SAMPLE_RATE = '';
    writeEnvFile(REQUIRED);

    expect(load().APP_REACT_SENTRY_TRACES_SAMPLE_RATE).toBe(0.1);
  });

  it.each(['1.5', '-0.1', 'all'])(
    'throws when APP_REACT_SENTRY_TRACES_SAMPLE_RATE is %s',
    (rate) => {
      writeEnvFile(
        `${REQUIRED}\nAPP_REACT_SENTRY_TRACES_SAMPLE_RATE="${rate}"`,
      );

      expect(() => load()).toThrow(/APP_REACT_SENTRY_TRACES_SAMPLE_RATE/);
    },
  );

  it('sets GIT_COMMIT to the commit checked out in envDir', () => {
    writeEnvFile(REQUIRED);
    const git = (...args: string[]) =>
      execFileSync('git', args, { cwd: envDir, encoding: 'utf8' }).trim();
    git('init', '-q');
    git(
      '-c',
      'user.name=test',
      '-c',
      'user.email=test@example.com',
      '-c',
      'commit.gpgsign=false',
      'commit',
      '-q',
      '--allow-empty',
      '-m',
      'test',
    );

    expect(load().GIT_COMMIT).toBe(git('rev-parse', 'HEAD'));
  });

  it('leaves GIT_COMMIT unset outside a git checkout', () => {
    writeEnvFile(REQUIRED);

    expect(load().GIT_COMMIT).toBeUndefined();
  });

  it('throws naming an APP_REACT_* variable that is not in the schema', () => {
    writeEnvFile(`${REQUIRED}\nAPP_REACT_TYPO="x"`);

    expect(() => load()).toThrow(/APP_REACT_TYPO/);
  });

  it('throws when the build environment is unknown', () => {
    writeEnvFile(REQUIRED);

    expect(() => load({ buildEnvironment: 'stagin' })).toThrow(
      /BUILD_ENVIRONMENT/,
    );
  });

  it('throws naming PROD when the bundler does not set it', () => {
    writeEnvFile(REQUIRED);

    expect(() =>
      load({ customEnvVars: { BUNDLER: 'web-vite', MODE: 'staging' } }),
    ).toThrow(/PROD/);
  });
});

describe('loadEnvironmentVariables with BUILD_PROFILE', () => {
  beforeEach(() => {
    writeEnvFile(REQUIRED);
    writeEnvFile('APP_REACT_ENV_FILE=".env.local"', '.env.local');
    writeEnvFile('APP_REACT_ENV_FILE=".env.staging"', '.env.staging');
    writeEnvFile('APP_REACT_ENV_FILE_ROOT="true"', '.env.staging.local');
    writeEnvFile('APP_REACT_ENV_FILE_STAGING="true"', '.env.profile.features');
  });

  it('loads the .local files and not .env.profile.features without a profile', () => {
    const variables = load();

    expect(variables.APP_REACT_ENV_FILE).toBe('.env.staging');
    expect(variables.APP_REACT_ENV_FILE_ROOT).toBe('true');
    expect(variables.APP_REACT_ENV_FILE_STAGING).toBeUndefined();
  });

  it('treats an empty BUILD_PROFILE as unset', () => {
    process.env.BUILD_PROFILE = '';

    expect(load().APP_REACT_ENV_FILE_ROOT).toBe('true');
  });

  it('loads .env and .env.<environment> only on bare', () => {
    process.env.BUILD_PROFILE = 'bare';
    writeEnvFile('APP_REACT_TITLE="Local title"', '.env.local');

    const variables = load();

    expect(variables.APP_REACT_TITLE).toBe('Test App');
    expect(variables.APP_REACT_ENV_FILE).toBe('.env.staging');
    expect(variables.APP_REACT_ENV_FILE_ROOT).toBeUndefined();
    expect(variables.APP_REACT_ENV_FILE_STAGING).toBeUndefined();
  });

  it('adds .env.profile.features on features, still without the .local files', () => {
    process.env.BUILD_PROFILE = 'features';

    const variables = load();

    expect(variables.APP_REACT_ENV_FILE_STAGING).toBe('true');
    expect(variables.APP_REACT_ENV_FILE_ROOT).toBeUndefined();
  });

  it('loads .env.profile.bare on bare when a repo adds one', () => {
    process.env.BUILD_PROFILE = 'bare';
    writeEnvFile('APP_REACT_ENV_FILE=".env.profile.bare"', '.env.profile.bare');

    const variables = load();

    expect(variables.APP_REACT_ENV_FILE).toBe('.env.profile.bare');
    expect(variables.APP_REACT_ENV_FILE_STAGING).toBeUndefined();
  });

  it('lets a shell variable win over .env.profile.features', () => {
    process.env.BUILD_PROFILE = 'features';
    process.env.APP_REACT_ENV_FILE_STAGING = 'shell';

    expect(load().APP_REACT_ENV_FILE_STAGING).toBe('shell');
  });

  it('throws naming the profiles when BUILD_PROFILE is unknown', () => {
    process.env.BUILD_PROFILE = 'full';

    expect(() => load()).toThrow(
      /Unknown BUILD_PROFILE "full": use bare or features/,
    );
  });
});

describe('loadEnvironmentVariables with .env.profile', () => {
  const PLACEHOLDER = 'https://api.example.test';

  beforeEach(() => {
    writeEnvFile(REQUIRED);
    writeEnvFile(`APP_REACT_KRAKEN_PROXY_URL="${PLACEHOLDER}"`, '.env.profile');
  });

  it('loads .env.profile on bare', () => {
    process.env.BUILD_PROFILE = 'bare';

    expect(load().APP_REACT_KRAKEN_PROXY_URL).toBe(PLACEHOLDER);
  });

  it('loads .env.profile on features', () => {
    process.env.BUILD_PROFILE = 'features';

    expect(load().APP_REACT_KRAKEN_PROXY_URL).toBe(PLACEHOLDER);
  });

  it('skips .env.profile without a profile', () => {
    expect(load().APP_REACT_KRAKEN_PROXY_URL).toBe('https://api.test');
  });

  it('lets .env.profile.features beat .env.profile', () => {
    process.env.BUILD_PROFILE = 'features';
    writeEnvFile(
      'APP_REACT_KRAKEN_PROXY_URL="https://api.test"',
      '.env.profile.features',
    );

    expect(load().APP_REACT_KRAKEN_PROXY_URL).toBe('https://api.test');
  });

  it('lets a shell variable win over .env.profile', () => {
    process.env.BUILD_PROFILE = 'bare';
    process.env.APP_REACT_KRAKEN_PROXY_URL = 'https://api.test';

    expect(load().APP_REACT_KRAKEN_PROXY_URL).toBe('https://api.test');
  });

  it('lets .env.profile beat .env.dev-server on a profile dev server', () => {
    process.env.BUILD_PROFILE = 'bare';
    writeEnvFile(
      'APP_REACT_KRAKEN_PROXY_URL="https://api.test"',
      '.env.dev-server',
    );

    expect(load({ devServer: true }).APP_REACT_KRAKEN_PROXY_URL).toBe(
      PLACEHOLDER,
    );
  });
});

describe('readEnvFiles', () => {
  beforeEach(() => {
    writeEnvFile(`${REQUIRED}\nOTHER="x"`);
    writeEnvFile('APP_REACT_ENV_FILE=".env.staging"', '.env.staging');
    writeEnvFile('APP_REACT_TITLE="Local title"', '.env.staging.local');
    writeEnvFile(
      'APP_REACT_KRAKEN_PROXY_URL="https://api.example.test"',
      '.env.profile',
    );
    writeEnvFile('APP_REACT_ENV_FILE_STAGING="true"', '.env.profile.features');
  });

  function read(profile: 'bare' | 'features' | undefined) {
    return readEnvFiles({
      envDir,
      buildEnvironment: 'staging',
      devServer: false,
      profile,
    });
  }

  // loadEnvironmentVariables writes the raw file values into process.env, so
  // after it runs, process.env's APP_REACT_* keys are what readEnvFiles must
  // return.
  it.each([undefined, 'bare', 'features'] as const)(
    'returns the raw values loadEnvironmentVariables loads, on profile %s',
    (profile) => {
      if (profile) process.env.BUILD_PROFILE = profile;
      process.env.APP_REACT_TITLE = 'Shell';

      const values = read(profile);
      load();

      expect(values).toEqual(
        Object.fromEntries(
          Object.entries(process.env).filter(([key]) =>
            key.startsWith('APP_REACT'),
          ),
        ),
      );
      expect(values.APP_REACT_TITLE).toBe('Shell');
    },
  );

  it('leaves process.env unchanged', () => {
    const before = { ...process.env };

    read('features');

    expect(process.env).toEqual(before);
  });

  it('returns only APP_REACT_* keys', () => {
    expect(read('bare')).not.toHaveProperty('OTHER');
  });
});

describe('loadEnvironmentVariables for the dev server', () => {
  beforeEach(() => {
    writeEnvFile(REQUIRED);
    writeEnvFile('APP_REACT_ENV_FILE=".env.staging"', '.env.staging');
    writeEnvFile('APP_REACT_TITLE="Stage local title"', '.env.staging.local');
    writeEnvFile(
      'APP_REACT_ENV_FILE=".env.dev-server"\nAPP_REACT_TITLE="Dev server title"',
      '.env.dev-server',
    );
    writeEnvFile('APP_REACT_ENV_FILE_ROOT="true"', '.env.dev-server.local');
  });

  it('loads .env.dev-server and its .local twin for the dev server', () => {
    const variables = load({ devServer: true });

    expect(variables.APP_REACT_ENV_FILE).toBe('.env.dev-server');
    expect(variables.APP_REACT_ENV_FILE_ROOT).toBe('true');
  });

  it("lets .env.dev-server beat the stage's .local file", () => {
    expect(load({ devServer: true }).APP_REACT_TITLE).toBe('Dev server title');
  });

  it('lets .env.dev-server.local beat .env.dev-server', () => {
    writeEnvFile(
      'APP_REACT_ENV_FILE=".env.dev-server.local"',
      '.env.dev-server.local',
    );

    expect(load({ devServer: true }).APP_REACT_ENV_FILE).toBe(
      '.env.dev-server.local',
    );
  });

  it('loads neither .env.dev-server nor its twin for a build', () => {
    const variables = load({ devServer: false });

    expect(variables.APP_REACT_ENV_FILE).toBe('.env.staging');
    expect(variables.APP_REACT_TITLE).toBe('Stage local title');
    expect(variables.APP_REACT_ENV_FILE_ROOT).toBeUndefined();
  });

  it('loads .env.dev-server but not its twin on a profile', () => {
    process.env.BUILD_PROFILE = 'bare';

    const variables = load({ devServer: true });

    expect(variables.APP_REACT_ENV_FILE).toBe('.env.dev-server');
    expect(variables.APP_REACT_ENV_FILE_ROOT).toBeUndefined();
  });

  it('lets .env.profile.features beat .env.dev-server on the features profile', () => {
    process.env.BUILD_PROFILE = 'features';
    writeEnvFile(
      'APP_REACT_ENV_FILE=".env.profile.features"',
      '.env.profile.features',
    );

    expect(load({ devServer: true }).APP_REACT_ENV_FILE).toBe(
      '.env.profile.features',
    );
  });
});

describe('readBuildEnvironment', () => {
  it('returns BUILD_ENVIRONMENT', () => {
    process.env.BUILD_ENVIRONMENT = 'staging';

    expect(readBuildEnvironment()).toBe('staging');
  });

  it('says where to set it when it is empty', () => {
    process.env.BUILD_ENVIRONMENT = '';

    expect(() => readBuildEnvironment()).toThrow(/edit .env file/);
  });
});

describe('defineEnvironmentVariables', () => {
  it('defines each key as its value in code form, and a missing one as undefined', () => {
    const defined = defineEnvironmentVariables({
      BUILD_ENVIRONMENT: 'staging',
      BUNDLER: 'web-esbuild',
      MODE: 'staging',
      PROD: false,
      APP_REACT_ENV_FILE: '.env',
      APP_REACT_TITLE: 'Test App',
      APP_REACT_KRAKEN_PROXY_URL: 'https://api.test',
      APP_REACT_VERSION: '1.2.3',
      APP_REACT_SENTRY_TRACES_SAMPLE_RATE: 0.1,
    });

    expect(defined['import.meta.env.BUNDLER']).toBe('"web-esbuild"');
    expect(defined['import.meta.env.PROD']).toBe('false');
    expect(defined['import.meta.env.APP_REACT_ENV_FILE_ROOT']).toBe(
      'undefined',
    );
  });
});
