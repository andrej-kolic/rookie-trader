/**
 * History page (`/history`): its component is in `pages/history/`, and
 * importing it only here keeps it in its own file.
 */

import { createLazyFileRoute } from '@tanstack/react-router';
import { HistoryPage } from '../pages/history';

export const Route = createLazyFileRoute('/history')({
  component: HistoryPage,
});
