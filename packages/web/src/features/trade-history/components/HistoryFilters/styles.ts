import { tv } from 'tailwind-variants';
import { caption } from '@repo/ui';

export const historyFilters = tv({
  slots: {
    root: 'flex flex-wrap items-end gap-4 rounded-lg border border-border bg-surface px-4 py-3',
    field: 'flex flex-col gap-1.5',
    // The padding equals the corner radius of the fields (`rounded-md`), so the
    // text starts where the straight part of the field's top edge does.
    label: [caption, 'pl-(--radius-md)'],
    input: 'w-auto',
    /** Two fields shown as one box, with a line between them. */
    pair: 'flex items-end',
    jump: 'flex flex-wrap items-end gap-2',
    error: 'self-center text-sm text-danger',
  },
  variants: {
    joined: {
      left: { input: 'relative rounded-r-none focus-visible:z-10' },
      right: { input: 'relative -ml-px rounded-l-none focus-visible:z-10' },
    },
  },
});
