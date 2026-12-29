import { getEnvironmentVariables } from '../utils/environment';
import { readJsonLines } from '../utils/json-lines';

export type TradeRow = {
  time: string;
  price: number;
  volume: number;
  side: 'buy' | 'sell';
  order_type: 'limit' | 'market';
  trade_id: number;
};

type LastLine = { done: true };

// Several trades can have the same time, so the id is needed too.
type TradePosition = { time: string; id: number };

export type TradesQuery = {
  market: string;
  /** First day or time to include, such as `2026-03-01` or `2026-03-01T14:00:00Z`. */
  from: string;
  /** Day to stop before, such as `2026-04-01` to include all of March. */
  to: string;
  /** The most trades to return. */
  limit: number;
  /** Return the trades that follow this one. Never set together with `before`. */
  after?: TradePosition;
  /** Return the trades that lead up to this one, newest first. */
  before?: TradePosition;
};

/** Returns the reason the server gave: `{"message":"Too many requests"}` → `Too many requests` */
async function readErrorMessage(response: Response): Promise<string> {
  const fallback = `The server answered with an error (${response.status}).`;
  try {
    const { message } = (await response.json()) as { message?: unknown };
    return typeof message === 'string' ? message : fallback;
  } catch {
    return fallback;
  }
}

/**
 * Requests past trades and returns them in small groups as they arrive: oldest
 * first, or newest first with `before`. Aborting `signal` stops the request.
 *
 * @throws when the server cannot be reached, answers with an error, or stops
 * before all trades have arrived. Trades returned before that are valid.
 */
export async function* streamTrades(
  { market, from, to, limit, after, before }: TradesQuery,
  signal: AbortSignal,
): AsyncGenerator<TradeRow[]> {
  const query = new URLSearchParams({ market, from, to, limit: String(limit) });
  if (after) query.set('after', `${after.time},${after.id}`);
  if (before) query.set('before', `${before.time},${before.id}`);
  const url = `${getEnvironmentVariables().APP_REACT_KRAKEN_PROXY_URL}/trades?${query.toString()}`;

  let response: Response;
  try {
    response = await fetch(url, { signal });
  } catch (cause) {
    throw new Error('The server could not be reached.', { cause });
  }
  if (!response.ok || !response.body) {
    throw new Error(await readErrorMessage(response));
  }

  const incomplete = 'The connection broke before all trades arrived.';
  let complete = false;
  try {
    for await (const lines of readJsonLines(response.body)) {
      const rows: TradeRow[] = [];
      for (const line of lines as (TradeRow | LastLine)[]) {
        if ('done' in line) complete = true;
        else rows.push(line);
      }
      if (rows.length > 0) yield rows;
    }
  } catch (cause) {
    throw new Error(incomplete, { cause });
  }
  // A stream that breaks on the server can look like a normal end here. Only the
  // last line, `{"done":true}`, shows that nothing is missing.
  if (!complete) throw new Error(incomplete);
}
