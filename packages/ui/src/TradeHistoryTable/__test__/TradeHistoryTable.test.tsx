import React from 'react';
import { render, screen } from '@testing-library/react';
import { VirtuosoMockContext } from 'react-virtuoso';
import { TradeHistoryTable, type TradeHistoryRow } from '..';

const getRow = (index: number): TradeHistoryRow => ({
  id: index,
  time: `time ${index}`,
  side: 'buy',
  type: 'limit',
  price: '1.0',
  amount: '2.0',
});

// The test browser has no layout, so the sizes are given here. 300 pixels show 10
// full rows of 29 pixels and part of row 11.
const wrapper = ({ children }: React.PropsWithChildren) => (
  <VirtuosoMockContext.Provider value={{ viewportHeight: 300, itemHeight: 29 }}>
    {children}
  </VirtuosoMockContext.Provider>
);

const numberOf = (time: string) =>
  screen.getByText(time).closest('tr')?.cells[0]?.textContent;

describe('TradeHistoryTable', () => {
  it('readsAndDrawsOnlyRowsOnScreen_whenThereAreThousands', () => {
    const read = jest.fn(getRow);
    const onDrawnRowsChange = jest.fn();
    render(
      <TradeHistoryTable
        firstRow={1}
        rowCount={10_000}
        getRow={read}
        onDrawnRowsChange={onDrawnRowsChange}
      />,
      { wrapper },
    );

    expect(numberOf('time 1')).toBe('1');
    expect(screen.queryByText('time 100')).toBeNull();
    expect(Math.max(...read.mock.calls.map(([row]) => row))).toBeLessThan(100);
    expect(onDrawnRowsChange).toHaveBeenLastCalledWith(1, 11);
  });

  it('numbersRowsFromTheFirstOne_whenItIsNegative', () => {
    const onDrawnRowsChange = jest.fn();
    render(
      <TradeHistoryTable
        firstRow={-2}
        rowCount={10_000}
        getRow={getRow}
        onDrawnRowsChange={onDrawnRowsChange}
      />,
      { wrapper },
    );

    expect(numberOf('time -2')).toBe('-2');
    expect(numberOf('time 0')).toBe('0');
    expect(onDrawnRowsChange).toHaveBeenLastCalledWith(-2, 8);
  });
});
