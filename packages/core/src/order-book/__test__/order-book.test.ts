import {
  formatSpreadPercentage,
  getBestAsk,
  getBestBid,
  getMidPrice,
  getSpread,
  getSpreadPercentage,
  getTotalAskVolume,
  getTotalBidVolume,
  getVolumeImbalance,
  isEmpty,
  isValid,
  type OrderBook,
  withQuantity,
} from '../order-book';

/**
 * Helper function to create test order book
 */
function createTestOrderBook(overrides?: Partial<OrderBook>): OrderBook {
  const defaultBids = [
    { price: 42150, quantity: 2.5, total: 0 },
    { price: 42140, quantity: 1.2, total: 0 },
    { price: 42130, quantity: 3.1, total: 0 },
  ];

  const defaultAsks = [
    { price: 42160, quantity: 1.8, total: 0 },
    { price: 42170, quantity: 2.1, total: 0 },
    { price: 42180, quantity: 0.9, total: 0 },
  ];

  return {
    symbol: 'BTC/USD',
    bids: defaultBids,
    asks: defaultAsks,
    timestamp: Date.UTC(2025, 11, 3),
    checksum: 123456,
    ...overrides,
  };
}

describe('OrderBookLevel', () => {
  test('detects empty level (zero quantity)', () => {
    const emptyLevel = { price: 42150, quantity: 0, total: 0 };
    const nonEmptyLevel = { price: 42150, quantity: 2.5, total: 0 };

    expect(isEmpty(emptyLevel)).toBe(true);
    expect(isEmpty(nonEmptyLevel)).toBe(false);
  });

  test('creates new level with updated quantity', () => {
    const original = { price: 42150, quantity: 2.5, total: 10 };
    const updated = withQuantity(original, 3.0);

    expect(updated.price).toBe(42150);
    expect(updated.quantity).toBe(3.0);
    expect(updated.total).toBe(10); // Total unchanged
    expect(original.quantity).toBe(2.5); // Original unchanged
  });
});

describe('OrderBook', () => {
  test('returns best bid (highest price)', () => {
    const book = createTestOrderBook();
    const bestBid = getBestBid(book);

    expect(bestBid).not.toBeNull();
    expect(bestBid?.price).toBe(42150);
    expect(bestBid?.quantity).toBe(2.5);
  });

  test('returns best ask (lowest price)', () => {
    const book = createTestOrderBook();
    const bestAsk = getBestAsk(book);

    expect(bestAsk).not.toBeNull();
    expect(bestAsk?.price).toBe(42160);
    expect(bestAsk?.quantity).toBe(1.8);
  });

  test('returns null for best bid when no bids', () => {
    const book = createTestOrderBook({ bids: [] });
    expect(getBestBid(book)).toBeNull();
  });

  test('returns null for best ask when no asks', () => {
    const book = createTestOrderBook({ asks: [] });
    expect(getBestAsk(book)).toBeNull();
  });

  test('calculates spread correctly', () => {
    const book = createTestOrderBook();
    // Spread = 42160 - 42150 = 10
    expect(getSpread(book)).toBe(10);
  });

  test('returns zero spread when no bids or asks', () => {
    const emptyBook = createTestOrderBook({ bids: [], asks: [] });
    expect(getSpread(emptyBook)).toBe(0);
  });

  test('calculates spread percentage correctly', () => {
    const book = createTestOrderBook();
    // Mid price = (42150 + 42160) / 2 = 42155
    // Spread % = (10 / 42155) * 100 ≈ 0.0237%
    const spreadPct = getSpreadPercentage(book);
    expect(spreadPct).toBeCloseTo(0.0237, 4);
  });

  test('formats spread percentage with % symbol', () => {
    const book = createTestOrderBook();
    const formatted = formatSpreadPercentage(book);
    expect(formatted).toMatch(/^\d+\.\d{4}%$/);
    expect(formatted).toContain('%');
  });

  test('calculates mid price correctly', () => {
    const book = createTestOrderBook();
    // Mid = (42150 + 42160) / 2 = 42155
    expect(getMidPrice(book)).toBe(42155);
  });

  test('returns zero mid price when no bids or asks', () => {
    const emptyBook = createTestOrderBook({ bids: [], asks: [] });
    expect(getMidPrice(emptyBook)).toBe(0);
  });

  test('calculates total bid volume', () => {
    const book = createTestOrderBook();
    // 2.5 + 1.2 + 3.1 = 6.8
    expect(getTotalBidVolume(book)).toBeCloseTo(6.8, 10);
  });

  test('calculates total ask volume', () => {
    const book = createTestOrderBook();
    // 1.8 + 2.1 + 0.9 = 4.8
    expect(getTotalAskVolume(book)).toBeCloseTo(4.8, 10);
  });

  test('calculates volume imbalance ratio', () => {
    const book = createTestOrderBook();
    // Bid volume: 6.8, Ask volume: 4.8
    // Imbalance: 6.8 / 4.8 ≈ 1.4167
    const imbalance = getVolumeImbalance(book);
    expect(imbalance).toBeCloseTo(1.4167, 4);
  });

  test('returns Infinity for imbalance when no asks', () => {
    const book = createTestOrderBook({ asks: [] });
    expect(getVolumeImbalance(book)).toBe(Infinity);
  });

  test('returns 1 for imbalance when both volumes are zero', () => {
    const book = createTestOrderBook({ bids: [], asks: [] });
    expect(getVolumeImbalance(book)).toBe(1);
  });

  test('validates order book has data', () => {
    const validBook = createTestOrderBook();
    const invalidBook1 = createTestOrderBook({ bids: [] });
    const invalidBook2 = createTestOrderBook({ asks: [] });
    const invalidBook3 = createTestOrderBook({ bids: [], asks: [] });

    expect(isValid(validBook)).toBe(true);
    expect(isValid(invalidBook1)).toBe(false);
    expect(isValid(invalidBook2)).toBe(false);
    expect(isValid(invalidBook3)).toBe(false);
  });
});
