import { Subject } from 'rxjs';
import * as Kraken from 'ts-kraken';
import type { OrderBook } from '../order-book';
import { watchOrderBook } from '../order-book-stream';

// One socket carries the messages of every subscribed market, as in ts-kraken
const { socket } = vi.hoisted(() => ({
  socket: { messages$: undefined as unknown as Subject<unknown> },
}));
vi.mock('ts-kraken', async () => {
  const { defer } = await import('rxjs');
  return {
    ...(await import('../../../test/silent-kraken')),
    publicWsSubscription: vi.fn<() => unknown>(() =>
      defer(() => socket.messages$),
    ),
  };
});

const message = (type: 'snapshot' | 'update', bid: number, symbol: string) => ({
  type,
  data: [
    {
      symbol,
      bids: [{ price: bid, qty: 1 }],
      asks: [{ price: 200, qty: 1 }],
      checksum: 0,
      timestamp: '2026-12-30T10:00:00Z',
    },
  ],
});
const sendSnapshot = (bid: number, symbol = 'BTC/USD') => {
  socket.messages$.next(message('snapshot', bid, symbol));
};
const sendUpdate = (bid: number, symbol = 'BTC/USD') => {
  socket.messages$.next(message('update', bid, symbol));
};

/** The bid prices of each received book, best first. */
let received: number[][] = [];
const record = (book: OrderBook) => {
  received.push(book.bids.map(({ price }) => price));
};

const connect = () => vi.advanceTimersByTimeAsync(100);
const reconnect = () => vi.advanceTimersByTimeAsync(3100);

beforeEach(() => {
  received = [];
  socket.messages$ = new Subject();
  vi.useFakeTimers();
});

afterEach(() => {
  vi.useRealTimers();
});

describe('watchOrderBook', () => {
  it('mergesUpdatesIntoSnapshot', async () => {
    const subscription = watchOrderBook('BTC/USD', 10, {
      intervalMs: 0,
    }).subscribe(record);
    await connect();

    sendSnapshot(100);
    sendUpdate(101);
    subscription.unsubscribe();

    expect(received).toEqual([[100], [101, 100]]);
  });

  it('ignoresUpdate_beforeSnapshot', async () => {
    const subscription = watchOrderBook('BTC/USD').subscribe(record);
    await connect();

    sendUpdate(101);
    subscription.unsubscribe();

    expect(received).toEqual([]);
  });

  it('startsFromNewSnapshot_afterReconnect', async () => {
    const subscription = watchOrderBook('BTC/USD').subscribe(record);
    await connect();
    sendSnapshot(100);
    const closed$ = socket.messages$;
    socket.messages$ = new Subject();
    closed$.complete();
    await reconnect();

    sendUpdate(101);
    sendSnapshot(90);
    subscription.unsubscribe();

    expect(received).toEqual([[100], [90]]);
  });

  it('emitsLatestBookEvery500Ms_byDefault', async () => {
    const subscription = watchOrderBook('BTC/USD').subscribe(record);
    await connect();

    sendSnapshot(100);
    sendUpdate(101);
    sendUpdate(102);
    await vi.advanceTimersByTimeAsync(499);
    expect(received).toEqual([[100]]);

    await vi.advanceTimersByTimeAsync(1);
    subscription.unsubscribe();
    expect(received).toEqual([[100], [102, 101, 100]]);
  });

  it('ignoresOtherMarkets_onTheSameSocket', async () => {
    const subscription = watchOrderBook('BTC/USD', 10, {
      intervalMs: 0,
    }).subscribe(record);
    await connect();

    sendSnapshot(100);
    sendSnapshot(5, 'ETH/USD');
    sendUpdate(6, 'ETH/USD');
    subscription.unsubscribe();

    expect(received).toEqual([[100]]);
  });

  it('givesLatestBookToLaterSubscriber_overOneSubscription', async () => {
    const first = watchOrderBook('SOL/USD').subscribe();
    await connect();
    sendSnapshot(100, 'SOL/USD');

    const second = watchOrderBook('SOL/USD').subscribe(record);
    first.unsubscribe();
    second.unsubscribe();

    expect(received).toEqual([[100]]);
    expect(Kraken.publicWsSubscription).toHaveBeenCalledTimes(1);
  });
});
