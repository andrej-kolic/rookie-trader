import { tv } from 'tailwind-variants';
import { caption } from '../Caption';

export const tradeHistoryTable = tv({
  slots: {
    // Columns keep their width while rows load. A narrow screen scrolls
    // sideways.
    table: 'w-full min-w-[710px] table-fixed',
    headRow: 'bg-surface',
    headCell: `${caption} px-4 pt-3 pb-1.5 text-left whitespace-nowrap`,
    cell: 'truncate px-4 py-0 font-mono text-[0.8125rem]',
  },
  variants: {
    // Numbers line up on the right
    numeric: { true: { headCell: 'text-right', cell: 'text-right' } },
    highlighted: { true: { cell: 'bg-primary/20' } },
    side: {
      buy: { cell: 'text-rise capitalize' },
      sell: { cell: 'text-fall capitalize' },
    },
  },
});
