import { tv } from 'tailwind-variants';
import { caption } from '../Caption';

export const tradeHistoryTable = tv({
  slots: {
    // Columns keep their width while rows load. A narrow screen scrolls sideways.
    table: 'w-full min-w-[620px] table-fixed',
    headRow: 'bg-surface',
    headCell: `${caption} px-4 pt-3 pb-1.5 text-left whitespace-nowrap`,
    cell: 'truncate px-4 py-1.5 font-mono text-[0.8125rem]',
  },
  variants: {
    // Numbers line up on the right
    numeric: { true: { headCell: 'text-right', cell: 'text-right' } },
    side: {
      buy: { cell: 'text-rise capitalize' },
      sell: { cell: 'text-fall capitalize' },
    },
  },
});
