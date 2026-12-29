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
 * empty time goes back to the start of the period. While the list is there, the
 * "Jump to" field suggests noon on the last day.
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
        <select
          className={s.input()}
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
      </label>
      <label className={s.field()}>
        <span className={s.label()}>From (UTC)</span>
        <input
          type="date"
          className={s.input()}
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
          className={s.input()}
          min={HISTORY_FIRST_DAY}
          max={HISTORY_LAST_DAY}
          value={period.to}
          onChange={(event) => {
            changePeriod({ to: event.target.value });
          }}
        />
      </label>
      <form
        className={s.jump()}
        onSubmit={(event) => {
          event.preventDefault();
          onChange({
            market: value.market,
            from,
            to,
            ...(jumpTime && { at: jumpTime }),
          });
        }}
      >
        <label className={s.field()}>
          <span className={s.label()}>Jump to (UTC)</span>
          <input
            type="datetime-local"
            className={s.input()}
            min={`${from}T00:00`}
            max={`${to}T23:59`}
            value={jumpTime}
            onChange={(event) => {
              setJumpTime(event.target.value);
            }}
          />
        </label>
        <Button type="submit" className="h-9">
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
