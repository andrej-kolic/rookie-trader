/**
 * Trade page (`/BTC-USD`): its component is in `pages/trade/`, and importing it
 * only here keeps it in its own file.
 */

import { createLazyFileRoute } from '@tanstack/react-router';
import { TradePage } from '../pages/trade';

export const Route = createLazyFileRoute('/$pair')({
  component: TradePage,
});
