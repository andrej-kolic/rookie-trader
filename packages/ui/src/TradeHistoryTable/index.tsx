import React from 'react';
import { TableVirtuoso } from 'react-virtuoso';
import { tradeHistoryTable } from './styles';

// Set here, not by the text, because the text height changes when the font loads.
// Many thousands of rows would then turn a small difference into a wrong scroll
// position, and the last rows could not be reached.
const ROW_HEIGHT = 29;
// The list needs row positions above 0, but row numbers can be negative.
const POSITION_OFFSET = 1_000_000;
const rowStyle = { height: ROW_HEIGHT };

export type TradeHistoryRow = {
  id: number;
  side: 'buy' | 'sell';
  price: string;
  amount: string;
  type: string;
  time: string;
};

export type TradeHistoryTableProps = {
  /**
   * The number of the first row, usually 1. Lower it by 50 when 50 rows are added
   * at the start: the rows on the screen then keep their numbers and their place.
   */
  firstRow: number;
  rowCount: number;
  /** Called only for rows on the screen, so rows can be formatted here. */
  getRow: (rowNumber: number) => TradeHistoryRow;
  /** Called with the numbers of the first and last drawn row, also while scrolling. */
  onDrawnRowsChange?: (first: number, last: number) => void;
};

/**
 * Lists trades and draws only the rows on the screen, so it stays fast with many
 * thousands of them. It fills the height of its parent, which must have one.
 */
export function TradeHistoryTable({
  firstRow,
  rowCount,
  getRow,
  onDrawnRowsChange,
}: TradeHistoryTableProps): React.JSX.Element {
  const s = tradeHistoryTable();
  return (
    <TableVirtuoso
      className="h-full"
      firstItemIndex={POSITION_OFFSET + firstRow}
      totalCount={rowCount}
      // Not `fixedItemHeight`: with it, react-virtuoso 4.17.0 crashes when rows are
      // added at the start.
      defaultItemHeight={ROW_HEIGHT}
      components={{ Table }}
      rangeChanged={({ startIndex, endIndex }) => {
        onDrawnRowsChange?.(
          startIndex - POSITION_OFFSET,
          endIndex - POSITION_OFFSET,
        );
      }}
      fixedHeaderContent={() => (
        <tr className={s.headRow()}>
          <th className={s.headCell({ numeric: true, className: 'w-[90px]' })}>
            #
          </th>
          <th className={s.headCell()}>Side</th>
          <th className={s.headCell({ numeric: true })}>Price</th>
          <th className={s.headCell({ numeric: true })}>Amount</th>
          <th className={s.headCell()}>Type</th>
          <th className={s.headCell({ className: 'w-[230px]' })}>Time (UTC)</th>
        </tr>
      )}
      itemContent={(position) => {
        const rowNumber = position - POSITION_OFFSET;
        const row = getRow(rowNumber);
        return (
          <>
            <td
              style={rowStyle}
              className={s.cell({ numeric: true, className: 'text-dim' })}
            >
              {rowNumber.toLocaleString()}
            </td>
            <td className={s.cell({ side: row.side })}>{row.side}</td>
            <td className={s.cell({ numeric: true })}>{row.price}</td>
            <td className={s.cell({ numeric: true })}>{row.amount}</td>
            <td className={s.cell({ className: 'capitalize' })}>{row.type}</td>
            <td className={s.cell()}>{row.time}</td>
          </>
        );
      }}
    />
  );
}

// Defined outside the component: a new one on every render would rebuild the table.
function Table(props: React.ComponentProps<'table'>) {
  return <table {...props} className={tradeHistoryTable().table()} />;
}
