import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Linking, Platform, View } from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import Toast from 'react-native-toast-message';
import {
  AlertTriangle, CheckCircle2, Clock, Lock, MapPinned, PackageCheck, Phone, Search, Star, Truck, User, WifiOff,
} from 'lucide-react-native';
import { useTheme } from '../context/ThemeContext';
import apiClient from '../services/apiClient';
import ProfessionalModal from '../components/ProfessionalModal';
import RatingInput from '../components/RatingInput';
import { getStatus, isUnpaid } from '../utils/orderStatus';
import { money, orderRef, pick } from '../utils/format';
import { paidToFarmer, sellerDelivers } from '../utils/delivery';
import { getValidUri } from '../utils/helpers';
import { toUpload } from '../utils/pickImage';
import DeliveryFallback from './components/DeliveryFallback';
import DeliveryPriceSheet from './components/DeliveryPriceSheet';
import {
  BigFigure, Button, Card, EmptyState, IconButton, KeyValue, Notice, Photo, RoadProgress, Row, RowGroup, Screen, Section, Sheet,
  SkeletonList, StatusPill, TearLine, Text, radius, space,
} from '../components/ui';

const COMMISSION = 0.05;

// Keys match statusKey(). A finished order stops asking the server.
const POLL_MS = {
  requested: 8000, awaitingpayment: 5000,
  pending: 5000, accepted: 6000, confirmed: 6000, assigned: 5000, dispatched: 5000, shipped: 5000, intransit: 5000,
  arrived: 4000, delivered: 4000, awaitingsellerrating: 4000, disputed: 10000,
};
const statusKey = (status) => String(status || 'Pending').toLowerCase().replace(/[^a-z]/g, '');

/** What the seller should do or expect at each stage. */
const guidance = (key, hasDriver, payout, selfDeliver, feePaid) => {
  if (key === 'requested') return { tone: 'warning', icon: PackageCheck, title: 'New order, waiting for you', body: 'Check you have the stock, then set the delivery price to accept it. The buyer pays after that.' };
  if (key === 'awaitingpayment') return { tone: 'info', icon: Clock, title: 'Waiting for the buyer to pay', body: 'Do not send anything yet. We will tell you when they have paid.' };
  if (selfDeliver && feePaid) {
    if (['accepted', 'confirmed', 'processing'].includes(key)) return { tone: 'info', icon: Truck, title: 'You arrange this delivery', body: 'Mark it as sent when the goods leave. You are paid once the buyer confirms they have them.' };
    if (key === 'dispatched') return { tone: 'info', icon: Truck, title: 'On its way', body: 'Mark it as delivered when the buyer has the goods.' };
  } else if (selfDeliver) {
    if (key === 'pending') return { tone: 'warning', icon: Truck, title: 'The buyer wants you to deliver', body: 'Call them to agree the delivery cost and day. Accept only if you can bring the goods yourself.' };
    if (['accepted', 'confirmed'].includes(key)) return { tone: 'info', icon: Truck, title: 'You deliver this order', body: 'Mark it as sent when you set off. The buyer pays you for the delivery directly.' };
    if (key === 'dispatched') return { tone: 'info', icon: Truck, title: 'You are on your way', body: 'Mark it as delivered when the buyer has the goods.' };
  }
  if (key === 'pending') return { tone: 'warning', icon: PackageCheck, title: 'New order, waiting for you', body: 'Check you have the stock, then accept it.' };
  if (['accepted', 'confirmed', 'assigned'].includes(key)) {
    return hasDriver
      ? { tone: 'info', icon: Truck, title: 'Your driver is ready', body: 'Hand over the goods, then mark the order as sent.' }
      : { tone: 'warning', icon: Search, title: 'Find a driver next', body: 'You need a driver before you can send this order.' };
  }
  if (['dispatched', 'shipped', 'intransit'].includes(key)) return { tone: 'info', icon: Truck, title: 'On its way to the buyer', body: 'This page updates on its own.' };
  if (['arrived', 'delivered'].includes(key)) return { tone: 'success', icon: PackageCheck, title: 'It has arrived', body: 'We are waiting for the buyer to confirm they have it.' };
  if (key === 'awaitingsellerrating') return { tone: 'success', icon: Star, title: 'Rate the buyer to get paid', body: `${money(payout)} is released as soon as you do.` };
  if (key === 'disputed') return { tone: 'danger', icon: AlertTriangle, title: 'The buyer raised a problem', body: 'Your payment is held while our team looks into it. We will let you know the outcome.' };
  if (['completed', 'settled'].includes(key)) return { tone: 'success', icon: CheckCircle2, title: 'Order complete', body: `${money(payout)} was paid to your wallet.` };
  return null;
};

