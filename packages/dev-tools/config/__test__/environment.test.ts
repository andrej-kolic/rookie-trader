import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import {
  defineEnvironmentVariables,
  loadEnvironmentVariables,
  readBuildEnvironment,
} from '../environment';

const REQUIRED = [
  'APP_REACT_ENV_FILE=".env"',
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
  customEnvVars = BUNDLER_VALUES,
}: {
  buildEnvironment?: string;
  customEnvVars?: Record<string, string | boolean>;
} = {}) {
  return loadEnvironmentVariables({ envDir, buildEnvironment, customEnvVars });
}

beforeEach(() => {
  envDir = mkdtempSync(join(tmpdir(), 'dev-tools-env-'));
  // The loader writes into process.env, so each test gets its own copy without
  // the APP_REACT_* values of the shell.
  originalEnv = process.env;
  process.env = Object.fromEntries(
    Object.entries(originalEnv).filter(([key]) => !key.startsWith('APP_REACT')),
  );
});

afterEach(() => {
  process.env = originalEnv;
  rmSync(envDir, { recursive: true, force: true });
});

describe('loadEnvironmentVariables', () => {
  it('returns the values of the files and the bundler, without a title', () => {
    writeEnvFile(`${REQUIRED}\nOTHER="x"`);

    expect(load()).toEqual({
      APP_REACT_ENV_FILE: '.env',
      APP_REACT_KRAKEN_PROXY_URL: 'https://api.test',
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

  it('accepts an empty title, which CI passes when it has none', () => {
    writeEnvFile(REQUIRED);
    process.env.APP_REACT_TITLE = '';

    expect(load().APP_REACT_TITLE).toBe('');
  });

  it('drops the slash at the end of the backend URL', () => {
    writeEnvFile(REQUIRED);
    process.env.APP_REACT_KRAKEN_PROXY_URL = 'http://localhost:3000/';

    expect(load().APP_REACT_KRAKEN_PROXY_URL).toBe('http://localhost:3000');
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

      expect(() => load()).toThrow(/must be a URL such as/);
    },
  );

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
      APP_REACT_KRAKEN_PROXY_URL: 'https://api.test',
    });

    expect(defined['import.meta.env.BUNDLER']).toBe('"web-esbuild"');
    expect(defined['import.meta.env.PROD']).toBe('false');
    expect(defined['import.meta.env.APP_REACT_TITLE']).toBe('undefined');
  });
});
