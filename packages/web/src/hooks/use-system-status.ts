import { useEffect, useState } from 'react';
import { SystemStatus, watchSystemStatus } from '@repo/core';
import { useStream } from './use-stream';

/**
 * The live state of Kraken's trading engine, or `offline` while the browser has
 * no network connection.
 */
export function useSystemStatus() {
  const { data, loading, error } = useStream(watchSystemStatus());
  const [isOnline, setIsOnline] = useState<boolean>(navigator.onLine);

  useEffect(() => {
    const handleOnline = () => {
      setIsOnline(true);
    };
    const handleOffline = () => {
      setIsOnline(false);
    };

    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);
    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
    };
  }, []);

  const status = isOnline
    ? data
    : // oxlint-disable-next-line react/purity -- nothing records when the browser went offline
      new SystemStatus('offline', 'N/A', 0, 'N/A', new Date());

  return { status, loading, error };
}
