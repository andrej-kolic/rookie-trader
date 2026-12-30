import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { type Candle, candleQueries, type OHLCInterval } from '@repo/core';

// One array for every render, so the chart isn't redrawn while it has no data.
const NO_CANDLES: Candle[] = [];

/**
 * Returns a market's candles and keeps them up to date while the browser tab is
 * visible. An empty `pair` requests nothing and stays `loading`.
 *
 * - `candles` still holds the old interval's candles while a new interval
 *   loads, but never another pair's. While the browser is offline nothing
 *   loads, so the old interval's candles are dropped.
 * - `error` stays while a timed refresh runs or waits for the network, until
 *   one succeeds. Calling `refetch` removes it at once.
 */
export function useOHLC({
  pair,
  interval,
}: {
  pair: string;
  interval: OHLCInterval;
}) {
  const {
    data = NO_CANDLES,
    isPending,
    isFetching,
    isPaused,
    isPlaceholderData,
    error,
    refetch,
  } = useQuery({
    ...candleQueries.list(pair, interval),
    enabled: pair !== '',
    placeholderData: (previous, previousQuery) =>
      previousQuery?.queryKey[1] === pair ? previous : undefined,
  });

  // TanStack Query clears the error when it repeats a request that never
  // succeeded, so the result of the last finished request is kept here.
  const requestId = [pair, interval].join();
  const [lastResult, setLastResult] = useState({ requestId, error });
  if (
    !isFetching &&
    !isPaused &&
    (lastResult.requestId !== requestId || lastResult.error !== error)
  ) {
    setLastResult({ requestId, error });
  }

  const isWaitingForNetwork = isPlaceholderData && isPaused;

  return {
    candles: isWaitingForNetwork ? NO_CANDLES : data,
    loading: isPending || isWaitingForNetwork,
    error: lastResult.requestId === requestId ? lastResult.error : null,
    refetch: () => {
      setLastResult({ requestId, error: null });
      void refetch();
    },
  };
}
