import React from 'react';
import { render } from '@testing-library/react';
import {
  notifyManager,
  QueryClient,
  QueryClientProvider,
} from '@tanstack/react-query';

// By default an answer is rendered in a later timer task, which may run after
// the test has already checked the page.
notifyManager.setScheduler(queueMicrotask);

/**
 * Provides an empty query cache, so a test never sees what another one loaded.
 * A failed request is not repeated, because the test would wait 7 seconds.
 */
export function createQueryWrapper() {
  const client = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });
  return function QueryWrapper({ children }: { children: React.ReactNode }) {
    return (
      <QueryClientProvider client={client}>{children}</QueryClientProvider>
    );
  };
}

/** Renders a component that reads queries, such as `<HistoryPage />`. */
export const renderWithQueries = (ui: React.ReactElement) =>
  render(ui, { wrapper: createQueryWrapper() });
