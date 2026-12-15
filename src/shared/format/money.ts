/** Money is always whole dollars (plan 8.1): no decimals anywhere. */
export const formatMoney = (amount: number | null | undefined): string =>
  amount == null ? '-' : `$${Math.round(amount).toLocaleString('en-US')}`;
