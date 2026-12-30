import { useSyncExternalStore } from 'react';

export const PAGES = {
  trade: { path: '/', label: 'Trade' },
  history: { path: '/history', label: 'History' },
} as const;

export type Page = keyof typeof PAGES;

export interface Route {
  page: Page;
  params: URLSearchParams;
}

/**
 * Reads the part of the address after `#`. An unknown page opens Trade.
 *
 * `#/history?market=BTC/USD` →
 * `{ page: 'history', params: { market: 'BTC/USD' } }`
 */
export function parseRoute(hash: string): Route {
  const [path = '', query = ''] = hash.replace(/^#/, '').split('?');
  return {
    page: path === PAGES.history.path ? 'history' : 'trade',
    params: new URLSearchParams(query),
  };
}

/**
 * Returns the link to a page.
 *
 * `'history', { market: 'BTC/USD' }` → `#/history?market=BTC/USD`
 */
export function pageHref(
  page: Page,
  params: Record<string, string> = {},
): string {
  // `/` and `:` are allowed here, and `BTC/USD` is easier to read than
  // `BTC%2FUSD`.
  const query = new URLSearchParams(params)
    .toString()
    .replaceAll('%2F', '/')
    .replaceAll('%3A', ':');
  return `#${PAGES[page].path}${query && `?${query}`}`;
}

function subscribe(onChange: () => void) {
  window.addEventListener('hashchange', onChange);
  // Going back from `/?pair=BTC/USD` to `/#/history` fires no `hashchange` in
  // Chrome, because the part before `#` differs too.
  window.addEventListener('popstate', onChange);
  return () => {
    window.removeEventListener('hashchange', onChange);
    window.removeEventListener('popstate', onChange);
  };
}

/**
 * Returns the open page and its parameters, and renders again when they change.
 *
 * The page is kept after `#` because the web server has no file for an address
 * such as `/history`, so reloading it would show a 404 page.
 */
export function useRoute(): Route {
  return parseRoute(
    useSyncExternalStore(subscribe, () => window.location.hash),
  );
}