/** One sentence under the bill about what the buyer pays or paid. */
const paymentNote = (key, total, fee, agreedOutside) => {
  if (key === 'requested') return `The buyer pays ${money(total)} for the goods, plus the delivery price you set.`;
  const delivery = fee > 0 ? `including ${money(fee)} for delivery` : 'with free delivery';
  if (key === 'awaitingpayment') return `The buyer is asked for ${money(total)}, ${delivery}.${fee > 0 ? ' If you deliver it yourself or use your own courier, you keep all of the delivery money.' : ''}`;
  if (agreedOutside) return `The buyer paid ${money(total)} for the goods. Your delivery cost is not included, so agree it with them directly.`;
  return `The buyer paid ${money(total)}, ${delivery}.`;
};

export default function SellerOrderDetails({ route, navigation }) {
  const { ui } = useTheme();
  const orderId = route.params?.orderId || route.params?.id;

  const [order, setOrder] = useState(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [processing, setProcessing] = useState(null); // the action being sent
  const [confirmDecline, setConfirmDecline] = useState(false);
  const [rating, setRating] = useState(0);
  const [review, setReview] = useState('');
  const [showRating, setShowRating] = useState(false);
  const [showPrice, setShowPrice] = useState(false);
  const [tip, setTip] = useState(null); // distance, weight, area and a suggested delivery price
  const intervalRef = useRef(null);

  const status = pick(order, 'status') || 'Pending';
  const key = statusKey(status);
  const unpaid = !!order && isUnpaid(status);

  const fetchOrder = useCallback(async () => {
    if (!orderId) { setLoading(false); return; }
    try {
      const res = await apiClient.get(`/seller/orders/${orderId}`);
      setOrder(res.data);
    } catch (err) {
      console.error('Fetch error:', err);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [orderId]);

  useFocusEffect(useCallback(() => { fetchOrder(); }, [fetchOrder]));

  // Without it the farmer can still type a price, so a failure stays quiet.
  useEffect(() => {
    if (unpaid) apiClient.get(`/orders/${orderId}/delivery-price`).then((res) => setTip(res.data)).catch(() => {});
  }, [unpaid, orderId]);

  // Keeps the page current while it is open. Leaving it stops the timer.
  const interval = order ? POLL_MS[key] : null;
  useFocusEffect(useCallback(() => {
    if (!interval) return undefined;
    intervalRef.current = setInterval(fetchOrder, interval);
    return () => clearInterval(intervalRef.current);
  }, [interval, fetchOrder]));
  useEffect(() => () => clearInterval(intervalRef.current), []);

  const send = async (name, request, success, failure) => {
    setProcessing(name);
    try {
      await request();
      await fetchOrder();
      Toast.show({ type: 'success', text1: success });
      return true;
    } catch (err) {
      console.error(`${name} error:`, err);
      const data = err.response?.data;
      Toast.show({ type: 'error', text1: failure, text2: pick(data, 'message') || 'Check your connection and try again.' });
      return false;
    } finally {
      setProcessing(null);
    }
  };

  const handleAccept = () => send('accept', () => apiClient.post(`/seller/orders/${orderId}/action`, { action: 'confirm' }), 'Order accepted', "We couldn't accept the order");
  // The photo goes first: the server won't take a price without one.
  const handlePrice = async (deliveryPrice, newPhoto) => {
    const ok = await send('price', async () => {
      if (newPhoto) {
        const body = new FormData();
        body.append('photo', toUpload(newPhoto));
        await apiClient.post(`/seller/orders/${orderId}/goods-photo`, body, { headers: { 'Content-Type': 'multipart/form-data' }, timeout: 90000 });
      }
      await apiClient.post(`/seller/orders/${orderId}/action`, { action: 'confirm', deliveryPrice });
    }, 'Price and photo sent to the buyer', "We couldn't send the price");
    if (ok) setShowPrice(false);
  };
  const handleDecline = async () => {
    await send('decline', () => apiClient.post(`/seller/orders/${orderId}/action`, { action: 'cancel' }), 'Order declined', "We couldn't decline the order");
    setConfirmDecline(false);
  };
  const handleDispatch = () => send('dispatch', () => apiClient.post(`/seller/orders/${orderId}/dispatch`), 'Order is on its way', "We couldn't send the order");
  const handleArrived = () => send('arrived', () => apiClient.post(`/seller/orders/${orderId}/arrived`), 'Marked as delivered', "We couldn't update the order");
  const handleRate = async () => {
    const ok = await send('rate', () => apiClient.post(`/seller/orders/${orderId}/rate-buyer`, { buyerRating: rating, buyerReview: review }), 'Thank you. Your payment is released', "We couldn't save your rating");
    if (ok) setShowRating(false);
  };
  const handleFindDriver = () => navigation.navigate('DriverSearch', {
    orderId,
    shippingFee: pick(order, 'shippingFee'),
    orderLat: pick(order, 'latitude'),
    orderLng: pick(order, 'longitude'),
  });

  if (loading || !order) {
    return (
      <Screen title="Order">
        {loading ? <SkeletonList count={4} height={130} /> : (
          <EmptyState icon={WifiOff} title="We couldn't load this order" body="Check your connection and try again." action="Try again" onAction={() => { setLoading(true); fetchOrder(); }} />
        )}
      </Screen>
    );
  }

  const shippingFee = Number(pick(order, 'shippingFee') || pick(order, 'logisticsFee') || 0);
  const total = Number(pick(order, 'totalAmount') || 0);
  // From the items, not the total: a coupon lowers what the buyer pays, never what the farmer earns.
  const itemsTotal = (pick(order, 'items') || []).reduce((sum, i) => sum + Number(pick(i, 'priceAtPurchase') || 0) * Number(pick(i, 'quantity') || 0), 0);
  const feePaid = paidToFarmer(order);
  const deliveryEarned = feePaid ? shippingFee : 0;
  // Our 5% is on the goods only. Delivery the farmer does, or pays their own courier for, is theirs in full.
  const commission = Number((itemsTotal * COMMISSION).toFixed(2));
  const payout = Number((itemsTotal + deliveryEarned - commission).toFixed(2));
  const items = pick(order, 'items') || [];

  const receiverName = pick(order, 'receiverName') || 'Buyer';
  const receiverPhone = pick(order, 'receiverPhone');
  const address = pick(order, 'deliveryAddress');
  const goodsPhoto = getValidUri(pick(order, 'goodsPhotoUrl'));
  const hasDriver = !!pick(order, 'driverId');
  const driverName = pick(order, 'driverName');
  const onTheRoad = ['dispatched', 'shipped', 'intransit', 'arrived', 'delivered'].includes(key);
  const readyToSend = ['accepted', 'confirmed', 'processing', 'assigned'].includes(key);
  const canRearrange = readyToSend && !hasDriver && shippingFee > 0;
  const selfDeliver = sellerDelivers(order);
  const help = guidance(key, hasDriver, payout, selfDeliver, feePaid);

  const openMap = () => Linking.openURL(Platform.select({
    ios: `maps:0,0?q=${encodeURIComponent(address)}`,
    default: `geo:0,0?q=${encodeURIComponent(address)}`,
  })).catch(() => {});

  const footer = unpaid ? (
    <View style={{ flexDirection: 'row', gap: space.md }}>
      <Button title="Decline" variant="danger" disabled={!!processing} onPress={() => setConfirmDecline(true)} />
      <Button title={key === 'requested' ? 'Set delivery price' : 'Change price'} grow variant={key === 'requested' ? 'primary' : 'soft'} disabled={!!processing} onPress={() => setShowPrice(true)} />
    </View>
  ) : key === 'pending' ? (
    <View style={{ flexDirection: 'row', gap: space.md }}>
      <Button title="Decline" variant="danger" disabled={!!processing} onPress={() => setConfirmDecline(true)} />
      <Button title="Accept order" grow loading={processing === 'accept'} disabled={!!processing} onPress={handleAccept} />
    </View>
  ) : readyToSend ? (
    hasDriver || selfDeliver
      ? <Button title="Mark as sent" icon={Truck} loading={processing === 'dispatch'} onPress={handleDispatch} />
      : <Button title="Find a driver" icon={Search} onPress={handleFindDriver} />
  ) : selfDeliver && key === 'dispatched' ? (
    <Button title="Mark as delivered" icon={PackageCheck} loading={processing === 'arrived'} onPress={handleArrived} />
  ) : key === 'awaitingsellerrating' ? (
    <Button title="Rate the buyer" icon={Star} variant="accent" onPress={() => setShowRating(true)} />
  ) : null;

  return (
    <Screen
      title={`Order ${orderRef(orderId)}`}
      refreshing={refreshing}
      onRefresh={() => { setRefreshing(true); fetchOrder(); }}
      footer={footer}
    >
      <Card tone="field">
        <View style={{ flexDirection: 'row', marginBottom: space.sm }}><StatusPill status={status} /></View>
        <BigFigure label="You earn" value={money(payout)} align="flex-start" />
        {getStatus(status).progress > 0 ? <RoadProgress onField progress={getStatus(status).progress} style={{ marginTop: space.lg }} /> : null}
      </Card>

      {help ? <Notice tone={help.tone} icon={help.icon} title={help.title} style={{ marginTop: space.md }}>{help.body}</Notice> : null}

      <Section title="What to pack">
        <RowGroup>
          {items.map((item, i) => {
            const quantity = pick(item, 'quantity') || 0;
            const price = Number(pick(item, 'priceAtPurchase') || 0);
            const size = pick(item, 'gaugeLabel');
            return (
              <Row
                key={i}
                leading={<Photo uri={getValidUri(pick(item, 'imageUrl'))} style={{ width: 48, height: 48 }} />}
                title={pick(item, 'productName') || pick(item, 'name') || 'Product'}
                subtitle={[`${quantity} x ${money(price)}`, size].filter(Boolean).join(' · ')}
                value={money(quantity * price)}
              />
            );
          })}
        </RowGroup>
        {goodsPhoto ? (
          <View style={{ marginTop: space.md }}>
            <Photo uri={goodsPhoto} style={{ width: '100%', aspectRatio: 4 / 3 }} round={radius.lg} label="Your photo of the goods" />
            <Text variant="small" color="inkSoft" style={{ marginTop: space.xs }}>
              {unpaid ? 'The buyer sees this photo with your price. Change it when you change the price.' : 'The photo the buyer saw before paying.'}
            </Text>
          </View>
        ) : null}
      </Section>

      <Section title="Deliver to">
        {unpaid ? (
          <RowGroup>
            {address || tip?.address || tip?.area ? (
              <Row
                icon={MapPinned}
                title={address || tip?.address || tip?.area}
                subtitle={[tip?.distanceKm && `${tip.distanceKm} km by road`, Number(tip?.weightKg) > 0 && `${tip.weightKg} kg to carry`, 'Open in maps'].filter(Boolean).join(' · ')}
                onPress={() => Linking.openURL(Platform.select({
                  ios: `maps:0,0?q=${encodeURIComponent(address || tip?.address || tip?.area)}`,
                  default: `geo:0,0?q=${encodeURIComponent(address || tip?.address || tip?.area)}`,
                })).catch(() => {})}
              />
            ) : null}
            <Row icon={Lock} title="Name and phone are hidden" subtitle="You see who the buyer is once they pay." />
          </RowGroup>
        ) : (
          <RowGroup>
            <Row
              icon={User}
              title={receiverName}
              subtitle={receiverPhone || 'No phone number'}
              right={receiverPhone ? <IconButton icon={Phone} label={`Call ${receiverName}`} size={44} onPress={() => Linking.openURL(`tel:${receiverPhone}`).catch(() => {})} /> : null}
            />
            {address ? <Row icon={MapPinned} title={address} subtitle="Open in maps" onPress={openMap} /> : null}
          </RowGroup>
        )}
      </Section>

      {hasDriver || driverName ? (
        <Section title="Driver">
          <RowGroup>
            <Row icon={Truck} tone="field" title={driverName || 'Driver assigned'} subtitle={onTheRoad ? 'On the way to the buyer' : 'Waiting to collect from you'} />
          </RowGroup>
        </Section>
      ) : null}

      {canRearrange && !selfDeliver ? <DeliveryFallback orderId={orderId} fee={shippingFee} onDone={fetchOrder} /> : null}

      {selfDeliver && feePaid && !unpaid ? (
        <Section title="Delivery">
          <RowGroup>
            <Row icon={Truck} tone="field" title={pick(order, 'courierName') || 'You are delivering'} subtitle={pick(order, 'courierPhone') || (shippingFee > 0 ? `${money(shippingFee)} delivery fee` : 'Free delivery')} />
            {canRearrange ? (
              <Row
                icon={Search}
                title="Find a RieRa driver instead"
                onPress={() => send('delivery', () => apiClient.post(`/seller/orders/${orderId}/delivery`, { by: 'RIERA' }), 'Now looking for a RieRa driver', "We couldn't change the delivery")}
              />
            ) : null}
          </RowGroup>
        </Section>
      ) : null}

      <Section title="Your payment">
        <Card>
          <KeyValue label="Goods" value={money(itemsTotal)} />
          {feePaid && shippingFee > 0 ? <KeyValue label="Delivery" value={money(shippingFee)} /> : null}
          <KeyValue label="Our fee (5% of goods)" value={money(-commission)} />
          <TearLine />
          <KeyValue strong label="You earn" value={money(payout)} />
          <Text variant="small" color="inkSoft" style={{ marginTop: space.xs }}>
            {paymentNote(key, total, shippingFee, selfDeliver && !feePaid)}
          </Text>
        </Card>
      </Section>

      <ProfessionalModal
        visible={confirmDecline}
        onClose={() => setConfirmDecline(false)}
        type="warning"
        title="Decline this order?"
        message={unpaid ? "We tell the buyer. They have not paid, so there is nothing to refund. You can't undo this." : `${receiverName} gets their money back straight away. You can't undo this.`}
        buttons={[
          { text: 'Keep order', style: 'cancel', disabled: !!processing },
          { text: 'Decline', style: 'destructive', loading: processing === 'decline', autoClose: false, onPress: handleDecline },
        ]}
      />

      <DeliveryPriceSheet
        visible={showPrice && unpaid}
        onClose={() => setShowPrice(false)}
        goods={total - shippingFee}
        current={key === 'awaitingpayment' ? shippingFee : null}
        tip={tip}
        address={address}
        photo={pick(order, 'goodsPhotoUrl')}
        saving={processing === 'price'}
        onSend={handlePrice}
      />

      <Sheet
        visible={showRating}
        onClose={() => setShowRating(false)}
        title="Rate the buyer"
        subtitle={`This releases ${money(payout)} to your wallet`}
        footer={<Button title="Submit and get paid" disabled={!rating} loading={processing === 'rate'} onPress={handleRate} />}
      >
        <View style={{ borderTopWidth: 1, borderTopColor: ui.line, paddingTop: space.lg }}>
          <RatingInput rating={rating} onRating={setRating} review={review} onReview={setReview} placeholder="Easy to reach, ready to receive" />
        </View>
      </Sheet>
    </Screen>
  );
}
