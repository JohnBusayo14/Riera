import React, { useCallback, useState } from 'react';
import { Linking, Platform, View } from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import Toast from 'react-native-toast-message';
import {
  CheckCircle2, Clock, Lock, Navigation, PackageCheck, Phone, Truck, User, WifiOff, XCircle,
} from 'lucide-react-native';
import apiClient from '../services/apiClient';
import ProfessionalModal from '../components/ProfessionalModal';
import { getStatus } from '../utils/orderStatus';
import { money, orderRef, pick, shortDate } from '../utils/format';
import { getValidUri } from '../utils/helpers';
import {
  BigFigure, Button, Card, EmptyState, IconButton, KeyValue, Notice, Photo, RoadProgress, Row, RowGroup, Screen, Section,
  SkeletonList, StatusPill, Text, space,
} from '../components/ui';

const POLL_MS = { Assigned: 6000, Dispatched: 5000, Arrived: 4000, Completed: null, Settled: null, Cancelled: null };
const DEFAULT_POLL_MS = 8000;

/** What is happening now, so the driver always knows whose turn it is. */
const GUIDANCE = {
  Assigned: { tone: 'warning', icon: Clock, title: 'Collect the goods', body: 'The seller marks the order as sent when they hand it over. Then you can start driving.' },
  Dispatched: { tone: 'info', icon: Truck, title: 'You are on the road', body: 'Tap the button below when you reach the buyer.' },
  Arrived: { tone: 'info', icon: Clock, title: 'Waiting for the buyer', body: 'Ask them to confirm in their app that they have the goods.' },
  Completed: { tone: 'success', icon: CheckCircle2, title: 'Delivery complete', body: 'Your pay goes to your wallet.' },
  Settled: { tone: 'success', icon: CheckCircle2, title: 'Delivery complete', body: 'Your pay is in your wallet.' },
  Cancelled: { tone: 'danger', icon: XCircle, title: 'This order was cancelled', body: 'You do not need to deliver it.' },
};

