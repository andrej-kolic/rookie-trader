import type React from 'react';
import { ErrorBoundary, type FallbackProps } from 'react-error-boundary';
import { ErrorScreen } from '../ErrorScreen';

function AppError({ error }: FallbackProps) {
  return <ErrorScreen error={error} data-testid="app-error" />;
}

/**
 * Shows the error screen in place of the whole app when something outside the
 * pages throws, such as the header. Without it, React would leave the window
 * empty. Errors in a page are caught first by the router's `RouteError`.
 */
export function AppErrorBoundary({ children }: { children: React.ReactNode }) {
  return <ErrorBoundary FallbackComponent={AppError}>{children}</ErrorBoundary>;
}
