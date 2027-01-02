import {
  canOpenPosition,
  formatCost,
  formatPrice,
  formatQuantity,
  formatShortQuantity,
  getMarginRequirement,
  getSymbol,
  hasMargin,
  isCancelOnly,
  isMarketOrderAllowed,
  isTradeable,
  type TradingPair,
  validateOrderCost,
  validateOrderSize,
} from '../trading-pair';

describe('TradingPair', () => {
  const createTestPair = (overrides?: Partial<TradingPair>): TradingPair => ({
    symbol: 'BTC/USD',
    base: 'BTC',
    quote: 'USD',
    status: 'online',
    qtyMin: 0.00005,
    costMin: 0.5,
    qtyIncrement: 0.00000001,
    priceIncrement: 0.1,
    qtyPrecision: 8,
    pricePrecision: 1,
    costPrecision: 5,
    marginable: true,
    marginInitial: 0.02,
    longPositionLimit: 300,
    shortPositionLimit: 240,
    hasIndex: true,
    ...overrides,
  });

  describe('isTradeable', () => {
    it('should return true for online status', () => {
      const pair = createTestPair();
      expect(isTradeable(pair)).toBe(true);
    });

    it('should return false for cancel_only status', () => {
      const pair = createTestPair({ status: 'cancel_only' });
      expect(isTradeable(pair)).toBe(false);
    });
  });

  describe('isMarketOrderAllowed', () => {
    it('should return true for online status', () => {
      const pair = createTestPair();
      expect(isMarketOrderAllowed(pair)).toBe(true);
    });

    it('should return false for limit_only status', () => {
      const pair = createTestPair({ status: 'limit_only' });
      expect(isMarketOrderAllowed(pair)).toBe(false);
    });
  });

  describe('canOpenPosition', () => {
    it('should return true for online status', () => {
      const pair = createTestPair();
      expect(canOpenPosition(pair)).toBe(true);
    });

    it('should return false for reduce_only status', () => {
      const pair = createTestPair({ status: 'reduce_only' });
      expect(canOpenPosition(pair)).toBe(false);
    });
  });

  describe('isCancelOnly', () => {
    it('should return false for online status', () => {
      const pair = createTestPair();
      expect(isCancelOnly(pair)).toBe(false);
    });

    it('should return true for cancel_only status', () => {
      const pair = createTestPair({ status: 'cancel_only' });
      expect(isCancelOnly(pair)).toBe(true);
    });
  });

  describe('validateOrderSize', () => {
    it('should pass validation for valid volume', () => {
      const pair = createTestPair();
      const result = validateOrderSize(pair, 0.001);
      expect(result.valid).toBe(true);
      expect(result.error).toBeUndefined();
    });

    it('should fail validation for volume below minimum', () => {
      const pair = createTestPair();
      const result = validateOrderSize(pair, 0.00001);
      expect(result.valid).toBe(false);
      expect(result.error).toContain('Minimum order size');
    });
  });

  describe('validateOrderCost', () => {
    it('should pass validation for valid cost', () => {
      const pair = createTestPair();
      const result = validateOrderCost(pair, 10);
      expect(result.valid).toBe(true);
      expect(result.error).toBeUndefined();
    });

    it('should fail validation for cost below minimum', () => {
      const pair = createTestPair();
      const result = validateOrderCost(pair, 0.1);
      expect(result.valid).toBe(false);
      expect(result.error).toContain('Minimum order cost');
    });
  });

  describe('formatting', () => {
    it('should format price with correct precision', () => {
      const pair = createTestPair();
      expect(formatPrice(pair, 12345.6789)).toBe('12345.7');
    });

    it('should format quantity with correct precision', () => {
      const pair = createTestPair();
      expect(formatQuantity(pair, 1.23456789)).toBe('1.23456789');
    });

    it('should format cost with correct precision', () => {
      const pair = createTestPair();
      expect(formatCost(pair, 123.456789)).toBe('123.45679');
    });
  });

  describe('formatShortQuantity', () => {
    it.each([
      // From 100 up: at most 2 decimals
      [1234.56, 8, '1,234.56'],
      [1234.56, 4, '1,234.56'],
      [1234.56, 2, '1,234.56'],
      [150.123456, 8, '150.12'],
      // From 1 up: at most 4 decimals
      [12.3456789, 8, '12.3457'],
      [12.3456789, 4, '12.3457'],
      [12.3456789, 2, '12.35'],
      // Below 1: all the pair's decimals
      [0.123456789, 8, '0.12345679'],
      [0.123456789, 4, '0.1235'],
      [0.00012345, 8, '0.00012345'],
      // Without zeros at the end
      [1234.5, 4, '1,234.5'],
      [1.5, 8, '1.5'],
      [2, 8, '2'],
    ])('formats_%d_withPrecision%i_as_%s', (quantity, qtyPrecision, text) => {
      const pair = createTestPair({ qtyPrecision });
      expect(formatShortQuantity(pair, quantity)).toBe(text);
    });
  });

  describe('getSymbol', () => {
    it('should return symbol from getSymbol', () => {
      const pair = createTestPair();
      expect(getSymbol(pair)).toBe('BTC/USD');
    });
  });

  describe('margin', () => {
    it('should check if margin is available', () => {
      const pair = createTestPair();
      expect(hasMargin(pair)).toBe(true);
    });

    it('should return margin requirement', () => {
      const pair = createTestPair();
      expect(getMarginRequirement(pair)).toBe(0.02);
    });

    it('should return null when no margin requirement', () => {
      const pair = createTestPair({
        marginable: false,
        marginInitial: undefined,
      });
      expect(getMarginRequirement(pair)).toBe(null);
    });
  });
});
