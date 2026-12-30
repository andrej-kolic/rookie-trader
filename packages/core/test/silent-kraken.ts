import { NEVER } from 'rxjs';

/**
 * Stands in for `ts-kraken`, so tests open no socket: every stream stays
 * silent. A test that needs messages spreads this module in its `vi.mock` and
 * replaces the streams it uses.
 */
export const publicWsSubscription = () => NEVER;
export const publicWsStatus$ = NEVER;
export const publicWsConnected$ = NEVER;
export const publicWsDisconnected$ = NEVER;
export const publicWsHeartbeat$ = NEVER;
