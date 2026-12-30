import { useCallback, useEffect, useState } from 'react';
import { countTrades } from '../api/trade-history-api';
import {
  getNextDay,
  type TradeHistoryFilter,
} from '../domain/TradeHistoryFilter';

/**
 * Returns how many trades a market has in a period, such as 17,358,731. A jump
 * within the period keeps the total.
 *
 * - `total` is `null` until the server answers, and stays `null` when the
 *   request fails, because the trades can be read without it.
 * - `loading` is `true` until the server answers or the request fails.
 * - `retry` requests the total again after it failed, and otherwise does
 *   nothing.
 */
export function useTradeCount({ market, from, to }: TradeHistoryFilter): {
  total: number | null;
  loading: boolean;
  retry: () => void;
} {
  const periodId = [market, from, to].join();
  const [result, setResult] = useState<{
    periodId: string;
    /** `null` when the request failed. */
    total: number | null;
  } | null>(null);
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    const controller = new AbortController();
    const { signal } = controller;
    void countTrades({ market, from, to: getNextDay(to) }, signal)
      .catch(() => null)
      .then((total) => {
        if (!signal.aborted) setResult({ periodId, total });
      });
    return () => {
      controller.abort();
    };
    // oxlint-disable-next-line react/exhaustive-effect-dependencies -- attempt restarts the count
  }, [market, from, to, periodId, attempt]);

  // Right after a change, the result still belongs to the previous period.
  const current = result?.periodId === periodId ? result : null;
  const hasFailed = current?.total === null;

  const retry = useCallback(() => {
    if (!hasFailed) return;
    setResult(null);
    setAttempt((previous) => previous + 1);
  }, [hasFailed]);

  return { total: current?.total ?? null, loading: current === null, retry };
}
