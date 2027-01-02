import type { ErrorComponentProps } from '@tanstack/react-router';
import { Button } from '@repo/ui';
import { getEnvironmentVariables } from '../../config/environment';

// In production the message is left out, because it is written for developers.
// The browser console still has the full error.
const showErrorMessage =
  getEnvironmentVariables().BUILD_ENVIRONMENT !== 'production';

// One stable function, so React calls it when the screen appears, not on every
// render.
const focusOnMount = (node: HTMLElement | null) => node?.focus();

/**
 * The router's error screen: shown in place of a page that threw or whose file
 * did not load, while the header stays. "Try again" reloads the whole app,
 * because after a deploy a page's old file may be gone, and only the new
 * `index.html` has the name of the new one.
 */
export function RouteError({ error }: ErrorComponentProps) {
  return (
    <main
      className="flex flex-col items-center justify-center gap-4"
      role="alert"
      data-testid="route-error"
    >
      {/* What had the keyboard focus is gone, so it moves here. */}
      <h1 className="text-[20px]" tabIndex={-1} ref={focusOnMount}>
        Something went wrong
      </h1>
      {showErrorMessage && (
        <pre className="whitespace-pre-wrap wrap-anywhere">
          {error instanceof Error ? error.message : String(error)}
        </pre>
      )}
      <Button onClick={() => window.location.reload()}>Try again</Button>
    </main>
  );
}
