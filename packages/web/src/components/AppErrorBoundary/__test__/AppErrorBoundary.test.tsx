import { render, screen } from '@testing-library/react';
import { AppErrorBoundary } from '..';

function Broken(): never {
  throw new Error('header failed');
}

describe('AppErrorBoundary', () => {
  it('showsTheErrorScreen_whenSomethingInsideThrows', () => {
    // React logs the error that a boundary catches.
    vi.spyOn(console, 'error').mockImplementation(() => undefined);

    render(
      <AppErrorBoundary>
        <Broken />
      </AppErrorBoundary>,
    );

    expect(screen.getByTestId('app-error')).toHaveTextContent(
      'Something went wrong',
    );
    expect(screen.getByRole('button', { name: 'Try again' })).toBeVisible();
  });
});
