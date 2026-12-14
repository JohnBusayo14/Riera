import { money, pick } from './format';
import { isUnpaid } from './orderStatus';

/** Who takes the goods to the buyer. Matches DeliveryMethods in the API. */
export const DELIVERY = { app: 'APP', seller: 'SELLER' };

/** True when the farmer brings the goods or sends someone. Older orders have no value and used a driver. */
export const sellerDelivers = (order) => String(pick(order, 'deliveryMethod') || '').toUpperCase() === DELIVERY.seller;

const fee = (order) => Number(pick(order, 'shippingFee')) || 0;

/** Before farmers set the delivery price, every order was paid the moment it was placed. */
const paidWhenPlaced = (order) => {
  const paidAt = pick(order, 'paidAt');
  return paidAt ? paidAt === pick(order, 'createdAt') : !isUnpaid(pick(order, 'status'));
};

/** The farmer delivers and there is nothing left to agree: the buyer paid for it in the app, or it is free. */
export const paidToFarmer = (order) => sellerDelivers(order) && (fee(order) > 0 || !paidWhenPlaced(order));

/** What to show next to "Delivery" on a bill. */
export const deliveryCost = (order) => {
  if (String(pick(order, 'status')).toLowerCase() === 'requested') return 'Set by the farmer';
  if (fee(order) > 0) return money(fee(order));
  if (!sellerDelivers(order)) return money(0);
  return paidToFarmer(order) ? 'Free' : 'Agreed with the farmer';
};
