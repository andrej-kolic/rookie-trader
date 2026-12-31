const amountFormat = new Intl.NumberFormat(undefined, {
  maximumFractionDigits: 8,
});

const timeFormat = new Intl.DateTimeFormat(undefined, {
  month: 'short',
  day: 'numeric',
  hour: '2-digit',
  minute: '2-digit',
  second: '2-digit',
});

/** Price or quantity at up to 8 decimals, Kraken's finest asset precision */
export function formatAmount(value: number): string {
  return amountFormat.format(value);
}

/** Formats a time in milliseconds since 1970: `Sep 28, 10:00:00 AM` */
export function formatTime(value: number): string {
  return timeFormat.format(value);
}
