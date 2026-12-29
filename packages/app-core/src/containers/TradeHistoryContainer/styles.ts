import { tv } from 'tailwind-variants';
import { cardHeader } from '@repo/ui';

export const tradeHistory = tv({
  slots: {
    // On phones the page itself scrolls, so the table needs its own height
    root: 'flex min-h-0 flex-1 flex-col overflow-hidden rounded-lg border border-border bg-surface max-md:h-[70vh] max-md:flex-none',
    status: `${cardHeader} gap-4 text-sm text-muted`,
    error: 'text-danger',
    content: 'min-h-0 flex-1',
    message: 'px-4 py-8 text-center text-sm text-dim',
  },
});
