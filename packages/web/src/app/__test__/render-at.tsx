import { render } from '@testing-library/react';
import { createMemoryHistory, RouterProvider } from '@tanstack/react-router';
import { notifyManager, QueryClient } from '@tanstack/react-query';
import { createAppRouter } from '../router';

// By default an answer is rendered in a later timer task, which may run after
// the test has already checked the page.
notifyManager.setScheduler(queueMicrotask);

/**
 * Renders the whole app at an address, such as `/history?market=ETH/USD`, with
 * an empty query cache and without repeating failed requests. Returns the
 * router, whose `history.location.href` is the address the user sees.
 */
export function renderAt(address: string) {
  const router = createAppRouter(
    createMemoryHistory({ initialEntries: [address] }),
    new QueryClient({ defaultOptions: { queries: { retry: false } } }),
  );
  render(<RouterProvider router={router} />);
  return router;
}
