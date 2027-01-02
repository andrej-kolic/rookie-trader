import React, { useLayoutEffect, useRef, useState } from 'react';
import { TableVirtuoso, type TableVirtuosoHandle } from 'react-virtuoso';
import { tradeHistoryTable } from './styles';

// Set here, not by the text, because the text height changes when the font
// loads.
// Many thousands of rows would then turn a small difference into a wrong scroll
// position, and the last rows could not be reached.
const ROW_HEIGHT = 29;
// The list needs row positions above 0, but row numbers can be negative.
const POSITION_OFFSET = 1_000_000;
// Rows this far outside the screen are drawn too, so fast scrolling shows no
// gaps.
const EXTRA_PIXELS = 600;
const ROWS_ABOVE_HIGHLIGHTED = 3;
const rowStyle = { height: ROW_HEIGHT };

export interface TradeHistoryRow {
  id: number;
  side: 'buy' | 'sell';
  price: string;
  amount: string;
  type: string;
  time: string;
}

export interface TradeHistoryTableProps {
  /**
   * The number of the first row, usually 1. Lower it by 50 when 50 rows are
   * added at the start: the rows on the screen then keep their numbers and
   * their place. Raise it when rows at the start are removed.
   */
  firstRow: number;
  rowCount: number;
  /**
   * Called only for rows on or near the screen, so rows can be formatted here.
   * Return null for a row that is still loading: it is shown as "…".
   */
  getRow: (rowNumber: number) => TradeHistoryRow | null;
  /** The table opens at this row, with three earlier rows above it. */
  highlightedRow?: number;
  /**
   * Called with the numbers of the first and last drawn row, also while
   * scrolling.
   */
  onDrawnRowsChange?: (first: number, last: number) => void;
}

/**
 * Lists trades and draws only the rows on the screen, so it stays fast with
 * many thousands of them. It fills the height of its parent, which must have
 * one.
 */
export function TradeHistoryTable({
  firstRow,
  rowCount,
  getRow,
  highlightedRow,
  onDrawnRowsChange,
}: TradeHistoryTableProps): React.JSX.Element {
  const s = tradeHistoryTable();
  const openingRow =
    highlightedRow === undefined
      ? firstRow
      : Math.max(firstRow, highlightedRow - ROWS_ABOVE_HIGHLIGHTED);
  const table = useRef<TableVirtuosoHandle>(null);
  // The row at the top of the screen. It is 5.5 when half of row 5 is hidden.
  const topRow = useRef(openingRow);
  const previousFirstRow = useRef(firstRow);
  const [openingPosition] = useState(() =>
    createPosition(openingRow - firstRow),
  );

  // react-virtuoso 4.17.0 scrolls to the opening position after four frames,
  // and repeats that for 150 ms. When 7,000 of 10,000 rows above are removed
  // meanwhile, the old position is past the end, and the table shows its last
  // rows. The library reads the position object at each scroll, so the first
  // line corrects a scroll that is still to come, and `scrollToIndex` replaces
  // one that is being repeated.
  useLayoutEffect(() => {
    if (firstRow > previousFirstRow.current) {
      openingPosition.set(openingRow - firstRow);
      const position = Math.max(0, topRow.current - firstRow);
      const index = Math.floor(position);
      table.current?.scrollToIndex({
        index,
        offset: (position - index) * ROW_HEIGHT,
      });
    }
    previousFirstRow.current = firstRow;
  }, [firstRow, openingRow, openingPosition]);

  return (
    <TableVirtuoso
      ref={table}
      className="h-full"
      onScroll={({ currentTarget }) => {
        topRow.current = firstRow + currentTarget.scrollTop / ROW_HEIGHT;
      }}
      firstItemIndex={POSITION_OFFSET + firstRow}
      totalCount={rowCount}
      // Not `fixedItemHeight`: with it, react-virtuoso 4.17.0 crashes when rows
      // are added at the start.
      defaultItemHeight={ROW_HEIGHT}
      increaseViewportBy={EXTRA_PIXELS}
      initialTopMostItemIndex={openingPosition.location}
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
        const highlighted = rowNumber === highlightedRow;
        return (
          <>
            <td
              style={rowStyle}
              className={s.cell({
                numeric: true,
                highlighted,
                className: 'text-dim',
              })}
              aria-current={highlighted || undefined}
            >
              {rowNumber.toLocaleString()}
            </td>
            <td className={s.cell({ highlighted, side: row?.side })}>
              {row?.side ?? '…'}
            </td>
            <td className={s.cell({ highlighted, numeric: true })}>
              {row?.price}
            </td>
            <td className={s.cell({ highlighted, numeric: true })}>
              {row?.amount}
            </td>
            <td className={s.cell({ highlighted, className: 'capitalize' })}>
              {row?.type}
            </td>
            <td className={s.cell({ highlighted })}>{row?.time}</td>
          </>
        );
      }}
    />
  );
}

/** A position in the list that can change after the list received it. */
function createPosition(index: number) {
  const location = { index, align: 'start' as const };
  return {
    // For an object with index 0, the library scrolls without need and draws
    // the rows later. With a plain 0 it doesn't.
    location: index === 0 ? 0 : location,
    set: (newIndex: number) => {
      location.index = newIndex;
    },
  };
}

// Defined outside the component: a new one on every render would rebuild the
// table.
function Table(props: React.ComponentProps<'table'>) {
  return <table {...props} className={tradeHistoryTable().table()} />;
}
