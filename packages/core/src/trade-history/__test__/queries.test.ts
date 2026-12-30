import { focusManager, QueryClient, QueryObserver } from '@tanstack/query-core';
import {
  clearRequests,
  getCountRequest,
} from '../../../test/fake-trade-server';
import { tradeHistoryQueries } from '../queries';
import type { TradeHistoryFilter } from '../trade-history-filter';

const MARCH: TradeHistoryFilter = {
  market: 'BTC/USD',
  from: '2026-03-01',
  to: '2026-03-31',
};
const count = (filter = MARCH) =>
  tradeHistoryQueries.count('https://api.test', filter);

let client: QueryClient;
let unsubscribe = () => {};

/** Shows the total, as a page does, and returns what it currently shows. */
function watchCount() {
  const observer = new QueryObserver(client, count());
  unsubscribe = observer.subscribe(() => {});
  return () => observer.getCurrentResult();
}

beforeEach(() => {
  clearRequests();
  client = new QueryClient();
  client.mount();
});
afterEach(() => {
  unsubscribe();
  unsubscribe = () => {};
  client.unmount();
  client.clear();
  focusManager.setFocused(undefined);
});

describe('tradeHistoryQueries.count', () => {
  it('requestsOnce_evenWhenTheTabIsShownAgain', async () => {
    const current = watchCount();
    await getCountRequest(0).answer(1_965_071);

    focusManager.setFocused(false);
    focusManager.setFocused(true);
    await new Promise((resolve) => setTimeout(resolve));

    expect(current().data).toBe(1_965_071);
    expect(getCountRequest(0).query.to).toBe('2026-04-01');
    expect(() => getCountRequest(1)).toThrow('was not made');
  });

  it('sharesTheTotal_betweenJumpsInThePeriod', () => {
    expect(count({ ...MARCH, at: '2026-03-15T14:00' }).queryKey).toEqual(
      count().queryKey,
    );
  });
});
