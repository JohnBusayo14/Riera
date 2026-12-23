/**
 * How many of a size the farmer has left, from the API's `stock`. null means the farmer never said, so the size
 * is treated as always available.
 */
export const leftOf = (gauge) => {
  const value = gauge?.stock ?? gauge?.Stock;
  return value == null ? null : Number(value);
};

export const isSoldOut = (gauge) => leftOf(gauge) === 0;

/** "Sold out", "3 left", or null when the farmer never said. */
export const leftLabel = (gauge) => {
  const left = leftOf(gauge);
  if (left == null) return null;
  return left === 0 ? 'Sold out' : `${left} left`;
};

/** The most a buyer can put in the basket. */
export const maxQty = (gauge) => {
  const left = leftOf(gauge);
  return left == null ? 999 : Math.max(0, Math.min(999, left));
};

/** The size a card or sheet starts on: the first that is not sold out. */
export const firstAvailable = (gauges = []) => gauges.find((g) => !isSoldOut(g)) || gauges[0];
