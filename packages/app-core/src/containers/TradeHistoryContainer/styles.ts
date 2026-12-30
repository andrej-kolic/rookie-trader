import { tv } from 'tailwind-variants';
import { cardHeader } from '@repo/ui';

export const tradeHistory = tv({
  slots: {
    // On phones the page itself scrolls, so the table needs its own height
    root: 'flex min-h-0 flex-1 flex-col overflow-hidden rounded-lg border border-border bg-surface max-md:h-[70vh] max-md:flex-none',
    header: `${cardHeader} gap-x-8 gap-y-1 text-sm text-muted max-md:flex-wrap max-md:py-2`,
    status: 'ml-auto max-md:ml-0',
    error: 'text-danger',
    content: 'min-h-0 flex-1',
    message: 'px-4 py-8 text-center text-sm text-dim',
  },
});

// The widths hold the longest usual value: `500,000`, `17,358,731` and
// `21.30 s`.
const figure = 'flex h-5 items-center font-mono text-sm font-medium text-ink';

export const tradeHistoryStats = tv({
  slots: {
    root: 'flex shrink-0 gap-8 whitespace-nowrap max-md:gap-4',
    stat: 'flex flex-col gap-0.5',
    label: 'text-xs text-muted',
    loaded: `${figure} gap-1.5`,
    loadedCount: 'min-w-[7ch]',
    total: `${figure} min-w-[10ch]`,
    time: `${figure} min-w-[7ch]`,
    // Always takes its space, so the figures don't move when it appears
    spinner:
      'size-2.5 animate-spin rounded-full border-2 border-line border-t-accent motion-reduce:animate-none',
    placeholder: 'h-3 w-full skeleton rounded',
  },
  variants: {
    isLoading: { true: {}, false: { spinner: 'invisible' } },
  },
});
