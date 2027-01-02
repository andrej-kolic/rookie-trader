import { useQuery } from '@tanstack/react-query';
import { tradeHistoryQueries, type TradeHistoryFilter } from '@repo/core';
import { apiBaseUrl } from '../../config/api';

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
export function useTradeCount(filter: TradeHistoryFilter): {
  total: number | null;
  loading: boolean;
  retry: () => void;
} {
  const { data, isPending, isError, refetch } = useQuery(
    tradeHistoryQueries.count(apiBaseUrl, filter),
  );

  return {
    total: data ?? null,
    loading: isPending,
    retry: () => {
      if (isError) void refetch();
    },
  };
}
