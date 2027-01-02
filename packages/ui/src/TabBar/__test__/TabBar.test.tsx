import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { TabBar } from '..';
import { Tabs, TabsContent } from '../../shadcn/tabs';

function renderTabs() {
  render(
    <Tabs defaultValue="orders">
      <TabBar
        tabs={[
          { id: 'orders', label: 'Open orders' },
          { id: 'trades', label: 'Trades' },
        ]}
      />
      <TabsContent value="orders">No open orders</TabsContent>
      <TabsContent value="trades">No trades</TabsContent>
    </Tabs>,
  );
  return userEvent.setup();
}

describe('TabBar', () => {
  it('showsPanelOfClickedTab_whenTabClicked', async () => {
    const user = renderTabs();

    await user.click(screen.getByRole('tab', { name: 'Trades' }));

    expect(screen.getByText('No trades')).toBeTruthy();
    expect(screen.queryByText('No open orders')).toBeNull();
  });

  it('movesFocusToNextTab_whenRightArrowPressed', async () => {
    const user = renderTabs();

    await user.click(screen.getByRole('tab', { name: 'Open orders' }));
    await user.keyboard('{ArrowRight}');

    expect(document.activeElement).toBe(
      screen.getByRole('tab', { name: 'Trades' }),
    );
  });
});
