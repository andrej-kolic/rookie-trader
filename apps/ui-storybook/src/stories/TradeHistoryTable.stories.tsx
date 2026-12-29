import type { Meta, StoryObj } from '@storybook/react-vite';
import { TradeHistoryTable } from '@repo/ui';

const meta = {
  title: 'Components/TradeHistoryTable',
  component: TradeHistoryTable,
  tags: ['autodocs'],
  parameters: { layout: 'padded' },
  decorators: [
    (Story) => (
      <div className="h-[400px]">
        <Story />
      </div>
    ),
  ],
} satisfies Meta<typeof TradeHistoryTable>;

export default meta;
type Story = StoryObj<typeof meta>;

export const TenThousandTrades: Story = {
  args: {
    firstRow: 1,
    rowCount: 10_000,
    getRow: (index) => ({
      id: index,
      time: new Date(Date.UTC(2026, 2, 1, 0, 0, index))
        .toISOString()
        .slice(0, 23)
        .replace('T', ' '),
      side: index % 3 === 0 ? 'sell' : 'buy',
      type: index % 5 === 0 ? 'market' : 'limit',
      price: (66_985.7 + (index % 50)).toFixed(1),
      amount: '0.00147079',
    }),
  },
};
