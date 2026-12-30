import { SystemStatus } from '@repo/ui';
import { useSystemStatus } from '../../hooks/use-system-status';

export function SystemStatusContainer() {
  const { status, loading, error } = useSystemStatus();

  // core already logs connection failures
  if (error) {
    return null;
  }

  return <SystemStatus status={status?.system ?? null} loading={loading} />;
}
