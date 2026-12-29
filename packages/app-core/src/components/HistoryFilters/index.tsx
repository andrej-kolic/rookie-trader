import React, { useState } from 'react';
import {
  getDefaultJumpTime,
  getPeriodError,
  isTimeInPeriod,
  HISTORY_FIRST_DAY,
  HISTORY_LAST_DAY,
  HISTORY_MARKETS,
  type HistoryPeriod,
  type TradeHistoryFilter,
} from '../../domain/TradeHistoryFilter';
import { Button } from '@repo/ui';
import { historyFilters } from './styles';

type HistoryFiltersProps = {
  value: TradeHistoryFilter;
  onChange: (value: TradeHistoryFilter) => void;
};

/**
 * Shows the market, period and "Jump to" fields of the History page. `onChange` is
 * called only with a valid period. Until then the fields keep what was typed, and
 * a message says what is wrong. A jump starts with the button or Enter, and an
 * empty day goes back to the start of the period. While the list is there, the
 * "Jump to" fields suggest noon on the last day.
 *
 * The day and time to jump to are separate fields because the browser's picker for
 * both together stays open after a day is chosen.
 */
export function HistoryFilters({
  value,
  onChange,
}: HistoryFiltersProps): React.JSX.Element {
  const { from, to, at } = value;
  const [period, setPeriod] = useState<HistoryPeriod>({ from, to });
  const [jumpTime, setJumpTime] = useState(at ?? getDefaultJumpTime(value));
  const [shownValue, setShownValue] = useState(value);
  const s = historyFilters();

  // The Back button changes the values from outside, so the fields must follow.
  if (shownValue.from !== from || shownValue.to !== to) {
    setShownValue(value);
    setPeriod({ from, to });
    if (!isTimeInPeriod(jumpTime, value)) {
      setJumpTime(getDefaultJumpTime(value));
    }
  }

  if (shownValue.at !== value.at) {
    setShownValue(value);
    setJumpTime(at ?? getDefaultJumpTime(value));
  }

  const [jumpDay = '', jumpClock = ''] = jumpTime.split('T');
  const error = getPeriodError(period);

  const changePeriod = (change: Partial<HistoryPeriod>) => {
    const next = { ...period, ...change };
    setPeriod(next);
    if (!getPeriodError(next)) {
      onChange({
        market: value.market,
        ...next,
        ...(at && isTimeInPeriod(at, next) && { at }),
      });
    }
  };

  return (
    <div className={s.root()}>
      <label className={s.field()}>
        <span className={s.label()}>Market</span>
        <span className="relative">
          <select
            className={s.input({ class: 'w-full appearance-none pr-9' })}
            value={value.market}
            onChange={(event) => {
              const market = HISTORY_MARKETS.find(
                (item) => item === event.target.value,
              );
              if (market) onChange({ ...value, market });
            }}
          >
            {HISTORY_MARKETS.map((market) => (
              <option key={market}>{market}</option>
            ))}
          </select>
          <svg
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2.5"
            strokeLinecap="round"
            strokeLinejoin="round"
            aria-hidden="true"
            className={s.arrow()}
          >
            <path d="m6 9 6 6 6-6" />
          </svg>
        </span>
      </label>
      <div className={s.pair()}>
        <label className={s.field()}>
          <span className={s.label()}>From (UTC)</span>
          <input
            type="date"
            className={s.input({ joined: 'left' })}
            min={HISTORY_FIRST_DAY}
            max={HISTORY_LAST_DAY}
            value={period.from}
            onChange={(event) => {
              changePeriod({ from: event.target.value });
            }}
          />
        </label>
        <label className={s.field()}>
          <span className={s.label()}>To (UTC)</span>
          <input
            type="date"
            className={s.input({ joined: 'right' })}
            min={HISTORY_FIRST_DAY}
            max={HISTORY_LAST_DAY}
            value={period.to}
            onChange={(event) => {
              changePeriod({ to: event.target.value });
            }}
          />
        </label>
      </div>
      <form
        className={s.jump()}
        onSubmit={(event) => {
          event.preventDefault();
          onChange({
            market: value.market,
            from,
            to,
            ...(jumpDay && { at: jumpTime }),
          });
        }}
      >
        <div className={s.pair()}>
          <label className={s.field()}>
            <span className={s.label()}>Jump to (UTC)</span>
            <input
              type="date"
              className={s.input({ joined: 'left' })}
              min={from}
              max={to}
              value={jumpDay}
              onChange={(event) => {
                setJumpTime(`${event.target.value}T${jumpClock}`);
              }}
            />
          </label>
          <input
            type="time"
            aria-label="Jump to time (UTC)"
            className={s.input({ joined: 'right' })}
            required={jumpDay !== ''}
            value={jumpClock}
            onChange={(event) => {
              setJumpTime(`${jumpDay}T${event.target.value}`);
            }}
          />
        </div>
        <Button type="submit" className={s.jumpButton()}>
          Jump
        </Button>
      </form>
      {error && (
        <p role="alert" className={s.error()}>
          {error}
        </p>
      )}
    </div>
  );
}
