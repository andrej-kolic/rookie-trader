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

describe('TradeHistoryTable', () => {
  it('readsAndDrawsOnlyRowsOnScreen_whenThereAreThousands', () => {
    const read = jest.fn(getRow);
    const onLastRowChange = jest.fn();
    render(
      <TradeHistoryTable
        rowCount={10_000}
        getRow={read}
        onLastRowChange={onLastRowChange}
      />,
      {
        // The test browser has no layout, so the sizes are given here
        wrapper: ({ children }) => (
          <VirtuosoMockContext.Provider
            value={{ viewportHeight: 300, itemHeight: 29 }}
          >
            {children}
          </VirtuosoMockContext.Provider>
        ),
      },
    );

    const firstRow = screen.getByText('time 0').closest('tr');
    expect(firstRow?.cells[0]?.textContent).toBe('1');
    expect(screen.queryByText('time 100')).toBeNull();
    expect(Math.max(...read.mock.calls.map(([index]) => index))).toBeLessThan(
      100,
    );
    // 300 pixels show 10 full rows of 29 pixels and part of row 11
    expect(onLastRowChange).toHaveBeenLastCalledWith(10);
  });
});
