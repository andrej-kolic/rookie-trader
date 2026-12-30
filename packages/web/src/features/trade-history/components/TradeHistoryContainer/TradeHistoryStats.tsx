import React from 'react';
import { formatSeconds } from './format';
import { tradeHistoryStats } from './styles';

interface TradeHistoryStatsProps {
  loadedCount: number;
  /** Whether trades are requested and have not all arrived. */
  isLoading: boolean;
  /** `null` while it loads and when its request failed. */
  total: number | null;
  isTotalLoading: boolean;
  /** Milliseconds to the first trade, or `null` before it arrives. */
  firstTradeMs: number | null;
}

/**
 * Shows the figures above the History table, such as `Loaded 20,000`,
 * `Total 17,358,731` and `Latency 0.45 s`. Each figure has a reserved
 * width, so the others stay in place when it arrives or grows.
 */
export function TradeHistoryStats({
  loadedCount,
  isLoading,
  total,
  isTotalLoading,
  firstTradeMs,
}: TradeHistoryStatsProps): React.JSX.Element {
  // Before the first trade, a `0` would look like the result, so all three
  // figures show a grey bar.
  const isWaiting = isLoading && loadedCount === 0;
  const s = tradeHistoryStats();
  return (
    <dl className={s.root()}>
      <div className={s.stat()}>
        <dt className={s.label()}>Loaded</dt>
        <dd className={s.loaded()}>
          <Figure
            value={isWaiting ? null : loadedCount.toLocaleString()}
            isLoading={isLoading}
          />
        </dd>
      </div>
      <div className={s.stat()}>
        <dt className={s.label()}>Total</dt>
        <dd className={s.total()}>
          <Figure
            value={total?.toLocaleString() ?? null}
            isLoading={isTotalLoading}
          />
        </dd>
      </div>
      <div className={s.stat()}>
        <dt className={s.label()}>Latency</dt>
        <dd className={s.time()}>
          <Figure
            value={firstTradeMs === null ? null : formatSeconds(firstTradeMs)}
            isLoading={isLoading}
          />
        </dd>
      </div>
    </dl>
  );
}

/** Shows the value, a grey bar while it loads, or `–` when there is none. */
function Figure({
  value,
  isLoading,
}: {
  value: string | null;
  isLoading: boolean;
}) {
  if (value !== null) return value;
  if (!isLoading) return '–';
  const s = tradeHistoryStats();
  return (
    <span className={s.placeholder()}>
      <span className="sr-only">Loading…</span>
    </span>
  );
}
