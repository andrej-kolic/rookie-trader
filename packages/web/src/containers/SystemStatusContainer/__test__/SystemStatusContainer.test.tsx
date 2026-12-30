import React from 'react';
import { render } from '@testing-library/react';
import { SystemStatusContainer } from '..';
import { breakStream } from '../../../../test/fake-kraken';

// Status arrives over the public Kraken WebSocket
vi.mock('ts-kraken', () => import('../../../../test/fake-kraken'));

describe('SystemStatusContainer', () => {
  it('logsConnectionFailureOnce_acrossRerenders', async () => {
    const consoleWarn = vi
      .spyOn(console, 'warn')
      .mockImplementation(() => undefined);
    const { rerender } = render(<SystemStatusContainer />);

    await breakStream('status', new Error('socket closed'));
    rerender(<SystemStatusContainer />);
    rerender(<SystemStatusContainer />);

    expect(consoleWarn).toHaveBeenCalledTimes(1);
    consoleWarn.mockRestore();
  });
});
