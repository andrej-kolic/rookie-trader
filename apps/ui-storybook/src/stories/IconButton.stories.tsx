import type { Meta, StoryObj } from '@storybook/react-vite';
import { Lock } from 'lucide-react';
import { IconButton } from '@repo/ui';

const meta = {
  title: 'Controls/IconButton',
  component: IconButton,
  tags: ['autodocs'],
  args: { title: 'Connect to Kraken', children: <Lock /> },
} satisfies Meta<typeof IconButton>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};

export const WithDot: Story = { args: { dot: 'success' } };
