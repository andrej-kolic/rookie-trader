import { parseSearch, stringifySearch } from '../search-params';

describe('search params', () => {
  it('writesTextAsItIs_andLeavesOutMissingValues', () => {
    expect(
      stringifySearch({
        market: 'BTC/USD',
        at: '2026-03-15T14:00',
        to: undefined,
      }),
    ).toBe('?market=BTC/USD&at=2026-03-15T14:00');
    expect(stringifySearch({ to: undefined })).toBe('');
  });

  it('escapesWhatWouldBreakTheAddress', () => {
    const search = { market: 'a&b=c #d' };

    expect(parseSearch(stringifySearch(search))).toEqual(search);
  });

  it('readsNumbersAsText', () => {
    expect(parseSearch('?at=20')).toEqual({ at: '20' });
  });
});
