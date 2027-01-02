import { tv } from 'tailwind-variants';
import { caption } from '@repo/ui';

export const header = tv({
  slots: {
    root: 'flex items-center justify-between gap-2.5 max-md:flex-wrap',
    // On phones the links do not fit next to the logo, so they get their own
    // row
    start: 'flex items-center gap-6 max-md:contents',
    nav: 'flex items-center gap-4 max-md:order-last max-md:w-full',
    brand: 'flex cursor-pointer items-center justify-center gap-[4px]',
    logo: 'relative top-[2px] -left-[5px] w-[36px]',
    title: 'text-[28px] opacity-75',
    actions: 'flex items-center gap-3',
    auth: 'relative',
    help: 'relative',
    menu: 'absolute top-[calc(100%+8px)] right-0 z-100 min-w-[200px] rounded-lg border border-border bg-surface p-3 shadow-[0_4px_20px_var(--theme-shadow)]',
    menuTitle: `${caption} mb-3`,
    shortcuts:
      'flex min-w-[240px] flex-col gap-2 text-[13px] text-muted-foreground',
    shortcut: 'flex items-center justify-between gap-4',
    keys: 'flex gap-1',
    key: 'rounded border border-border px-1.5 font-sans text-[11px] leading-5 text-ink',
    menuLabel: 'mb-2.5 text-[13px] font-medium text-success',
    // Outlined, so that it stays quiet until hovered
    disconnect:
      'w-full border-destructive/40 dark:bg-transparent dark:hover:border-destructive dark:hover:bg-destructive/15',
    github: 'relative block h-auto w-8 text-ink opacity-75',
  },
});
