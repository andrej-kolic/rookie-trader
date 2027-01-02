import { tv } from 'tailwind-variants';

/** Fills the window on desktop, a stack on phones, where the page scrolls */
export const tradePage = tv({
  slots: {
    root: 'grid min-h-0 grid-cols-1 grid-rows-[auto_1fr_auto] gap-4 max-md:flex max-md:flex-1 max-md:flex-col',
    header: 'min-w-0 overflow-visible',
    main: 'grid min-h-0 grid-cols-[minmax(0,35%)_minmax(0,65%)] gap-4 overflow-hidden max-md:flex max-md:flex-1 max-md:flex-col max-md:overflow-visible',
    panel:
      'flex min-h-0 min-w-0 flex-col overflow-hidden max-md:min-h-[400px] max-md:overflow-visible',
  },
});
