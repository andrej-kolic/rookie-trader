import { tv } from 'tailwind-variants';
import { TabsList, TabsTrigger } from '../shadcn/tabs';

const tabBar = tv({
  slots: {
    // As tall as its content or its parent, not shadcn's fixed height
    list: 'justify-start gap-4 p-0 group-data-horizontal/tabs:h-auto',
    // The underline sits on the line below the bar. Keyboard focus draws a
    // padded ring on a pseudo-element, so it neither shifts the layout nor
    // widens the underline.
    tab: 'h-auto flex-none rounded-none border-0 px-0 py-3 text-[13px] group-data-horizontal/tabs:after:-bottom-px after:bg-primary focus-visible:ring-0 focus-visible:outline-none focus-visible:before:pointer-events-none focus-visible:before:absolute focus-visible:before:-inset-x-2 focus-visible:before:inset-y-2 focus-visible:before:rounded-md focus-visible:before:ring-2 focus-visible:before:ring-primary/60',
  },
});

export interface TabBarProps {
  tabs: readonly { id: string; label: string }[];
  className?: string;
}

/**
 * Row of underlined tabs. Goes inside `Tabs`, which holds the open tab:
 * `<Tabs><TabBar tabs={[{ id: 'trades', label: 'Trades' }]} /></Tabs>`
 */
export function TabBar({ tabs, className }: TabBarProps) {
  const s = tabBar();
  return (
    <TabsList variant="line" className={s.list({ className })}>
      {tabs.map(({ id, label }) => (
        <TabsTrigger key={id} value={id} className={s.tab()}>
          {label}
        </TabsTrigger>
      ))}
    </TabsList>
  );
}
