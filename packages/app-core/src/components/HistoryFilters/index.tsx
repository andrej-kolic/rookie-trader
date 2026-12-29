import React, { useState } from 'react';
import {
  getPeriodError,
  HISTORY_FIRST_DAY,
  HISTORY_LAST_DAY,
  HISTORY_MARKETS,
  type HistoryPeriod,
  type TradeHistoryFilter,
} from '../../domain/TradeHistoryFilter';
import { historyFilters } from './styles';

type HistoryFiltersProps = {
  value: TradeHistoryFilter;
  onChange: (value: TradeHistoryFilter) => void;
};

/**
 * Shows the market and period fields of the History page. `onChange` is called
 * only with a valid period. Until then the fields keep what was typed, and a
 * message says what is wrong.
 */
export function HistoryFilters({
  value,
  onChange,
}: HistoryFiltersProps): React.JSX.Element {
  const { from, to } = value;
  const [period, setPeriod] = useState<HistoryPeriod>({ from, to });
  const [shownValue, setShownValue] = useState(value);
  const s = historyFilters();

  // The Back button changes the period from outside, so the fields must follow.
  if (shownValue.from !== from || shownValue.to !== to) {
    setShownValue(value);
    setPeriod({ from, to });
  }

  const error = getPeriodError(period);

  const changePeriod = (change: Partial<HistoryPeriod>) => {
    const next = { ...period, ...change };
    setPeriod(next);
    if (!getPeriodError(next)) {
      onChange({ ...value, ...next });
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
      {error && (
        <p role="alert" className={s.error()}>
          {error}
        </p>
      )}
    </div>
  );
}
