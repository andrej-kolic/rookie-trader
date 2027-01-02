import type { Meta, StoryObj } from '@storybook/react-vite';
import { Button } from '@repo/ui';

const meta = {
  title: 'Controls/Button',
  component: Button,
  tags: ['autodocs'],
  args: { children: 'Connect' },
} satisfies Meta<typeof Button>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};

export const Small: Story = { args: { size: 'sm' } };

export const Large: Story = { args: { size: 'lg' } };

export const Outline: Story = { args: { variant: 'outline' } };

export const Destructive: Story = {
  args: { variant: 'destructive', children: 'Disconnect' },
};

export const Disabled: Story = { args: { disabled: true } };
