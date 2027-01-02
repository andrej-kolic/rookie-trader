import { useEffect, useState } from 'react';
import { watchSystemStatus } from '@repo/core';
import { useStream } from './use-stream';

/**
 * The live state of Kraken's trading engine, such as `online` or `maintenance`,
 * and `offline` while the browser has no network connection.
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

  const status = isOnline ? (data?.system ?? null) : 'offline';

  return { status, loading, error };
}
