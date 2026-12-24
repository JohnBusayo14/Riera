import React, { useState, useEffect, useCallback, useRef } from 'react';
import { Linking, View } from 'react-native';
import { useRoute, useNavigation, useFocusEffect } from '@react-navigation/native';
import {
  AlertOctagon, Bike, Check, CheckCircle2, Clock, FileText, MapPin, Phone, Plus, ShieldCheck, Truck, Wallet, WifiOff,
} from 'lucide-react-native';
import Toast from 'react-native-toast-message';
import apiClient from '../services/apiClient';
import { walletApi } from '../api/walletApi';
import { useTheme } from '../context/ThemeContext';
import ProfessionalModal from '../components/ProfessionalModal';
import MutualRatingModal from '../components/MutualRatingModal';
import DisputeModal from '../components/DisputeModal';
import PriceSummary from './components/PriceSummary';
import {
  Button, Card, Dashes, EmptyState, IconButton, IconTile, Notice, Photo, Pill, RoadProgress, Row, RowGroup, Screen, Section, SkeletonList,
  Text, radius, space,
} from '../components/ui';
import { getValidUri } from '../utils/helpers';
import { clock, money, orderRef, shortDate } from '../utils/format';
import { getStatus, isUnpaid } from '../utils/orderStatus';
import { deliveryCost, paidToFarmer, sellerDelivers } from '../utils/delivery';
import { vehicleLabel } from '../utils/vehicles';

// The API sends "InTransit" and older builds sent "In Transit"; compare without spaces or case.
const keyOf = (status) => String(status || 'Pending').toLowerCase().replace(/[^a-z]/g, '');

const ON_ROAD = { poll: 5000, step: 'road', hint: 'The driver has your order and is heading to you.' };
const AT_DOOR = { poll: 4000, step: 'arrived', hint: 'Check the goods, then tap Delivered so everyone gets paid.' };
const DONE = { poll: null, step: 'completed', hint: 'All payments are released. Thank you.' };

/** How often to refresh, which timeline step is current, and what to tell the buyer. */
const STAGES = {
  requested: { poll: 8000, step: 'placed', hint: 'Waiting for the farmer to accept and set the delivery price. You have not paid anything yet.' },
  awaitingpayment: { poll: 8000, step: 'accepted', hint: 'The farmer accepted. Check the delivery price and pay to go ahead.' },
  pending: { poll: 8000, step: 'placed', hint: 'Waiting for the farmer to accept.' },
  accepted: { poll: 8000, step: 'paid', hint: 'The farmer is getting it ready.' },
  confirmed: { poll: 8000, step: 'paid', hint: 'The farmer is getting it ready.' },
  processing: { poll: 6000, step: 'paid', hint: 'The farmer is getting it ready.' },
  assigned: { poll: 6000, step: 'driver', hint: 'A driver is on the way to collect it.' },
  dispatched: ON_ROAD,
  shipped: ON_ROAD,
  intransit: ON_ROAD,
  arrived: AT_DOOR,
  delivered: AT_DOOR,
  awaitingsellerrating: { poll: 7000, step: 'completed', hint: 'Waiting for the farmer to finish their side.' },
  disputed: { poll: 12000, step: 'arrived', hint: 'Our support team is looking into it.' },
  completed: DONE,
  settled: DONE,
  cancelled: { poll: null, step: null, hint: 'This order was cancelled.' },
};
const stageOf = (status) => STAGES[keyOf(status)] || STAGES.pending;

/** What to tell the buyer when the farmer brings the goods instead of an app driver. */
const FARMER_HINTS = {
  pending: 'Waiting for the farmer to accept.',
  accepted: 'The farmer accepted. Call them to agree the delivery cost and day.',
  confirmed: 'The farmer accepted. Call them to agree the delivery cost and day.',
  dispatched: 'The farmer is bringing your order. Tap Delivered once you have checked the goods.',
  arrived: 'Check the goods, then tap Delivered so the farmer gets paid.',
};

