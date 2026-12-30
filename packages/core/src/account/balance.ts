/** How much of one asset the account holds. */
export interface Balance {
  /** `BTC` */
  readonly asset: string;
  readonly balance: number;
}