const DriverOrderDetails = ({ route, navigation }) => {
  const { orderId, offerId } = route.params || {};
  const [loading, setLoading] = useState(true);
  const [order, setOrder] = useState(null);
  const [processing, setProcessing] = useState(null); // the action being sent
  const [confirmDecline, setConfirmDecline] = useState(false);

  const status = pick(order, 'status');

  const fetchOrderDetails = useCallback(async () => {
    if (!orderId) { setLoading(false); return; }
    try {
      const response = await apiClient.get(`/driver/order-details/${orderId}`);
      setOrder(response.data);
    } catch (error) {
      console.error('Fetch Details Error:', error);
    } finally {
      setLoading(false);
    }
  }, [orderId]);

  useFocusEffect(useCallback(() => { fetchOrderDetails(); }, [fetchOrderDetails]));

  const interval = status in POLL_MS ? POLL_MS[status] : DEFAULT_POLL_MS;
  useFocusEffect(useCallback(() => {
    if (!interval) return undefined;
    const timer = setInterval(fetchOrderDetails, interval);
    return () => clearInterval(timer);
  }, [interval, fetchOrderDetails]));

  const send = async (name, request, failure) => {
    setProcessing(name);
    try {
      await request();
      return true;
    } catch (error) {
      Toast.show({ type: 'error', text1: failure, text2: pick(error.response?.data, 'message') || 'Check your connection and try again.' });
      return false;
    } finally {
      setProcessing(null);
    }
  };

  const handleAcceptOffer = async () => {
    if (!await send('accept', () => apiClient.post(`/driver/offers/${offerId}/accept`), "We couldn't accept the offer")) return;
    Toast.show({ type: 'success', text1: 'The job is yours', text2: 'Go and collect the goods from the seller.' });
    fetchOrderDetails();
  };

  const handleRejectOffer = async () => {
    const ok = await send('decline', () => apiClient.post(`/driver/offers/${offerId}/reject`), "We couldn't decline the offer");
    setConfirmDecline(false);
    if (!ok) return;
    Toast.show({ type: 'info', text1: 'Offer declined' });
    navigation.goBack();
  };

  const handleArrived = async () => {
    if (!await send('arrived', () => apiClient.post(`/driver/orders/${orderId}/progress`, { status: 'Arrived' }), "We couldn't update the delivery")) return;
    Toast.show({ type: 'success', text1: 'Marked as arrived', text2: 'We have told the buyer.' });
    fetchOrderDetails();
  };

  if (loading || !order) {
    return (
      <Screen title="Delivery">
        {loading ? <SkeletonList count={4} height={130} /> : (
          <EmptyState icon={WifiOff} title="We couldn't open this delivery" body="The offer may have run out, or your connection dropped." action="Try again" onAction={() => { setLoading(true); fetchOrderDetails(); }} />
        )}
      </Screen>
    );
  }

  const logistics = pick(order, 'logistics') || {};
  const delivery = pick(order, 'delivery') || {};
  const customer = pick(order, 'customer') || {};
  const items = pick(order, 'items') || [];

  const payout = pick(logistics, 'driverPayout') || pick(logistics, 'shippingFee') || 0;
  const platformFee = Number(pick(logistics, 'platformFee')) || 0;
  const receiverName = pick(delivery, 'receiverName') || pick(customer, 'name') || 'Buyer';
  const receiverPhone = pick(delivery, 'receiverPhone');
  const address = pick(delivery, 'address');
  const isOffer = ['Pending', 'Accepted', 'Confirmed'].includes(status) && !pick(order, 'driverId');
  const help = GUIDANCE[status];

  const openInMaps = () => Linking.openURL(Platform.select({
    ios: `maps:0,0?q=${encodeURIComponent(address)}`,
    default: `geo:0,0?q=${encodeURIComponent(address)}`,
  })).catch(() => {});

  const footer = isOffer ? (
    <View style={{ flexDirection: 'row', gap: space.md }}>
      <Button title="Decline" variant="danger" disabled={!!processing} onPress={() => setConfirmDecline(true)} />
      <Button title="Accept this job" grow loading={processing === 'accept'} disabled={!!processing} onPress={handleAcceptOffer} />
    </View>
  ) : status === 'Dispatched' ? (
    <Button title="I have arrived" icon={PackageCheck} variant="accent" loading={processing === 'arrived'} onPress={handleArrived} />
  ) : null;

  return (
    <Screen title={isOffer ? 'New offer' : 'Delivery'} subtitle={orderRef(orderId)} footer={footer}>
      <Card tone="field">
        <BigFigure label="You earn" value={money(payout)} align="flex-start" right={isOffer ? null : <StatusPill status={status} />} />
        {isOffer || !getStatus(status).progress ? null : <RoadProgress onField progress={getStatus(status).progress} style={{ marginTop: space.lg }} />}
      </Card>

      {isOffer ? (
        <Notice tone="warning" icon={Clock} title="Answer soon" style={{ marginTop: space.md }}>Offers run out after 2 minutes.</Notice>
      ) : help ? (
        <Notice tone={help.tone} icon={help.icon} title={help.title} style={{ marginTop: space.md }}>{help.body}</Notice>
      ) : null}

      <Section title="Deliver to">
        <Card>
          <Text variant="heading">{address || 'Address not given'}</Text>
          {!isOffer && address ? (
            <Button title="Start navigation" icon={Navigation} variant="soft" onPress={openInMaps} style={{ marginTop: space.lg }} />
          ) : null}
        </Card>
        <RowGroup style={{ marginTop: space.md }}>
          <Row
            icon={isOffer ? Lock : User}
            title={receiverName}
            subtitle={isOffer ? 'You get their number once you accept' : receiverPhone || 'No phone number'}
            right={!isOffer && receiverPhone ? <IconButton icon={Phone} label={`Call ${receiverName}`} size={44} onPress={() => Linking.openURL(`tel:${receiverPhone}`).catch(() => {})} /> : null}
          />
        </RowGroup>
      </Section>

      <Section title="What you carry">
        <RowGroup>
          {items.map((item, index) => {
            const weight = parseFloat(pick(item, 'weight'));
            return (
              <Row
                key={index}
                leading={<Photo uri={getValidUri(pick(item, 'imageUrl'))} style={{ width: 48, height: 48 }} />}
                title={pick(item, 'productName') || 'Product'}
                subtitle={[pick(item, 'gaugeLabel'), weight ? `${weight} kg each` : null].filter(Boolean).join(' · ') || undefined}
                value={`x ${pick(item, 'quantity')}`}
              />
            );
          })}
        </RowGroup>
      </Section>

      <Section title="Details">
        <Card>
          <KeyValue label="Sent by" value={pick(logistics, 'courierName') || 'Marketplace seller'} />
          {pick(order, 'createdAt') ? <KeyValue label="Ordered" value={shortDate(pick(order, 'createdAt'))} /> : null}
          {platformFee > 0 ? <KeyValue label="Delivery fee" value={money(pick(logistics, 'shippingFee'))} /> : null}
          {platformFee > 0 ? <KeyValue label="Our fee" value={money(-platformFee)} /> : null}
        </Card>
      </Section>

      <ProfessionalModal
        visible={confirmDecline}
        onClose={() => setConfirmDecline(false)}
        type="warning"
        title="Decline this job?"
        message="The seller will offer it to another driver."
        buttons={[
          { text: 'Go back', style: 'cancel', disabled: !!processing },
          { text: 'Decline', style: 'destructive', loading: processing === 'decline', autoClose: false, onPress: handleRejectOffer },
        ]}
      />
    </Screen>
  );
};

export default DriverOrderDetails;