/** The same, when delivery was paid in the app and the farmer arranged it. */
const PAID_HINTS = {
  accepted: 'The farmer is arranging your delivery. You pay nothing extra.',
  confirmed: 'The farmer is arranging your delivery. You pay nothing extra.',
  dispatched: 'Your order is on the way. Tap Delivered once you have checked the goods.',
};

const STEPS = [
  { id: 'placed', label: 'Order placed', timeOf: (o) => o.createdAt },
  { id: 'accepted', label: 'Accepted by the farmer', timeOf: (o) => o.acceptedAt || o.confirmedAt },
  // Older orders were paid when they were placed, so they have no separate step for it.
  { id: 'paid', label: 'Paid by you', timeOf: (o) => o.paidAt, hidden: (o) => !isUnpaid(o.status) && (!o.paidAt || o.paidAt === o.createdAt) },
  // No driver is assigned when the farmer delivers.
  { id: 'driver', label: 'Driver assigned', timeOf: (o) => o.assignedAt, hidden: sellerDelivers },
  { id: 'road', label: 'On the road', timeOf: (o) => o.dispatchedAt || o.shippedAt },
  { id: 'arrived', label: 'Arrived', timeOf: (o) => o.arrivedAt || o.deliveredAt },
  { id: 'completed', label: 'Completed', timeOf: (o) => o.completedAt || o.settledAt },
];

function Timeline({ order, step: stepId, finished }) {
  const { ui } = useTheme();
  const steps = STEPS.filter((s) => !s.hidden?.(order));
  // When the current step is left out, the one before it is current.
  const reached = STEPS.slice(0, STEPS.findIndex((s) => s.id === stepId) + 1);
  const step = steps.filter((s) => reached.includes(s)).length - 1;
  return (
    <Card>
      {steps.map(({ label, timeOf }, i) => {
        const done = i < step || (finished && i === step);
        const current = i === step && !finished;
        const last = i === steps.length - 1;
        return (
          <View key={label} accessible accessibilityLabel={`${label}, ${done ? 'done' : current ? 'in progress' : 'not yet'}`} style={{ flexDirection: 'row', gap: space.md }}>
            <View style={{ width: 26, alignItems: 'center' }}>
              <View
                style={{
                  width: 26,
                  height: 26,
                  borderRadius: 13,
                  alignItems: 'center',
                  justifyContent: 'center',
                  backgroundColor: done ? ui.field : current ? ui.maize : ui.sunken,
                }}
              >
                {done ? <Check size={15} color={ui.maize} strokeWidth={3} /> : current ? <Truck size={14} color={ui.onMaize} strokeWidth={2.4} /> : null}
              </View>
              {last ? null : (
                done
                  ? <View style={{ flex: 1, width: 3, backgroundColor: ui.field }} />
                  : <Dashes vertical color={ui.line} length={5} gap={4} thickness={3} style={{ flex: 1, marginVertical: 3 }} />
              )}
            </View>
            <View style={{ flex: 1, flexDirection: 'row', justifyContent: 'space-between', gap: space.sm, paddingTop: 2, paddingBottom: last ? 0 : space.xl }}>
              <Text variant={current ? 'bodyStrong' : 'body'} color={done || current ? 'ink' : 'inkFaint'} style={{ flex: 1 }}>{label}</Text>
              {done || current ? <Text variant="small" color="inkSoft">{clock(timeOf(order)) || (current ? 'Now' : '')}</Text> : null}
            </View>
          </View>
        );
      })}
    </Card>
  );
}

// ─── Theme builder ────────────────────────────────────────────────────────────

// ─── Poll intervals ────────────────────────────────────────────────────────────

// ─── Step timestamps (static labels shown per step) ──────────────────────────

// ─── Status index ─────────────────────────────────────────────────────────────

// ─── Helpers ──────────────────────────────────────────────────────────────────

