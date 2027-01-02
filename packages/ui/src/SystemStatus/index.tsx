import React, { useRef, useState } from 'react';
import { useDismiss } from '../hooks/useDismiss';
import { tv } from 'tailwind-variants';
import { caption } from '../Caption';

const systemStatus = tv({
  slots: {
    root: 'relative',
    trigger:
      'inline-flex cursor-pointer items-center gap-2 rounded-lg px-2.5 py-[5px] text-sm font-medium',
    indicator:
      'size-2 shrink-0 rounded-full bg-current shadow-[0_0_4px_currentColor]',
    label: 'capitalize',
    legend:
      'absolute top-[calc(100%+8px)] left-1/2 z-100 w-72 -translate-x-1/2 rounded-lg border border-border bg-surface p-2 shadow-[0_4px_20px_var(--theme-shadow)]',
    legendTitle: `${caption} px-2 pt-1 pb-3`,
    legendItem: 'flex gap-2.5 rounded-md px-2 py-1.5',
    legendDot: 'mt-1.5',
    legendText: 'flex flex-col gap-0.5',
    legendLabel: 'text-sm font-medium text-ink capitalize',
    legendDescription: 'text-xs text-muted-foreground',
    // Same footprint as the pill, so the header doesn't shift when it loads
    skeleton: 'h-[30px] w-[88px] skeleton rounded-lg',
  },
  variants: {
    status: {
      online: { trigger: 'text-success', legendDot: 'text-success' },
      maintenance: { trigger: 'text-danger', legendDot: 'text-danger' },
      cancel_only: { trigger: 'text-caution', legendDot: 'text-caution' },
      limit_only: { trigger: 'text-gold', legendDot: 'text-gold' },
      post_only: { trigger: 'text-primary', legendDot: 'text-primary' },
      offline: { trigger: 'text-dim', legendDot: 'text-dim' },
    },
    current: {
      true: { legendItem: 'bg-white/5' },
    },
  },
});

export type SystemStatusType =
  | 'online'
  | 'maintenance'
  | 'cancel_only'
  | 'limit_only'
  | 'post_only'
  | 'offline';

/** What each status means for the user, in legend order */
const STATUS_LEGEND: { status: SystemStatusType; description: string }[] = [
  { status: 'online', description: 'Trading works normally.' },
  {
    status: 'post_only',
    description: 'Only limit orders that wait in the order book are accepted.',
  },
  { status: 'limit_only', description: 'Only limit orders are accepted.' },
  {
    status: 'cancel_only',
    description: 'Existing orders can be cancelled; no new orders.',
  },
  {
    status: 'maintenance',
    description: 'Kraken is down for maintenance; no trading.',
  },
  {
    status: 'offline',
    description: 'Your device is offline; data is not updating.',
  },
];

// oxlint-disable-next-line typescript/no-unsafe-type-assertion -- Object.keys returns string[]
const KNOWN_STATUSES = Object.keys(
  systemStatus.variants.status,
) as SystemStatusType[];

function formatStatus(status: string): string {
  return status.replace('_', ' ');
}

export interface SystemStatusProps {
  status: SystemStatusType | (string & {}) | null | undefined;
  loading?: boolean;
  className?: string;
}

/** Exchange status pill; clicking it shows a legend of every status */
export function SystemStatus({
  status,
  loading = false,
  className,
}: SystemStatusProps): React.ReactNode {
  const [legendOpen, setLegendOpen] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);

  useDismiss(legendOpen, [rootRef], () => {
    setLegendOpen(false);
  });

  if (loading) {
    return (
      <div
        className={systemStatus().skeleton({ className })}
        role="status"
        aria-label="Loading exchange status"
      />
    );
  }
  if (!status) {
    return null;
  }
  // Unknown statuses fall back to the online colour
  const s = systemStatus({
    status: KNOWN_STATUSES.find((known) => known === status) ?? 'online',
  });

  return (
    <div className={s.root({ className })} ref={rootRef}>
      <button
        type="button"
        className={s.trigger()}
        onClick={() => {
          setLegendOpen((open) => !open);
        }}
        aria-haspopup="dialog"
        aria-expanded={legendOpen}
      >
        <span className={s.indicator()} />
        <span className={s.label()}>{formatStatus(status)}</span>
      </button>
      {legendOpen && (
        <div className={s.legend()} role="dialog" aria-label="Exchange status">
          <p className={s.legendTitle()}>Exchange status</p>
          <ul>
            {STATUS_LEGEND.map((item) => {
              const li = systemStatus({
                status: item.status,
                current: item.status === status,
              });
              return (
                <li
                  key={item.status}
                  className={li.legendItem()}
                  aria-current={item.status === status || undefined}
                >
                  <span className={li.legendDot()}>
                    <span className={li.indicator({ className: 'block' })} />
                  </span>
                  <span className={li.legendText()}>
                    <span className={li.legendLabel()}>
                      {formatStatus(item.status)}
                    </span>
                    <span className={li.legendDescription()}>
                      {item.description}
                    </span>
                  </span>
                </li>
              );
            })}
          </ul>
        </div>
      )}
    </div>
  );
}
