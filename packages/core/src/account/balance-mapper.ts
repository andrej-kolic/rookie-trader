import type { PrivateWsTypes } from 'ts-kraken';
import type { Balance } from './balance';

type BalanceDTO =
  PrivateWsTypes.PrivateSubscriptionUpdate<'balances'>['data'][0];

/** Turns a balance of a Kraken message into the model. */
export const mapBalance = (dto: BalanceDTO): Balance => ({
  asset: dto.asset,
  balance: dto.balance,
});
