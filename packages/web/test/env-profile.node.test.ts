import { existsSync, readFileSync } from 'node:fs';
import { parseEnv } from 'node:util';
import { describe, expect, it } from 'vitest';
import { environmentSchema } from '@repo/client-types/env-schema';

function readWebEnvFile(name: string) {
  return parseEnv(readFileSync(new URL(`../${name}`, import.meta.url), 'utf8'));
}

// Every check build loads .env.profile after the stage's file, so its values
// replace the stage's: no check calls a real address.
const profileValues = readWebEnvFile('.env.profile');

describe('.env.profile', () => {
  const isUrl = (value: string) => /^https?:\/\//.test(value);
  // A stage without a committed file sets nothing. `.env.dev-server` counts:
  // a check run on the dev server (verify-dev.yml) loads it too.
  const committedFiles = [
    '.env',
    '.env.dev-server',
    ...environmentSchema.shape.BUILD_ENVIRONMENT.options.map(
      (stage) => `.env.${stage}`,
    ),
  ].filter((name) => existsSync(new URL(`../${name}`, import.meta.url)));

  it('sets every key that .env, a stage file or .env.dev-server sets to an address, so no check build calls a real one', () => {
    const addressKeys = committedFiles.flatMap((name) =>
      Object.entries(readWebEnvFile(name))
        .filter(([, value]) => value !== undefined && isUrl(value))
        .map(([key]) => key),
    );

    expect(Object.keys(profileValues)).toEqual(
      expect.arrayContaining(addressKeys),
    );
  });

  it('points every address at a .test host, which never resolves', () => {
    const addresses = Object.values(profileValues).filter(
      (value): value is string => value !== undefined && isUrl(value),
    );

    expect(addresses.length).toBeGreaterThan(0);
    for (const address of addresses) {
      expect(new URL(address).hostname).toMatch(/\.test$/);
    }
  });
});
