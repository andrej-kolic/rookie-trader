import React from 'react';
import { render, screen } from '@testing-library/react';
import {
  createMemoryHistory,
  createRootRoute,
  createRouter,
  RouterProvider,
} from '@tanstack/react-router';
import userEvent from '@testing-library/user-event';
import { Header } from '..';

// The status indicator in the header subscribes to the Kraken WebSocket
vi.mock('ts-kraken', () => import('../../../../test/fake-kraken'));

/** The links in the header need a router around it. */
async function renderInRouter(content: React.ReactNode) {
  const router = createRouter({
    routeTree: createRootRoute({ component: () => content }),
    history: createMemoryHistory(),
  });
  render(<RouterProvider router={router} />);
  await screen.findByText('Outside');
}

async function renderAuthenticatedHeader() {
  await renderInRouter(
    <div>
      <Header title="Rookie" isAuthenticated />
      <p>Outside</p>
    </div>,
  );
  return screen.getByTitle(/click to disconnect/);
}

describe('Header disconnect menu', () => {
  it('closesMenu_whenClickedOutside', async () => {
    const user = userEvent.setup();
    await user.click(await renderAuthenticatedHeader());
    expect(screen.getByRole('button', { name: 'Disconnect' })).toBeTruthy();

    await user.click(screen.getByText('Outside'));

    expect(screen.queryByRole('button', { name: 'Disconnect' })).toBeNull();
  });

  it('keepsMenuOpen_whenClickedInsideMenu', async () => {
    const user = userEvent.setup();
    await user.click(await renderAuthenticatedHeader());

    await user.click(screen.getByText('✓ Connected to Kraken'));

    expect(screen.getByRole('button', { name: 'Disconnect' })).toBeTruthy();
  });

  it('closesMenu_whenToggleClickedAgain', async () => {
    const user = userEvent.setup();
    const toggle = await renderAuthenticatedHeader();
    await user.click(toggle);

    await user.click(toggle);

    expect(screen.queryByRole('button', { name: 'Disconnect' })).toBeNull();
  });

  it('closesMenu_whenEscapePressed', async () => {
    const user = userEvent.setup();
    await user.click(await renderAuthenticatedHeader());

    await user.keyboard('{Escape}');

    expect(screen.queryByRole('button', { name: 'Disconnect' })).toBeNull();
  });
});

describe('Header keyboard shortcuts popup', () => {
  async function renderHeader() {
    await renderInRouter(
      <div>
        <Header title="Rookie" />
        <p>Outside</p>
      </div>,
    );
    return screen.getByTitle('Keyboard shortcuts');
  }

  it('listsShortcuts_whenHelpButtonClicked', async () => {
    const user = userEvent.setup();

    await user.click(await renderHeader());

    expect(
      screen.getByRole('heading', { name: 'Keyboard shortcuts' }),
    ).toBeTruthy();
    expect(screen.getByText('Open market selector')).toBeTruthy();
  });

  it('closesPopup_whenClickedOutside', async () => {
    const user = userEvent.setup();
    await user.click(await renderHeader());

    await user.click(screen.getByText('Outside'));

    expect(
      screen.queryByRole('heading', { name: 'Keyboard shortcuts' }),
    ).toBeNull();
  });

  it('closesPopup_whenEscapePressed', async () => {
    const user = userEvent.setup();
    await user.click(await renderHeader());

    await user.keyboard('{Escape}');

    expect(
      screen.queryByRole('heading', { name: 'Keyboard shortcuts' }),
    ).toBeNull();
  });
});
