import React, { useEffect, useState } from 'react';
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

// Typing 20 as the day is reported as day 2 first, so a change waits for the
// next key.
const APPLY_PERIOD_AFTER_MS = 500;

interface HistoryFiltersProps {
  value: TradeHistoryFilter;
  onChange: (value: TradeHistoryFilter) => void;
}

/**
 * Shows the market, period and "Jump to" fields of the History page. `onChange`
 * is called only with a valid period, half a second after the last change to
 * it. Until then the fields keep what was typed, and a message says what is
 * wrong. A jump starts with the button or Enter, and an empty day goes back to
 * the start of the period. While the list is there, the "Jump to" fields
 * suggest noon on the last day.
 *
 * The day and time to jump to are separate fields because the browser's picker
 * for both together stays open after a day is chosen.
 */
export function HistoryFilters({
  value,
  onChange,
}: HistoryFiltersProps): React.JSX.Element {
  const { from, to, at } = value;
  const [period, setPeriod] = useState<HistoryPeriod>({ from, to });
  const [jumpTime, setJumpTime] = useState(at ?? getDefaultJumpTime(value));
  // Whether the jump fields were edited after the period was.
  const [jumpEdited, setJumpEdited] = useState(false);
  const [shownValue, setShownValue] = useState(value);
  const s = historyFilters();

  // The Back button changes the values from outside, so the fields must follow.
  if (shownValue.from !== from || shownValue.to !== to) {
    setShownValue(value);
    setPeriod({ from, to });
    // The new period can arrive while someone is typing a time to jump to.
    if (!jumpEdited && !isTimeInPeriod(jumpTime, value)) {
      setJumpTime(getDefaultJumpTime(value));
    }
  }

  if (shownValue.at !== value.at) {
    setShownValue(value);
    setJumpTime(at ?? getDefaultJumpTime(value));
  }

  const [jumpDay = '', jumpClock = ''] = jumpTime.split('T');
  const error = getPeriodError(period);

  // A jump uses the period in the fields, even when it is not applied yet.
  const validPeriod = error ? { from, to } : period;

  useEffect(() => {
    if (getPeriodError(period) || (period.from === from && period.to === to)) {
      return;
    }
    const timer = setTimeout(() => {
      onChange({
        market: value.market,
        ...period,
        ...(at && isTimeInPeriod(at, period) && { at }),
      });
    }, APPLY_PERIOD_AFTER_MS);
    return () => {
      clearTimeout(timer);
    };
  }, [period, from, to, at, value.market, onChange]);

  const changePeriod = (change: Partial<HistoryPeriod>) => {
    setPeriod({ ...period, ...change });
    setJumpEdited(false);
  };

  const changeJumpTime = (day: string, clock: string) => {
    setJumpTime(`${day}T${clock}`);
    setJumpEdited(true);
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
          setJumpEdited(false);
          onChange({
            market: value.market,
            ...validPeriod,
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
              min={validPeriod.from}
              max={validPeriod.to}
              value={jumpDay}
              onChange={(event) => {
                changeJumpTime(event.target.value, jumpClock);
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
              changeJumpTime(jumpDay, event.target.value);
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
