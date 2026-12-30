import { mapOrderBook } from '../order-book-mapper';

describe('mapOrderBook', () => {
  it('addsUpQuantitiesOfEachSide_andTurnsTheTimeIntoMilliseconds', () => {
    const book = mapOrderBook({
      symbol: 'BTC/USD',
      bids: [
        { price: 42150, qty: 2.5 },
        { price: 42140, qty: 1.5 },
      ],
      asks: [
        { price: 42160, qty: 1 },
        { price: 42170, qty: 2 },
      ],
      checksum: 123456,
      timestamp: '2025-12-03T00:00:00.000Z',
    });

    expect(book).toEqual({
      symbol: 'BTC/USD',
      bids: [
        { price: 42150, quantity: 2.5, total: 2.5 },
        { price: 42140, quantity: 1.5, total: 4 },
      ],
      asks: [
        { price: 42160, quantity: 1, total: 1 },
        { price: 42170, quantity: 2, total: 3 },
      ],
      checksum: 123456,
      timestamp: Date.UTC(2025, 11, 3),
    });
  });
});
