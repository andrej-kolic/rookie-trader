import { act, renderHook } from '@testing-library/react';
import { useRoute } from '../use-route';

describe('useRoute', () => {
  // Chrome reports only `popstate` when the part before `#` changes too.
  it('opensHistory_whenGoingBackToItFromAnAddressWithAPair', () => {
    window.history.replaceState(null, '', '/?pair=BTC/USD');
    const { result } = renderHook(() => useRoute());
    expect(result.current.page).toBe('trade');

    act(() => {
      window.history.replaceState(null, '', '/#/history?market=ETH/USD');
      window.dispatchEvent(new PopStateEvent('popstate'));
    });

    expect(result.current.page).toBe('history');
    expect(result.current.params.get('market')).toBe('ETH/USD');
  });
});
