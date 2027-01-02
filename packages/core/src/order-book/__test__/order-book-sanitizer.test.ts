import type { OrderBookLevel } from '../order-book';
import { removeCrossedOrders } from '../order-book-sanitizer';

describe('order-book-sanitizer', () => {
  describe('removeCrossedOrders', () => {
    it('should not modify non-crossed orders', () => {
      const bids = [
        { price: 100, quantity: 1.0, total: 0 },
        { price: 99, quantity: 2.0, total: 0 },
        { price: 98, quantity: 1.5, total: 0 },
      ];

      const asks = [
        { price: 101, quantity: 1.0, total: 0 },
        { price: 102, quantity: 2.0, total: 0 },
        { price: 103, quantity: 1.5, total: 0 },
      ];

      const result = removeCrossedOrders(bids, asks);

      expect(result.sanitizedBids).toEqual(bids);
      expect(result.sanitizedAsks).toEqual(asks);
      expect(result.removedBids).toBe(0);
      expect(result.removedAsks).toBe(0);
    });

    it('should remove crossed bids when best bid >= best ask', () => {
      const bids = [
        { price: 102, quantity: 1.0, total: 0 }, // Crossed - above best ask
        { price: 101, quantity: 2.0, total: 0 }, // Crossed - above best ask
        { price: 100, quantity: 1.5, total: 0 }, // Crossed - equal to best ask
        { price: 99, quantity: 1.0, total: 0 }, // Valid
        { price: 98, quantity: 2.0, total: 0 }, // Valid
      ];

      const asks = [
        { price: 100, quantity: 1.0, total: 0 }, // Best ask - also needs removal (crosses with bids)
        { price: 101, quantity: 2.0, total: 0 }, // Also crossed
        { price: 102, quantity: 1.5, total: 0 }, // Also crossed
      ];

      const result = removeCrossedOrders(bids, asks);

      expect(result.sanitizedBids).toHaveLength(2);
      expect(result.sanitizedBids.at(0)?.price).toBe(99);
      expect(result.sanitizedBids.at(1)?.price).toBe(98);
      expect(result.sanitizedAsks).toHaveLength(0); // All asks removed (all <= max bid)
      expect(result.removedBids).toBe(3);
      expect(result.removedAsks).toBe(3);
    });

    it('should remove crossed asks when best bid >= best ask', () => {
      const bids = [
        { price: 102, quantity: 1.0, total: 0 }, // Best bid - also needs removal (crosses with asks)
        { price: 101, quantity: 2.0, total: 0 }, // Also crossed
        { price: 100, quantity: 1.5, total: 0 }, // Also crossed
      ];

      const asks = [
        { price: 98, quantity: 1.0, total: 0 }, // Crossed - below best bid
        { price: 99, quantity: 2.0, total: 0 }, // Crossed - below best bid
        { price: 102, quantity: 1.5, total: 0 }, // Crossed - equal to best bid
        { price: 103, quantity: 1.0, total: 0 }, // Valid
        { price: 104, quantity: 2.0, total: 0 }, // Valid
      ];

      const result = removeCrossedOrders(bids, asks);

      expect(result.sanitizedBids).toHaveLength(0); // All bids removed (all >= min ask)
      expect(result.sanitizedAsks).toHaveLength(2);
      expect(result.sanitizedAsks.at(0)?.price).toBe(103);
      expect(result.sanitizedAsks.at(1)?.price).toBe(104);
      expect(result.removedBids).toBe(3);
      expect(result.removedAsks).toBe(3);
    });

    it('should remove from both sides when deeply crossed', () => {
      const bids = [
        { price: 105, quantity: 1.0, total: 0 }, // Crossed
        { price: 104, quantity: 2.0, total: 0 }, // Crossed
        { price: 103, quantity: 1.5, total: 0 }, // Crossed
        { price: 99, quantity: 1.0, total: 0 }, // Valid
      ];

      const asks = [
        { price: 100, quantity: 1.0, total: 0 }, // Crossed
        { price: 101, quantity: 2.0, total: 0 }, // Crossed
        { price: 106, quantity: 1.5, total: 0 }, // Valid
      ];

      const result = removeCrossedOrders(bids, asks);

      expect(result.sanitizedBids).toHaveLength(1);
      expect(result.sanitizedBids.at(0)?.price).toBe(99);
      expect(result.sanitizedAsks).toHaveLength(1);
      expect(result.sanitizedAsks.at(0)?.price).toBe(106);
      expect(result.removedBids).toBe(3);
      expect(result.removedAsks).toBe(2);
    });

    it('should handle empty bids', () => {
      const bids: OrderBookLevel[] = [];
      const asks = [{ price: 100, quantity: 1.0, total: 0 }];

      const result = removeCrossedOrders(bids, asks);

      expect(result.sanitizedBids).toEqual([]);
      expect(result.sanitizedAsks).toEqual(asks);
      expect(result.removedBids).toBe(0);
      expect(result.removedAsks).toBe(0);
    });

    it('should handle empty asks', () => {
      const bids = [{ price: 100, quantity: 1.0, total: 0 }];
      const asks: OrderBookLevel[] = [];

      const result = removeCrossedOrders(bids, asks);

      expect(result.sanitizedBids).toEqual(bids);
      expect(result.sanitizedAsks).toEqual([]);
      expect(result.removedBids).toBe(0);
      expect(result.removedAsks).toBe(0);
    });

    it('should handle both empty', () => {
      const bids: OrderBookLevel[] = [];
      const asks: OrderBookLevel[] = [];

      const result = removeCrossedOrders(bids, asks);

      expect(result.sanitizedBids).toEqual([]);
      expect(result.sanitizedAsks).toEqual([]);
      expect(result.removedBids).toBe(0);
      expect(result.removedAsks).toBe(0);
    });

    it('should handle exactly touching orders (best bid = best ask)', () => {
      const bids = [
        { price: 100, quantity: 1.0, total: 0 },
        { price: 99, quantity: 2.0, total: 0 },
      ];

      const asks = [
        { price: 100, quantity: 1.0, total: 0 },
        { price: 101, quantity: 2.0, total: 0 },
      ];

      const result = removeCrossedOrders(bids, asks);

      // Both at 100 should be removed
      expect(result.sanitizedBids).toHaveLength(1);
      expect(result.sanitizedBids.at(0)?.price).toBe(99);
      expect(result.sanitizedAsks).toHaveLength(1);
      expect(result.sanitizedAsks.at(0)?.price).toBe(101);
      expect(result.removedBids).toBe(1);
      expect(result.removedAsks).toBe(1);
    });

    it('should preserve order after removing crossed levels', () => {
      const bids = [
        { price: 103, quantity: 1.0, total: 0 }, // Crossed
        { price: 99, quantity: 2.0, total: 0 }, // Valid
        { price: 98, quantity: 1.5, total: 0 }, // Valid
      ];

      const asks = [
        { price: 101, quantity: 1.0, total: 0 }, // Best ask
        { price: 102, quantity: 2.0, total: 0 },
      ];

      const result = removeCrossedOrders(bids, asks);

      // Should maintain descending order for bids
      expect(result.sanitizedBids).toHaveLength(2);
      expect(result.sanitizedBids.at(0)?.price).toBe(99);
      expect(result.sanitizedBids.at(1)?.price).toBe(98);
      expect(result.sanitizedBids.at(0)?.price).toBeGreaterThan(
        result.sanitizedBids.at(1)?.price ?? 0,
      );
    });
  });
});
