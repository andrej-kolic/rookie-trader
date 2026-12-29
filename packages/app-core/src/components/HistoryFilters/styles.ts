import { tv } from 'tailwind-variants';
import { caption } from '@repo/ui';

export const historyFilters = tv({
  slots: {
    root: 'flex flex-wrap items-end gap-4 rounded-lg border border-border bg-surface px-4 py-3',
    field: 'flex flex-col gap-1.5',
    label: caption,
    input:
      'h-9 rounded-md border border-border bg-void px-3 text-sm text-ink transition-[border-color] duration-150 outline-none focus:border-accent',
    jump: 'flex items-end gap-2',
    error: 'self-center text-sm text-danger',
  },
});
