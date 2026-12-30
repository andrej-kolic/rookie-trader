const consoleDebug = vi.spyOn(console, 'debug');

beforeEach(() => {
  consoleDebug.mockImplementation(() => undefined);
});

afterEach(() => {
  vi.unstubAllEnvs();
  localStorage.clear();
});

// logging.ts sets the levels while it loads, so each test loads it, and the
// loggers it configures, anew.
async function logDebugLine({ prod }: { prod: boolean }) {
  vi.resetModules();
  vi.stubEnv('PROD', prod);
  await import('../logging');
  const { getLogger } = await import('@repo/commons');
  getLogger('core:kraken:kraken-ws-api').debug('connected');
}

describe('logging', () => {
  it('logsDebug_inDevBuild', async () => {
    await logDebugLine({ prod: false });

    expect(consoleDebug).toHaveBeenCalledWith(
      '[debug] [core:kraken:kraken-ws-api]',
      'connected',
    );
  });

  it('hidesDebug_inProductionBuild', async () => {
    await logDebugLine({ prod: true });

    expect(consoleDebug).not.toHaveBeenCalled();
  });

  it('logsDebug_inProductionBuild_whenLogLevelsAreStored', async () => {
    localStorage.setItem('logLevels', 'core:kraken=debug');

    await logDebugLine({ prod: true });

    expect(consoleDebug).toHaveBeenCalledTimes(1);
  });
});
