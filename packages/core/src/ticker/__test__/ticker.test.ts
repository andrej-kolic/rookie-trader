import {
  formatChangePct,
  getMidPrice,
  getSpread,
  getSpreadPercentage,
  isNearHigh,
  isNearLow,
  isPriceFalling,
  isPriceRising,
  type Ticker,
} from '../ticker';

describe('Ticker', () => {
  const createTestTicker = (overrides?: Partial<Ticker>): Ticker => ({
    symbol: 'XBT/USD',
    last: 45000,
    bid: 44995,
    bidQty: 1.5,
    ask: 45005,
    askQty: 2.3,
    high24h: 46500,
    low24h: 44000,
    volume24h: 1234.56,
    vwap: 45200,
    change24h: 1000,
    changePct24h: 2.27,
    timestamp: Date.UTC(2025, 11, 3, 10),
    ...overrides,
  });

  describe('getSpread', () => {
    it('should calculate spread correctly', () => {
      const ticker = createTestTicker();
      expect(getSpread(ticker)).toBe(10); // 45005 - 44995
    });
  });

  describe('getSpreadPercentage', () => {
    it('should calculate spread percentage correctly', () => {
      const ticker = createTestTicker();
      const spreadPct = getSpreadPercentage(ticker);
      expect(spreadPct).toBeCloseTo(0.0222, 4); // 10 / 45000 * 100
    });

    it('should return 0 when mid price is 0', () => {
      const ticker = createTestTicker({ bid: 0, ask: 0 });
      expect(getSpreadPercentage(ticker)).toBe(0);
    });
  });

  describe('getMidPrice', () => {
    it('should calculate mid price correctly', () => {
      const ticker = createTestTicker();
      expect(getMidPrice(ticker)).toBe(45000); // (44995 + 45005) / 2
    });
  });

  describe('isPriceRising', () => {
    it('should return true for positive change', () => {
      const ticker = createTestTicker();
      expect(isPriceRising(ticker)).toBe(true);
    });

    it('should return false for negative change', () => {
      const ticker = createTestTicker({ changePct24h: -1.5 });
      expect(isPriceRising(ticker)).toBe(false);
    });

    it('should return false for zero change', () => {
      const ticker = createTestTicker({ changePct24h: 0 });
      expect(isPriceRising(ticker)).toBe(false);
    });
  });

  describe('isPriceFalling', () => {
    it('should return false for positive change', () => {
      const ticker = createTestTicker();
      expect(isPriceFalling(ticker)).toBe(false);
    });

    it('should return true for negative change', () => {
      const ticker = createTestTicker({ changePct24h: -1.5 });
      expect(isPriceFalling(ticker)).toBe(true);
    });
  });

  describe('isNearHigh', () => {
    it('should return true when price is within 5% of high', () => {
      const ticker = createTestTicker({ last: 46400 });
      expect(isNearHigh(ticker)).toBe(true);
    });

    it('should return false when price is below 95% of high', () => {
      const ticker = createTestTicker({ last: 44000 });
      expect(isNearHigh(ticker)).toBe(false);
    });
  });

  describe('isNearLow', () => {
    it('should return true when price is within 5% of low', () => {
      const ticker = createTestTicker({ last: 44100 });
      expect(isNearLow(ticker)).toBe(true);
    });

    it('should return false when price is above 105% of low', () => {
      const ticker = createTestTicker({ last: 46500 });
      expect(isNearLow(ticker)).toBe(false);
    });
  });

  describe('formatChangePct', () => {
    it('should format positive change with plus sign', () => {
      const ticker = createTestTicker();
      expect(formatChangePct(ticker)).toBe('+2.27%');
    });

    it('should format negative change with minus sign', () => {
      const ticker = createTestTicker({ changePct24h: -1.5 });
      expect(formatChangePct(ticker)).toBe('-1.50%');
    });

    it('should format zero change with plus sign', () => {
      const ticker = createTestTicker({ changePct24h: 0 });
      expect(formatChangePct(ticker)).toBe('+0.00%');
    });
  });
});
