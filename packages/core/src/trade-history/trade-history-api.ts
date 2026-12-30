import { readJsonLines } from './json-lines';

export interface TradeRow {
  time: string;
  price: number;
  volume: number;
  side: 'buy' | 'sell';
  order_type: 'limit' | 'market';
  trade_id: number;
}

interface LastLine {
  done: true;
}

// Several trades can have the same time, so the id is needed too.
interface TradePosition {
  time: string;
  id: number;
}

/** The market and period of a request. */
export interface TradesPeriod {
  market: string;
  /**
   * First day or time to include, such as `2026-03-01` or
   * `2026-03-01T14:00:00Z`.
   */
  from: string;
  /** Day to stop before, such as `2026-04-01` to include all of March. */
  to: string;
}

export type TradesQuery = TradesPeriod & {
  /** The most trades to return. */
  limit: number;
  /**
   * Return the trades that follow this one. Never set together with `before`.
   */
  after?: TradePosition;
  /** Return the trades that lead up to this one, newest first. */
  before?: TradePosition;
};

/**
 * Returns the reason the server gave:
 * `{"message":"Too many requests"}` → `Too many requests`
 */
async function readErrorMessage(response: Response): Promise<string> {
  const fallback = `The server answered with an error (${response.status}).`;
  try {
    const body: unknown = await response.json();
    return typeof body === 'object' &&
      body !== null &&
      'message' in body &&
      typeof body.message === 'string'
      ? body.message
      : fallback;
  } catch {
    return fallback;
  }
}

/** @throws when the server cannot be reached or answers with an error. */
async function get(
  baseUrl: string,
  path: string,
  query: URLSearchParams,
  signal: AbortSignal,
): Promise<Response> {
  const url = `${baseUrl}${path}?${query.toString()}`;
  let response: Response;
  try {
    response = await fetch(url, { signal });
  } catch (cause) {
    throw new Error('The server could not be reached.', { cause });
  }
  if (!response.ok) throw new Error(await readErrorMessage(response));
  return response;
}

/**
 * Requests how many trades a market has in a period from the backend at
 * `baseUrl`. Aborting `signal` stops
 * the request.
 *
 * @throws when the server cannot be reached, answers with an error, or sends
 * something other than `{"count":17358731}`.
 */
export async function countTrades(
  baseUrl: string,
  { market, from, to }: TradesPeriod,
  signal: AbortSignal,
): Promise<number> {
  const query = new URLSearchParams({ market, from, to });
  const response = await get(baseUrl, '/trades/count', query, signal);
  const body: unknown = await response.json();
  if (
    typeof body !== 'object' ||
    body === null ||
    !('count' in body) ||
    typeof body.count !== 'number'
  ) {
    throw new Error('The server did not send the number of trades.');
  }
  return body.count;
}

/**
 * Requests past trades from the backend at `baseUrl` and returns them in small
 * groups as they arrive: oldest first, or newest first with `before`. Aborting
 * `signal` stops the request.
 *
 * @throws when the server cannot be reached, answers with an error, or stops
 * before all trades have arrived. Trades returned before that are valid.
 */
export async function* streamTrades(
  baseUrl: string,
  { market, from, to, limit, after, before }: TradesQuery,
  signal: AbortSignal,
): AsyncGenerator<TradeRow[]> {
  const query = new URLSearchParams({ market, from, to, limit: String(limit) });
  if (after) query.set('after', `${after.time},${after.id}`);
  if (before) query.set('before', `${before.time},${before.id}`);
  const response = await get(baseUrl, '/trades', query, signal);
  if (!response.body) throw new Error(await readErrorMessage(response));

  const incomplete = 'The connection broke before all trades arrived.';
  let complete = false;
  try {
    for await (const lines of readJsonLines(response.body)) {
      const rows: TradeRow[] = [];
      // oxlint-disable-next-line typescript/no-unsafe-type-assertion -- a check per trade is too slow
      for (const line of lines as (TradeRow | LastLine)[]) {
        if ('done' in line) complete = true;
        else rows.push(line);
      }
      if (rows.length > 0) yield rows;
    }
  } catch (cause) {
    throw new Error(incomplete, { cause });
  }
  // A stream that breaks on the server can look like a normal end here. Only
  // the last line, `{"done":true}`, shows that nothing is missing.
  if (!complete) throw new Error(incomplete);
}
