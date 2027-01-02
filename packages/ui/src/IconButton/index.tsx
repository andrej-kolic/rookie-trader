import React from 'react';
import { tv, type VariantProps } from 'tailwind-variants';
import { Button } from '../shadcn/button';

const iconButton = tv({
  base: 'relative rounded-full border-[1.5px] border-current opacity-75 hover:opacity-100',
  variants: {
    // Small dot on the ring's top-right edge, e.g. to show a live connection
    dot: {
      success:
        'after:absolute after:-top-0.5 after:-right-0.5 after:size-2.5 after:rounded-full after:bg-success after:ring-2 after:ring-bg',
    },
  },
});

export type IconButtonProps = Omit<
  React.ComponentProps<typeof Button>,
  'variant' | 'size' | 'className'
> &
  VariantProps<typeof iconButton>;

/**
 * Round outlined button holding a single 16px icon, sized to match the GitHub
 * mark
 */
export function IconButton({ dot, ...props }: IconButtonProps) {
  return (
    <Button
      variant="ghost"
      size="icon-sm"
      className={iconButton({ dot })}
      {...props}
    />
  );
}
