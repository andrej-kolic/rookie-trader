import type { ErrorComponentProps } from '@tanstack/react-router';
import { ErrorScreen } from '../ErrorScreen';

/**
 * The router's error screen: shown in place of a page that threw or whose file
 * did not load, while the header stays.
 */
export function RouteError({ error }: ErrorComponentProps) {
  return <ErrorScreen error={error} data-testid="route-error" />;
}
