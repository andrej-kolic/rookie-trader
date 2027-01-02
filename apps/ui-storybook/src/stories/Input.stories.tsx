import type { Meta, StoryObj } from '@storybook/react-vite';
import { Input } from '@repo/ui';

const meta = {
  title: 'Controls/Input',
  component: Input,
  tags: ['autodocs'],
  args: { 'aria-label': 'API Key', className: 'w-60' },
} satisfies Meta<typeof Input>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Text: Story = { args: { placeholder: 'API Key' } };

export const Date: Story = {
  args: { type: 'date', defaultValue: '2026-09-30' },
};

export const Invalid: Story = {
  args: { 'aria-invalid': true, defaultValue: 'abc' },
};

export const Disabled: Story = {
  args: { disabled: true, defaultValue: 'abc' },
};
