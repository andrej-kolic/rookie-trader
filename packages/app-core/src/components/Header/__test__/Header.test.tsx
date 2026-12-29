import React from 'react';
import { NEVER } from 'rxjs';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { Header } from '..';

// The status indicator in the header subscribes to the Kraken WebSocket
jest.mock('../../../api/kraken-ws-api', () => ({
  subscribeToStatus: () => NEVER,
}));

function renderAuthenticatedHeader() {
  render(
    <div>
      <Header title="Rookie" page="trade" isAuthenticated />
      <p>Outside</p>
    </div>,
  );
  return screen.getByTitle(/click to disconnect/);
}

describe('Header disconnect menu', () => {
  it('closesMenu_whenClickedOutside', async () => {
    const user = userEvent.setup();
    await user.click(renderAuthenticatedHeader());
    expect(screen.getByRole('button', { name: 'Disconnect' })).toBeTruthy();

    await user.click(screen.getByText('Outside'));

    expect(screen.queryByRole('button', { name: 'Disconnect' })).toBeNull();
  });

  it('keepsMenuOpen_whenClickedInsideMenu', async () => {
    const user = userEvent.setup();
    await user.click(renderAuthenticatedHeader());

    await user.click(screen.getByText('✓ Connected to Kraken'));

    expect(screen.getByRole('button', { name: 'Disconnect' })).toBeTruthy();
  });

  it('closesMenu_whenToggleClickedAgain', async () => {
    const user = userEvent.setup();
    const toggle = renderAuthenticatedHeader();
    await user.click(toggle);

    await user.click(toggle);

    expect(screen.queryByRole('button', { name: 'Disconnect' })).toBeNull();
  });

  it('closesMenu_whenEscapePressed', async () => {
    const user = userEvent.setup();
    await user.click(renderAuthenticatedHeader());

    await user.keyboard('{Escape}');

    expect(screen.queryByRole('button', { name: 'Disconnect' })).toBeNull();
  });
});

describe('Header keyboard shortcuts popup', () => {
  function renderHeader() {
    render(
      <div>
        <Header title="Rookie" page="trade" />
        <p>Outside</p>
      </div>,
    );
    return screen.getByTitle('Keyboard shortcuts');
  }

  it('listsShortcuts_whenHelpButtonClicked', async () => {
    const user = userEvent.setup();

    await user.click(renderHeader());

    expect(
      screen.getByRole('heading', { name: 'Keyboard shortcuts' }),
    ).toBeTruthy();
    expect(screen.getByText('Open market selector')).toBeTruthy();
  });

  it('closesPopup_whenClickedOutside', async () => {
    const user = userEvent.setup();
    await user.click(renderHeader());

    await user.click(screen.getByText('Outside'));

    expect(
      screen.queryByRole('heading', { name: 'Keyboard shortcuts' }),
    ).toBeNull();
  });

  it('closesPopup_whenEscapePressed', async () => {
    const user = userEvent.setup();
    await user.click(renderHeader());

    await user.keyboard('{Escape}');

    expect(
      screen.queryByRole('heading', { name: 'Keyboard shortcuts' }),
    ).toBeNull();
  });
});

describe('Header page links', () => {
  it('marksOnlyTheOpenPageAsCurrent_andLinksToBoth', () => {
    render(<Header title="Rookie" page="history" />);

    const link = (name: string) => screen.getByRole('link', { name });
    expect(link('History').getAttribute('aria-current')).toBe('page');
    expect(link('Trade').getAttribute('aria-current')).toBeNull();
    expect(link('History').getAttribute('href')).toBe('#/history');
    expect(link('Trade').getAttribute('href')).toBe('#/');
  });
});
