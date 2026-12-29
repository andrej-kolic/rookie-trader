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
    render(<TradeHistoryTable rowCount={10_000} getRow={read} />, {
      // The test browser has no layout, so the sizes are given here
      wrapper: ({ children }) => (
        <VirtuosoMockContext.Provider
          value={{ viewportHeight: 300, itemHeight: 30 }}
        >
          {children}
        </VirtuosoMockContext.Provider>
      ),
    });

    expect(screen.getByText('time 0')).toBeTruthy();
    expect(screen.queryByText('time 100')).toBeNull();
    expect(Math.max(...read.mock.calls.map(([index]) => index))).toBeLessThan(
      100,
    );
  });
});
