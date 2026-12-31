import { useParams } from '@tanstack/react-router';
import { isPairLike } from '../app/pair-address';
import { getLastPair } from '../stores/trading';

/**
 * The pair in the address, such as `BTC/USD`. On a page without one, it is the
 * pair opened last on the Trade page.
 */
export function useOpenPair(): string {
  const { pair } = useParams({ strict: false });
  return pair && isPairLike(pair) ? pair : getLastPair();
}
