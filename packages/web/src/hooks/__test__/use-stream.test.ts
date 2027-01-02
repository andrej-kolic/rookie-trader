import { act, renderHook } from '@testing-library/react';
import { type Observable, Subject } from 'rxjs';
import { useStream } from '../use-stream';

vi.mock('ts-kraken', () => import('../../../test/fake-kraken'));

const renderStream = (initial: Observable<string> | null) =>
  renderHook(({ stream$ }) => useStream(stream$), {
    initialProps: { stream$: initial },
  });

describe('useStream', () => {
  it('loadsUntilFirstValue', () => {
    const stream$ = new Subject<string>();
    const { result } = renderStream(stream$);

    expect(result.current).toEqual({ data: null, loading: true, error: null });

    act(() => {
      stream$.next('book');
    });

    expect(result.current).toEqual({
      data: 'book',
      loading: false,
      error: null,
    });
  });

  it('returnsNothing_withoutStream', () => {
    const { result } = renderStream(null);

    expect(result.current).toEqual({ data: null, loading: false, error: null });
  });

  it('returnsError_whenStreamFails', () => {
    const stream$ = new Subject<string>();
    const { result } = renderStream(stream$);
    const error = new Error('bad message');

    act(() => {
      stream$.error(error);
    });

    expect(result.current).toEqual({ data: null, loading: false, error });
  });

  it('dropsOldData_whenReturningToAnEarlierStream', () => {
    const btc$ = new Subject<string>();
    const eth$ = new Subject<string>();
    const { result, rerender } = renderStream(btc$);
    act(() => {
      btc$.next('old BTC price');
    });

    rerender({ stream$: eth$ });
    expect(result.current.data).toBeNull();

    rerender({ stream$: btc$ });
    expect(result.current).toEqual({ data: null, loading: true, error: null });
    expect(eth$.observed).toBe(false);
  });
});
