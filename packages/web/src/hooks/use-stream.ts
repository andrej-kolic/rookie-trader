import { useEffect, useState } from 'react';
import type { Observable } from 'rxjs';
import { toError } from '@repo/core';

export interface StreamState<T> {
  /** The latest value, or `null` before the first one. */
  data: T | null;
  /** `true` from the subscription until the first value or an error. */
  loading: boolean;
  error: Error | null;
}

const NOTHING = { stream$: null, data: null, error: null };

/**
 * Subscribes to one of `core`'s streams while the component is mounted. Pass
 * the same stream on every render, or it subscribes again each time:
 * `useStream(useMemo(() => watchTicker(symbol), [symbol]))`.
 *
 * A new stream starts with no data, so one market's price never shows under
 * another's name. With `null` nothing is loaded.
 */
export function useStream<T>(stream$: Observable<T> | null): StreamState<T> {
  const [state, setState] = useState<{
    /** The stream `data` came from. */
    stream$: Observable<T> | null;
    data: T | null;
    error: Error | null;
  }>(NOTHING);

  useEffect(() => {
    if (!stream$) return;

    const subscription = stream$.subscribe({
      next: (data) => {
        setState({ stream$, data, error: null });
      },
      error: (error) => {
        setState({ stream$, data: null, error: toError(error) });
      },
    });
    return () => {
      subscription.unsubscribe();
      // Coming back to this stream later must not show its old data
      setState(NOTHING);
    };
  }, [stream$]);

  // Right after a change, the state still belongs to the previous stream
  const { data, error } = state.stream$ === stream$ ? state : NOTHING;
  return {
    data,
    loading: stream$ !== null && data === null && error === null,
    error,
  };
}
