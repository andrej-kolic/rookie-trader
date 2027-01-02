import { tv } from 'tailwind-variants';
import { cardHeader } from '@repo/ui';

export const tradeHistory = tv({
  slots: {
    // On phones the page itself scrolls, so the table needs its own height
    root: 'flex min-h-0 flex-1 flex-col overflow-hidden rounded-lg border border-border bg-surface max-md:h-[70vh] max-md:flex-none',
    header: `${cardHeader} gap-x-8 gap-y-1 text-sm text-muted-foreground max-md:flex-wrap max-md:py-2`,
    // On phones it always has its own line, so the table doesn't move when
    // "Loading…" appears or goes away
    status: 'ml-auto max-md:ml-0 max-md:basis-full',
    error: 'text-danger',
    content: 'min-h-0 flex-1',
    message: 'px-4 py-8 text-center text-sm text-dim',
  },
  variants: {
    // The error and its button take the line instead
    hasError: { true: {}, false: { status: 'max-md:min-h-5' } },
  },
});

// The widths hold the longest usual value: `500,000`, `17,358,731` and
// `21.30 s`.
const figure = 'flex h-5 items-center font-mono text-sm font-medium text-ink';

export const tradeHistoryStats = tv({
  slots: {
    root: 'flex shrink-0 gap-8 whitespace-nowrap max-md:gap-4',
    stat: 'flex flex-col gap-0.5',
    label: 'text-xs text-muted-foreground',
    loaded: `${figure} min-w-[7ch]`,
    total: `${figure} min-w-[10ch]`,
    time: `${figure} min-w-[7ch]`,
    placeholder: 'h-3 w-full skeleton rounded',
  },
});