// ─── Section Card ─────────────────────────────────────────────────────────────

// ─── Main Screen ──────────────────────────────────────────────────────────────
export default function TrackingScreen() {
  const route      = useRoute();
  const navigation = useNavigation();
  const { ui } = useTheme();

  const initialOrder = route.params?.order || null;
  const [order,            setOrder]            = useState(initialOrder);
  const [refreshing,       setRefreshing]       = useState(false);
  const [isPolling,        setIsPolling]        = useState(false);
  const [modalConfig,      setModalConfig]      = useState({ visible: false, type: 'info', title: '', message: '', buttons: [] });
  const [showRatingModal,  setShowRatingModal]  = useState(false);
  const [showDisputeModal, setShowDisputeModal] = useState(false);
  const [ratingLoading,    setRatingLoading]    = useState(false);
  const [disputeLoading,   setDisputeLoading]   = useState(false);

  const [loadFailed,       setLoadFailed]       = useState(false);
  const [balance,          setBalance]          = useState(null); // null until we know it
  const [paying,           setPaying]           = useState(false);
  const intervalRef = useRef(null);

  const orderId = order?.id || route.params?.orderId || route.params?.order?.id;

  // ─── Fetch ────────────────────────────────────────────────────────────────
  const fetchOrderDetails = useCallback(async (silent = false) => {
    if (!orderId) return;
    if (!silent) setRefreshing(true);
    try {
      const res = await apiClient.get(`/orders/marketplace/${orderId}`);
      setOrder(res.data);
      setLoadFailed(false);
    } catch (err) {
      if (!silent) {
        setLoadFailed(true);
        setModalConfig({
          visible: !!order, type: 'error', title: 'Could not refresh',
          message: 'You may be seeing an older update. Pull down to try again.',
          buttons: [{ text: 'OK' }],
        });
      }
    } finally {
      if (!silent) setRefreshing(false);
    }
  }, [orderId]);

  // ─── Polling ──────────────────────────────────────────────────────────────
  const startPolling = useCallback((status) => {
    if (intervalRef.current) clearInterval(intervalRef.current);
    const ms = stageOf(status).poll;
    if (!ms) { setIsPolling(false); return; }
    setIsPolling(true);
    intervalRef.current = setInterval(() => fetchOrderDetails(true), ms);
  }, [fetchOrderDetails]);

  useFocusEffect(
    useCallback(() => {
      fetchOrderDetails();
      return () => { if (intervalRef.current) clearInterval(intervalRef.current); setIsPolling(false); };
    }, [fetchOrderDetails])
  );

  useEffect(() => { if (order?.status) startPolling(order.status); }, [order?.status, startPolling]);

  // Runs on focus too, so the balance is right after coming back from a top-up.
  const mustPay = keyOf(order?.status) === 'awaitingpayment';
  useFocusEffect(useCallback(() => {
    if (!mustPay) return;
    walletApi.getBalance()
      .then((res) => setBalance(Number(res?.Balance ?? res?.balance ?? res) || 0))
      .catch(() => setBalance(null));
  }, [mustPay]));

  const handlePay = async () => {
    setPaying(true);
    try {
      // The server takes exactly this amount, or nothing when the farmer has just changed the price.
      await apiClient.post(`/orders/${orderId}/pay`, { total: Number(order.totalAmount) });
      Toast.show({ type: 'success', text1: 'Payment received', text2: 'We hold your money until you have the goods.' });
    } catch (error) {
      const changed = error.response?.status === 409;
      const soldOut = (error.response?.data?.code || error.response?.data?.Code) === 'OUT_OF_STOCK';
      Toast.show({
        type: 'error',
        visibilityTime: soldOut ? 7000 : undefined,
        text1: changed ? 'The price has changed' : soldOut ? 'Sold out. You were not charged' : "We couldn't take the payment",
        text2: changed ? 'You were not charged. Check the new total and pay again.' : error.response?.data?.message || 'Check your connection. If the order still asks you to pay, try again.',
      });
    } finally {
      await fetchOrderDetails(true);
      setPaying(false);
    }
  };

  // ─── Handlers ─────────────────────────────────────────────────────────────
  const handleSubmitRatings = async (ratingsData) => {
    setRatingLoading(true);
    try {
      const rateDriver = !sellerDelivers(order);
      if (!ratingsData.sellerRating || (rateDriver && !ratingsData.driverRating)) {
        setModalConfig({ visible: true, type: 'warning', title: 'Ratings Required',
          message: rateDriver ? 'Please rate both the seller and the driver before completing.' : 'Please rate the farmer before completing.',
          buttons: [{ text: 'OK', style: 'cancel' }] });
        return;
      }
      await apiClient.post(`/orders/${orderId}/complete-with-ratings`, {
        SellerRating: ratingsData.sellerRating, SellerReview: ratingsData.sellerReview || '',
        ...(rateDriver ? { DriverRating: ratingsData.driverRating, DriverReview: ratingsData.driverReview || '' } : {}),
      });
      setShowRatingModal(false);
      await fetchOrderDetails(true);
      setModalConfig({ visible: true, type: 'success', title: 'Order complete',
        message: 'Your ratings are saved and payments are on their way.',
        buttons: [{ text: 'Done', onPress: () => setModalConfig(p => ({ ...p, visible: false })) }] });
    } catch (error) {
      const errMsg = error.response?.data?.errors
        ? Object.values(error.response.data.errors)[0][0]
        : (error.response?.data?.message || 'Failed to submit ratings.');
      setModalConfig({ visible: true, type: 'error', title: 'Submission Failed',
        message: errMsg, buttons: [{ text: 'Try Again', style: 'cancel' }] });
    } finally {
      setRatingLoading(false);
    }
  };

  const handleSubmitDispute = async (disputeData) => {
    setDisputeLoading(true);
    try {
      await apiClient.post(`/orders/${orderId}/dispute`, { reason: disputeData.reason, description: disputeData.description });
      setShowDisputeModal(false);
      await fetchOrderDetails(true);
      setModalConfig({ visible: true, type: 'success', title: 'Problem reported',
        message: 'Our team will look into it within 24 to 48 hours.',
        buttons: [{ text: 'OK' }] });
    } catch (error) {
      setModalConfig({ visible: true, type: 'error', title: 'Error',
        message: error.response?.data?.message || 'Failed to submit dispute.',
        buttons: [{ text: 'OK' }] });
    } finally {
      setDisputeLoading(false);
    }
  };

  // ─── Loading ──────────────────────────────────────────────────────────────
  if (!order) {
    return (
      <Screen title="Track order">
        {loadFailed || !orderId ? (
          <EmptyState icon={WifiOff} title="We could not load this order" body="Check your connection and try again." action="Try again" onAction={() => { setLoadFailed(false); fetchOrderDetails(); }} />
        ) : <SkeletonList count={3} height={170} />}
      </Screen>
    );
  }

  // ─── Derived state ────────────────────────────────────────────────────────
  const currentStatus          = order.status || 'Pending';

  const key = keyOf(currentStatus);
  const isArrived = key === 'arrived' || key === 'delivered';
  const byFarmer = sellerDelivers(order);
  const driverPaid = Number(order.driverPayout) > 0;
  const feePaid = paidToFarmer(order);
  // We cannot see the farmer's trip, so the buyer can confirm as soon as the goods are on the way.
  // The server also allows it when a driver forgot to mark the arrival.
  const canConfirm = order.canConfirm ?? (isArrived || (byFarmer && key === 'dispatched'));

  const getSellerName = () => order.sellerName || order.items?.[0]?.product?.sellerName || 'the farmer';
  const getDriverName = () => order.driverName || order.driver?.name || 'the driver';

  // Step timestamps pulled from order object (backend may supply them)

  const status = getStatus(currentStatus);
  const stage = stageOf(currentStatus);
  const finished = stage === DONE;
  const driverName = order.driverName || order.driver?.name;

  const unpaid = isUnpaid(currentStatus);
  const total = Number(order.totalAmount) || 0;
  const shortBy = mustPay && balance != null ? Math.max(0, total - balance) : 0;
  const goodsTotal = (order.items || []).reduce((sum, i) => sum + (i.quantity || 0) * (i.priceAtPurchase || 0), 0);
  const discount = goodsTotal + (Number(order.shippingFee) || 0) - total;

  // The farmer's photo of the actual goods, sent with the delivery price.
  const goodsPhoto = getValidUri(order.goodsPhotoUrl);

  const summary = (
    <Section title={mustPay ? 'What you pay' : 'What you ordered'}>
      {goodsPhoto ? (
        <View style={{ marginBottom: space.md }}>
          <Photo uri={goodsPhoto} style={{ width: '100%', aspectRatio: 4 / 3 }} round={radius.lg} label="The farmer's photo of your goods" />
          <Text variant="small" color="inkSoft" style={{ marginTop: space.xs }}>
            {mustPay ? 'The farmer took this photo of your goods. Check it before you pay.' : "The farmer's photo of your goods."}
          </Text>
        </View>
      ) : null}
      <PriceSummary
        totalLabel={mustPay ? 'Total to pay' : unpaid ? 'Total before delivery' : 'Total'}
        total={total}
        balance={mustPay ? balance : undefined}
        lines={[
          ...(order.items || []).map((item) => [
            `${item.quantity} x ${item.productName || item.product?.label || 'Product'}`,
            money((item.quantity || 0) * (item.priceAtPurchase || 0)),
          ]),
          order.shippingFee != null && ['Delivery', deliveryCost(order)],
          order.shippingFee != null && goodsTotal > 0 && discount > 0.01 && ['Discount', money(-discount), 'success'],
        ]}
      />
      {mustPay ? <Notice tone="success" icon={ShieldCheck} style={{ marginTop: space.md }}>We hold your money safely. The farmer gets it only after you tell us the goods were delivered.</Notice> : null}
      <RowGroup style={{ marginTop: space.md }}>
        <Row icon={FileText} title="Full order details" subtitle="Receiver, payment and cancelling" onPress={() => navigation.navigate('BuyerOrderDetails', { order })} />
      </RowGroup>
    </Section>
  );

  return (
    <Screen
      title="Track order"
      subtitle={orderRef(order.id)}
      right={isPolling ? <Pill label="Live" tone="success" style={{ alignSelf: 'center' }} /> : null}
      refreshing={refreshing}
      onRefresh={() => fetchOrderDetails(false)}
      footer={mustPay ? (
        shortBy > 0
          ? <Button title={`Add ${money(shortBy)} to your wallet`} icon={Plus} variant="accent" onPress={() => navigation.navigate('AddFunds', { amount: shortBy })} />
          : <Button title={`Pay ${money(total)}`} icon={Wallet} loading={paying} onPress={handlePay} />
      ) : canConfirm ? (
        <View style={{ gap: space.sm }}>
          <Button title="Delivered" icon={CheckCircle2} onPress={() => setShowRatingModal(true)} />
          <Button title="Something is wrong" variant="danger" onPress={() => setShowDisputeModal(true)} />
        </View>
      ) : null}
    >
      <Card tone="field" style={{ padding: space.xl }}>
        <Text variant="display" color="onField" accessibilityRole="header">{status.label}</Text>
        <Text color="onFieldSoft" style={{ marginTop: space.xs }}>{(byFarmer && !unpaid && (feePaid ? PAID_HINTS[key] || FARMER_HINTS[key] : FARMER_HINTS[key])) || stage.hint}</Text>
        {key === 'cancelled' ? null : <RoadProgress onField progress={status.progress} style={{ marginTop: space.lg }} />}
        <View style={{ flexDirection: 'row', gap: space.sm, marginTop: space.lg }}>
          <MapPin size={17} color={ui.onField} style={{ marginTop: 3 }} />
          <Text variant="bodyStrong" color="onField" style={{ flex: 1 }}>{order.deliveryAddress || 'No address provided'}</Text>
        </View>
      </Card>

      {isArrived && order.autoPayAt ? (
        <Notice tone="info" icon={Clock} title={`Tell us by ${shortDate(order.autoPayAt)}`} style={{ marginTop: space.md }}>
          {`Tap Delivered or report a problem. After that we pay the ${byFarmer ? 'farmer' : 'farmer and driver'}, and you can no longer report a problem here.`}
        </Notice>
      ) : null}
      {key === 'disputed' ? (
        <Notice tone="danger" icon={AlertOctagon} title="Dispute in progress" style={{ marginTop: space.md }}>
          {driverPaid ? "The driver has been paid. The farmer's money is held until this is settled." : 'Your money is held until this is settled.'}
        </Notice>
      ) : null}
      {key === 'awaitingsellerrating' ? (
        <Notice tone="warning" icon={Clock} title="Waiting for the farmer" style={{ marginTop: space.md }}>
          The driver has been paid. The farmer is paid once they rate you.
        </Notice>
      ) : null}

      {mustPay ? summary : null}

      {byFarmer && !unpaid ? (
        <Section title="Delivery">
          <RowGroup>
            <Row
              icon={Bike}
              tone="field"
              title={order.courierName ? `${order.courierName} delivers this order` : `${order.sellerName || 'The farmer'} delivers this order`}
              subtitle={order.courierName
                ? `Arranged by the farmer. ${order.courierPhone || ''}`
                : feePaid ? (Number(order.shippingFee) > 0 ? 'You already paid for delivery here.' : 'Delivery is free.') : 'Agree the cost and day by phone. It is not part of what you paid here.'}
              lines={3}
              right={(order.courierPhone || order.sellerPhone) ? <IconButton icon={Phone} label="Call about the delivery" size={44} onPress={() => Linking.openURL(`tel:${order.courierPhone || order.sellerPhone}`).catch(() => {})} /> : null}
            />
          </RowGroup>
        </Section>
      ) : null}

      {driverName ? (
        <Section title="Your driver">
          <Card style={{ flexDirection: 'row', alignItems: 'center', gap: space.md }}>
            <IconTile icon={Truck} tone="field" size={46} />
            <View style={{ flex: 1 }}>
              <Text variant="bodyStrong">{driverName}</Text>
              <Text variant="small" color="inkSoft">{vehicleLabel(order.driver?.vehicleType) || 'Delivery driver'}</Text>
            </View>
          </Card>
        </Section>
      ) : null}

      {stage.step ? (
        <Section title="Progress"><Timeline order={order} step={stage.step} finished={finished} /></Section>
      ) : null}

      {mustPay ? null : summary}

      <ProfessionalModal
        visible={modalConfig.visible}
        onClose={() => setModalConfig(p => ({ ...p, visible: false }))}
        type={modalConfig.type} title={modalConfig.title}
        message={modalConfig.message} buttons={modalConfig.buttons}
      />
      <MutualRatingModal
        visible={showRatingModal}
        onClose={() => setShowRatingModal(false)}
        onSubmit={handleSubmitRatings}
        sellerName={getSellerName()} driverName={getDriverName()} rateDriver={!byFarmer}
        loading={ratingLoading}
      />
      <DisputeModal
        visible={showDisputeModal}
        onClose={() => setShowDisputeModal(false)}
        onSubmit={handleSubmitDispute}
        hasDriver={!byFarmer && isArrived}
        loading={disputeLoading}
      />
    </Screen>
  );
}
