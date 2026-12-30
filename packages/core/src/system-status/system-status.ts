type SystemStatusType =
  | 'online'
  | 'cancel_only'
  | 'maintenance'
  | 'post_only'
  | 'offline';

/** The state of Kraken's trading engine. */
export interface SystemStatus {
  readonly system: SystemStatusType;
  /** The version of Kraken's WebSocket API: `v2`. */
  readonly apiVersion: string;
  readonly connectionId: number;
  /** The version of Kraken's WebSocket server: `2.0.10`. */
  readonly version: string;
  /** When the message arrived, in milliseconds since 1970. */
  readonly timestamp: number;
}

/**
 * Tells whether trading works without restrictions.
 *
 * @unused Clients read `system`.
 */
export const isOnline = (status: SystemStatus) => status.system === 'online';

/**
 * Tells whether new orders can be placed: always, except in maintenance.
 *
 * @unused No client places orders yet.
 */
export const canPlaceOrders = (status: SystemStatus) =>
  status.system !== 'maintenance';

/**
 * Tells whether orders can be cancelled: always, except in maintenance.
 *
 * @unused No client places orders yet.
 */
export const canCancelOrders = (status: SystemStatus) =>
  status.system !== 'maintenance';

/**
 * Tells whether only limit orders that wait in the book are allowed.
 *
 * @unused No client places orders yet.
 */
export const isPostOnly = (status: SystemStatus) =>
  status.system === 'post_only';

/**
 * Tells whether orders can only be cancelled.
 *
 * @unused No client places orders yet.
 */
export const isCancelOnly = (status: SystemStatus) =>
  status.system === 'cancel_only';

/**
 * Tells whether Kraken is down for maintenance.
 *
 * @unused Clients read `system`.
 */
export const isMaintenance = (status: SystemStatus) =>
  status.system === 'maintenance';

/**
 * Tells whether there is no network connection.
 *
 * @unused Clients read `system`.
 */
export const isOffline = (status: SystemStatus) => status.system === 'offline';

/**
 * Returns the state as text to show: `Cancel only - no new orders`.
 *
 * @unused The status badge has its own texts.
 */
export function getStatusMessage(status: SystemStatus) {
  switch (status.system) {
    case 'online':
      return 'All systems operational';
    case 'cancel_only':
      return 'Cancel only - no new orders';
    case 'post_only':
      return 'Post-only limit orders allowed';
    case 'maintenance':
      return 'System maintenance in progress';
    case 'offline':
      return 'Network offline';
    default:
      return 'Unknown status';
  }
}

/**
 * Formats when the message arrived: `12/3/2025, 10:00:00 AM`
 *
 * @unused No client shows it yet.
 */
export const getFormattedTimestamp = (status: SystemStatus, locale = 'en-US') =>
  new Date(status.timestamp).toLocaleString(locale);
