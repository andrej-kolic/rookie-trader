import { tv } from 'tailwind-variants';
import { caption } from '@repo/ui';

export const historyFilters = tv({
  slots: {
    root: 'flex flex-wrap items-end gap-4 rounded-lg border border-border bg-surface px-4 py-3',
    field: 'flex flex-col gap-1.5',
    // The padding equals the corner radius of the fields (`rounded-md`), so the
    // text starts where the straight part of the field's top edge does.
    label: [caption, 'pl-(--radius-md)'],
    input:
      'h-9 rounded-md border border-border bg-void px-3 text-sm text-ink transition-[border-color] duration-150 outline-none focus:border-primary',
    /** Two fields shown as one box, with a line between them. */
    pair: 'flex items-end',
    jump: 'flex flex-wrap items-end gap-2',
    // The browser draws its own arrow at the very edge and ignores the padding.
    arrow:
      'pointer-events-none absolute top-1/2 right-3 size-4 -translate-y-1/2 text-ink',
    // The transparent border makes the filled area as tall as the dark area of
    // the fields. Without it the button looks taller than they do.
    jumpButton: 'h-9 border border-transparent bg-clip-padding',
    error: 'self-center text-sm text-danger',
  },
  variants: {
    joined: {
      left: { input: 'relative rounded-r-none focus:z-10' },
      right: { input: 'relative -ml-px rounded-l-none focus:z-10' },
    },
  },
});
