import { getStatus } from './orderStatus';
import { pick } from './format';

/**
 * Reads one row of /driver/my-offers. The list mixes offers waiting for an
 * answer with deliveries the driver has already taken; `orderStatus` tells them
 * apart, because an order only becomes Assigned once the driver accepts.
 */
export const readJob = (job) => {
  const orderStatus = pick(job, 'orderStatus') || pick(job, 'status') || 'Pending';
  const { progress, done } = getStatus(orderStatus);
  return {
    orderId: pick(job, 'orderId') || pick(job, 'id'),
    offerId: pick(job, 'id'),
    title: pick(job, 'orderTitle') || 'Delivery',
    address: pick(job, 'deliveryAddress') || 'Address not given',
    fee: Number(pick(job, 'price')) || 0,
    createdAt: pick(job, 'createdAt'),
    orderStatus,
    taken: progress >= 0.4 && !done,
    waiting: progress > 0 && progress < 0.4,
  };
};
