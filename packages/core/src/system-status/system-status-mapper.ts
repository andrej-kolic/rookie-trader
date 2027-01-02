import type { Status } from 'ts-kraken/dist/types/ws';
import type { SystemStatus } from './system-status';

/** Turns a status message from Kraken into the model. */
export function mapSystemStatus(dto: Status.Update): SystemStatus {
  const status = dto.data[0];
  return {
    system: status.system,
    apiVersion: status.api_version,
    connectionId: status.connection_id,
    version: status.version,
    timestamp: Date.now(),
  };
}
