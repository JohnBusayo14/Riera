import { pick } from './format';

/** Who takes the goods to the buyer. Matches DeliveryMethods in the API. */
export const DELIVERY = { app: 'APP', seller: 'SELLER' };

/** True when the farmer delivers and the cost is agreed outside the app. Older orders have no value and used a driver. */
export const sellerDelivers = (order) => String(pick(order, 'deliveryMethod') || '').toUpperCase() === DELIVERY.seller;
