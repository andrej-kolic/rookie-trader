import type { Meta, StoryObj } from '@storybook/react-vite';
import { NativeSelect, NativeSelectOption } from '@repo/ui';

const meta = {
  title: 'Controls/NativeSelect',
  component: NativeSelect,
  tags: ['autodocs'],
  args: {
    'aria-label': 'Market',
    children: ['BTC/USD', 'ETH/USD', 'SOL/USD'].map((market) => (
      <NativeSelectOption key={market}>{market}</NativeSelectOption>
    )),
  },
} satisfies Meta<typeof NativeSelect>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};

export const Disabled: Story = { args: { disabled: true } };
