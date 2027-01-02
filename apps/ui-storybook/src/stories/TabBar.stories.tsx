import type { Meta, StoryObj } from '@storybook/react-vite';
import { TabBar, Tabs, TabsContent } from '@repo/ui';

const meta = {
  title: 'Controls/TabBar',
  component: TabBar,
  tags: ['autodocs'],
  args: {
    className: 'w-full border-b border-border',
    tabs: [
      { id: 'balances', label: 'Balances' },
      { id: 'orders', label: 'Open orders' },
      { id: 'trades', label: 'Trades' },
    ],
  },
  render: (args) => (
    <Tabs defaultValue="balances">
      <TabBar {...args} />
      {args.tabs.map(({ id, label }) => (
        <TabsContent key={id} value={id}>
          {label}
        </TabsContent>
      ))}
    </Tabs>
  ),
} satisfies Meta<typeof TabBar>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};
