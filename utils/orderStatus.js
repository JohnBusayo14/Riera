import {
  Clock, CheckCircle2, Truck, PackageCheck, XCircle, AlertTriangle, Star, RotateCcw, Wallet,
} from 'lucide-react-native';

/**
 * One description of every order status the API returns: its label, tone, icon
 * and how far along the road the delivery is (0 to 1). Screens use this rather
 * than keeping their own colour switch.
 */
const STATUS = {
  // `unpaid`: the buyer has not paid, so the farmer cannot see who they are yet.
  requested: { label: 'Awaiting seller', tone: 'warning', icon: Clock, progress: 0.06, unpaid: true },
  awaitingpayment: { label: 'Awaiting payment', tone: 'warning', icon: Wallet, progress: 0.15, unpaid: true, buyerPays: true },
  pending: { label: 'Awaiting seller', tone: 'warning', icon: Clock, progress: 0.06 },
  processing: { label: 'Processing', tone: 'warning', icon: Clock, progress: 0.12 },
  accepted: { label: 'Accepted', tone: 'info', icon: CheckCircle2, progress: 0.28 },
  confirmed: { label: 'Confirmed', tone: 'info', icon: CheckCircle2, progress: 0.28 },
  assigned: { label: 'Driver assigned', tone: 'info', icon: Truck, progress: 0.4 },
  dispatched: { label: 'On the road', tone: 'beet', icon: Truck, progress: 0.62 },
  intransit: { label: 'On the road', tone: 'beet', icon: Truck, progress: 0.62 },
  shipped: { label: 'On the road', tone: 'beet', icon: Truck, progress: 0.62 },
  cleared: { label: 'Cleared customs', tone: 'beet', icon: Truck, progress: 0.78 },
  arrived: { label: 'Arrived', tone: 'success', icon: PackageCheck, progress: 0.94 },
  delivered: { label: 'Delivered', tone: 'success', icon: PackageCheck, progress: 1, done: true },
  awaitingsellerrating: { label: 'Awaiting rating', tone: 'success', icon: Star, progress: 1, done: true },
  completed: { label: 'Completed', tone: 'success', icon: CheckCircle2, progress: 1, done: true },
  settled: { label: 'Settled', tone: 'success', icon: CheckCircle2, progress: 1, done: true },
  cancelled: { label: 'Cancelled', tone: 'danger', icon: XCircle, progress: 0, done: true },
  rejected: { label: 'Declined', tone: 'danger', icon: XCircle, progress: 0, done: true },
  expired: { label: 'Expired', tone: 'danger', icon: XCircle, progress: 0, done: true },
  refunded: { label: 'Refunded', tone: 'info', icon: RotateCcw, progress: 0, done: true },
  disputed: { label: 'In dispute', tone: 'danger', icon: AlertTriangle, progress: 0.94 },
};

export const getStatus = (raw) => {
  const key = String(raw || 'Pending').toLowerCase().replace(/[^a-z]/g, '');
  return STATUS[key] || { label: String(raw), tone: 'neutral', icon: Clock, progress: 0.1 };
};

export const isUnpaid = (raw) => !!getStatus(raw).unpaid;

export const isActiveStatus = (raw) => !getStatus(raw).done;

/**
 * Where an order stands for the farmer: 'new', 'pay' (waiting for the buyer to pay), 'send' or 'road'.
 * Null once it is finished. The dashboard counts and the orders screen filters both use this.
 */
export const sellerStage = (raw) => {
  const s = getStatus(raw);
  if (s.done) return null;
  if (s.buyerPays) return 'pay';
  if (s.progress < 0.2) return 'new';
  if (s.progress < 0.6) return 'send';
  return 'road';
};
