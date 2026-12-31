/**
 * The app's single router, built from the generated route tree. `WebApp`
 * renders it; `Register` makes every `Link`, `navigate` and hook type-check
 * against these routes.
 */

import { createRouter, type RouterHistory } from '@tanstack/react-router';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { routeTree } from '../routeTree.gen';
import { RouteError } from '../components/RouteError';
import { parseSearch, stringifySearch } from './search-params';

/**
 * Builds a router with the app's routes and settings, and wraps the app in
 * `queryClient`. Tests pass a memory history and their own client; the app uses
 * `router`, on the browser's history.
 */
export function createAppRouter(
  history?: RouterHistory,
  queryClient = new QueryClient(),
) {
  return createRouter({
    routeTree,
    history,
    parseSearch,
    stringifySearch,
    defaultErrorComponent: RouteError,
    Wrap: ({ children }) => (
      <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
    ),
  });
}

export const router = createAppRouter();

declare module '@tanstack/react-router' {
  interface Register {
    router: typeof router;
  }
}
