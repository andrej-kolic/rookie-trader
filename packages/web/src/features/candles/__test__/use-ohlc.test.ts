import { act, renderHook, waitFor } from '@testing-library/react';
import { createQueryWrapper } from '../../../../test/render-with-queries';
import { focusManager, onlineManager } from '@tanstack/react-query';
import { useOHLC } from '../use-ohlc';
import { publicRestRequest } from '../../../../test/fake-kraken';
import type { OHLCInterval } from '@repo/core';

interface Pending {
  pair: string;
  resolve: (close: number) => void;
  reject: (error: Error) => void;
}
const pending: Pending[] = [];

// Candles come from the Kraken REST API; each call waits until the test
// resolves it
vi.mock('ts-kraken', () => import('../../../../test/fake-kraken'));
publicRestRequest.mockImplementation((request) => {
  const { pair } = (request as { params: { pair: string } }).params;
  return new Promise((resolve, reject) => {
    pending.push({
      pair,
      reject,
      resolve: (close) => {
        resolve({
          [pair]: [[1, '1', '1', '1', String(close), '1', '1', 1]],
          last: 1,
        });
      },
    });
  });
});

async function respond(pair: string, close: number) {
  const request = pending.find((p) => p.pair === pair);
  // The answer passes through several promises before it is rendered
  await act(async () => {
    request?.resolve(close);
    await new Promise((resolve) => setTimeout(resolve));
  });
}

function renderOHLC(pair: string, interval: OHLCInterval = 60) {
  return renderHook((props) => useOHLC(props), {
    initialProps: { pair, interval },
    wrapper: createQueryWrapper(),
  });
}

/** Stops the clock, and returns a function that moves it forward. */
function stopClock() {
  vi.useFakeTimers();
  onTestFinished(() => {
    vi.useRealTimers();
  });
  return (ms: number) => act(() => vi.advanceTimersByTimeAsync(ms));
}

beforeEach(() => {
  pending.length = 0;
});

describe('useOHLC', () => {
  it('clearsCandles_whenPairChanges', async () => {
    const { result, rerender } = renderOHLC('XBTUSD');
    await respond('XBTUSD', 60000);
    expect(result.current.candles).toHaveLength(1);

    rerender({ pair: 'ETHUSD', interval: 60 });

    expect(result.current.candles).toHaveLength(0);
    expect(result.current.loading).toBe(true);
  });

  it('keepsCandles_whenIntervalChanges', async () => {
    const { result, rerender } = renderOHLC('XBTUSD');
    await respond('XBTUSD', 60000);

    rerender({ pair: 'XBTUSD', interval: 240 });

    expect(result.current.candles[0]?.close).toBe(60000);
  });

  it('ignoresOldPairResponse_whenItArrivesAfterSwitch', async () => {
    const { result, rerender } = renderOHLC('XBTUSD');

    rerender({ pair: 'ETHUSD', interval: 60 });
    await respond('XBTUSD', 60000);

    expect(result.current.candles).toHaveLength(0);
    expect(result.current.loading).toBe(true);

    await respond('ETHUSD', 3000);

    await waitFor(() => {
      expect(result.current.candles[0]?.close).toBe(3000);
    });
  });

  it('requestsNothing_whileNoPairIsSelected', () => {
    const { result } = renderOHLC('');

    expect(pending).toHaveLength(0);
    expect(result.current.loading).toBe(true);
  });

  it('showsError_untilARetryStarts', async () => {
    const { result } = renderOHLC('XBTUSD');
    await act(() => {
      pending[0]?.reject(new Error('Broken'));
      return Promise.resolve();
    });
    await waitFor(() => {
      expect(result.current.error?.message).toBe('Broken');
    });

    act(() => {
      result.current.refetch();
    });

    await waitFor(() => {
      expect(result.current.error).toBeNull();
    });
    expect(result.current.loading).toBe(true);
  });

  it('dropsOldIntervalsCandles_whileOffline_untilTheNewOnesArrive', async () => {
    onTestFinished(() => {
      onlineManager.setOnline(true);
    });
    const { result, rerender } = renderOHLC('XBTUSD', 60);
    await respond('XBTUSD', 60000);

    act(() => {
      onlineManager.setOnline(false);
    });
    expect(result.current.candles).toHaveLength(1);
    rerender({ pair: 'XBTUSD', interval: 1 });
    expect(result.current.candles).toHaveLength(0);
    expect(result.current.loading).toBe(true);

    act(() => {
      onlineManager.setOnline(true);
    });
    await waitFor(() => {
      expect(pending).toHaveLength(2);
    });
    pending[1]?.resolve(61000);
    await waitFor(() => {
      expect(result.current.candles[0]?.close).toBe(61000);
    });
  });

  it.each([
    ['candles were loaded before', true],
    ['nothing was ever loaded', false],
  ])(
    'keepsError_whileTimedRefreshRuns_untilItSucceeds: %s',
    async (_name, isLoadedFirst) => {
      const pass = stopClock();
      const { result } = renderOHLC('XBTUSD', 1);
      if (isLoadedFirst) {
        pending.at(-1)?.resolve(60000);
        await pass(15_000);
      }
      pending.at(-1)?.reject(new Error('Broken'));
      await pass(0);
      expect(result.current.error?.message).toBe('Broken');

      const requestCount = pending.length;
      await pass(15_000);
      expect(pending).toHaveLength(requestCount + 1);
      expect(result.current.error?.message).toBe('Broken');

      pending.at(-1)?.resolve(61000);
      await pass(0);
      expect(result.current.error).toBeNull();
      expect(result.current.candles[0]?.close).toBe(61000);
    },
  );

  it('keepsError_whenOfflineRefreshWaits_andNothingWasEverLoaded', async () => {
    const pass = stopClock();
    onTestFinished(() => {
      onlineManager.setOnline(true);
    });
    const { result } = renderOHLC('XBTUSD', 1);
    pending.at(-1)?.reject(new Error('Broken'));
    await pass(0);

    act(() => {
      onlineManager.setOnline(false);
    });
    await pass(15_000);

    expect(pending).toHaveLength(1);
    expect(result.current.error?.message).toBe('Broken');
  });

  it('stopsRefreshingWhileTabIsHidden_andCatchesUpWhenShown', async () => {
    const pass = stopClock();
    onTestFinished(() => {
      focusManager.setFocused(undefined);
    });
    const answerLast = async () => {
      pending.at(-1)?.resolve(60000);
      await pass(0);
    };
    renderOHLC('XBTUSD', 1);
    await answerLast();
    await pass(15_000);
    await answerLast();
    expect(pending).toHaveLength(2);

    focusManager.setFocused(false);
    await pass(10 * 60_000);
    expect(pending).toHaveLength(2);

    focusManager.setFocused(true);
    await pass(0);
    expect(pending).toHaveLength(3);
  });
});
