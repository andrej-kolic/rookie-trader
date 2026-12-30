/**
 * How the router reads and writes the part of the address after `?`: every
 * value is plain text. The router's own way reads `20` as a number, and writes
 * `BTC/USD` as `BTC%2FUSD`.
 */

/** `?market=BTC/USD` → `{ market: 'BTC/USD' }` */
export function parseSearch(search: string): Record<string, string> {
  return Object.fromEntries(new URLSearchParams(search));
}

/** `{ market: 'BTC/USD', at: undefined }` → `?market=BTC/USD` */
export function stringifySearch(search: Record<string, unknown>): string {
  const params = new URLSearchParams();
  for (const [key, value] of Object.entries(search)) {
    if (typeof value === 'string') params.set(key, value);
  }
  // `/` and `:` are allowed here, and are easier to read.
  const text = params.toString().replaceAll('%2F', '/').replaceAll('%3A', ':');
  return text && `?${text}`;
}
