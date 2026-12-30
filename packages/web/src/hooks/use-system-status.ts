import { useEffect, useState } from 'react';
import type { Subscription } from 'rxjs';
import { getLogger } from '@repo/commons';
import { subscribeToStatus } from '../api/kraken-ws-api';
import { mapSystemStatus } from '../mappers/system-status-mapper';
import { toError } from '../utils/error-utils';
import { SystemStatus } from '../domain/SystemStatus';

const log = getLogger('web:hooks:use-system-status');

export interface SystemStatusState {
  status: SystemStatus | null;
  loading: boolean;
  error: Error | null;
}

/**
 * Business hook: Subscribe to real-time system status updates
 * Automatically receives status on WebSocket connection and when trading engine
 * status changes. No manual subscription needed - status is pushed
 * automatically by Kraken
 *
 * @returns System status state with loading and error handling
 */
export function useSystemStatus(): SystemStatusState {
  const [wsStatus, setWsStatus] = useState<SystemStatus | null>(null);
  const [isOnline, setIsOnline] = useState<boolean>(navigator.onLine);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<Error | null>(null);

  const status = isOnline
    ? wsStatus
    : // oxlint-disable-next-line react/purity -- nothing records when the browser went offline
      new SystemStatus('offline', 'N/A', 0, 'N/A', new Date());

  useEffect(() => {
    let isMounted = true;
    let subscription: Subscription | null = null;

    const handleOnline = () => {
      setIsOnline(true);
    };
    const handleOffline = () => {
      setIsOnline(false);
    };

    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);

    subscription = subscribeToStatus().subscribe({
      next: (update) => {
        if (!isMounted) return;

        const domainStatus = mapSystemStatus(update);
        setWsStatus(domainStatus);
        setLoading(false);
        setError(null);
      },
      error: (err) => {
        if (!isMounted) return;

        const streamError = toError(err);
        log.error('System status error:', streamError);
        setError(streamError);
        setLoading(false);
      },
    });

    return () => {
      isMounted = false;
      subscription.unsubscribe();
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
    };
  }, []);

  return { status, loading, error };
}
