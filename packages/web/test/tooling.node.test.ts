import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import { envDir, pages, polyfills, publicDir } from '../src/tooling';

const webDir = fileURLToPath(new URL('..', import.meta.url));

describe('@repo/web/tooling', () => {
  it('points at the folders of the env files and the public files', () => {
    expect(existsSync(join(webDir, envDir, '.env.staging'))).toBe(true);
    expect(existsSync(join(webDir, publicDir, 'images/rookie.svg'))).toBe(true);
  });

  it.each(Object.values(polyfills))('finds the polyfill %s', (file) => {
    expect(existsSync(join(webDir, file))).toBe(true);
  });

  it.each(pages)(
    'finds $testId in $source, the file that renders $path',
    ({ source, testId }) => {
      expect(readFileSync(join(webDir, source), 'utf8')).toContain(
        `data-testid="${testId}"`,
      );
    },
  );
});
