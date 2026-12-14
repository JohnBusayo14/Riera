import React, { useState } from 'react';
import { View } from 'react-native';
import Toast from 'react-native-toast-message';
import { useRoute, useNavigation } from '@react-navigation/native';
import { CalendarClock, FileQuestion, HelpCircle } from 'lucide-react-native';
import DocumentSection from './components/DocumentSection';
import PriceSummary from './components/PriceSummary';
import ProfessionalModal from '../components/ProfessionalModal';
import apiClient from '../services/apiClient';
import {
  Button, Card, EmptyState, IconButton, KeyValue, Notice, RouteStops, Screen, Section, StatusPill, Text, space,
} from '../components/ui';
import { dateTime, money, orderRef, shortDate } from '../utils/format';
import { deliveryCost } from '../utils/delivery';
import { isUnpaid } from '../utils/orderStatus';
import { emailSupport } from '../settings/support';

export default function OrderDetailsScreen() {
  const Route = useRoute();
  const Navigation = useNavigation();

  const [isCancelling, setIsCancelling] = useState(false);
  const [confirmCancel, setConfirmCancel] = useState(false);

  const Order = Route.params?.order;
  const Unpaid = isUnpaid(Order?.status);

  const handleCancelOrder = async () => {
    try {
      setIsCancelling(true);
      await apiClient.post(`/orders/${Order.id}/cancel`);
      setConfirmCancel(false);
      Navigation.goBack();
      Toast.show({ type: 'success', text1: 'Order cancelled', text2: Unpaid ? 'You were not charged.' : 'Your money is back in your wallet.' });
    } catch (error) {
      setConfirmCancel(false);
      Toast.show({ type: 'error', text1: "We couldn't cancel this order", text2: error.response?.data?.message || 'Check your connection and try again.' });
    } finally {
      setIsCancelling(false);
    }
  };

  if (!Order) {
    return (
      <Screen title="Order details">
        <EmptyState icon={FileQuestion} title="We could not find this order" body="Open it again from your orders." action="Go back" onAction={() => Navigation.goBack()} />
      </Screen>
    );
  }

  const IsInternational = Order.isInternational;
  const RawStatus = Order.status ? Order.status.toUpperCase().replace(/\s+/g, '') : 'PENDING';

  // The API sends numbers as text, and "100" + "50" is "10050", so convert before adding up.
  const Cost = Number(Order.totalAmount || Order.estimatedCost) || 0;

  const Items = Order.items || [];
  const Shipping = Order.shippingFee == null ? null : Number(Order.shippingFee);
  const ItemsTotal = Items.reduce((sum, i) => sum + (i.priceAtPurchase || 0) * (i.quantity || 0), 0);
  const Discount = Shipping != null && ItemsTotal > 0 ? ItemsTotal + Shipping - Cost : 0;
  const CanCancel = ['REQUESTED', 'AWAITINGPAYMENT', 'PENDING', 'ACCEPTED', 'CONFIRMED', 'PROCESSING'].includes(RawStatus);

  return (
    <Screen
      title="Order details"
      subtitle={orderRef(Order.id)}
      right={<IconButton icon={HelpCircle} label="Email support" variant="secondary" size={44} onPress={() => emailSupport(`Order ${orderRef(Order.id)}`)} />}
    >
      <Card>
        <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: space.md, marginBottom: space.lg }}>
          <Text variant="small" color="inkSoft">{Order.createdAt ? `Placed ${shortDate(Order.createdAt)}` : 'Just placed'}</Text>
          <StatusPill status={Order.status} />
        </View>
        <RouteStops from={Order.pickupLocation || Order.sellerName || Items[0]?.product?.sellerName || 'Seller'} to={Order.deliveryAddress || Order.destination} lines={3} />
      </Card>

      {Order.estimatedArrival ? (
        <Notice tone="info" icon={CalendarClock} title={`Expected ${dateTime(Order.estimatedArrival)}`} style={{ marginTop: space.md }} />
      ) : null}

      <DocumentSection isInternational={IsInternational} docs={Order.documents} />

      {Order.receiverName || Order.receiverPhone ? (
        <Section title="Receiver">
          <Card>
            <KeyValue label="Name" value={Order.receiverName || 'Not given'} />
            <KeyValue label="Phone" value={Order.receiverPhone || 'Not given'} />
          </Card>
        </Section>
      ) : null}

      {Order.produceType || Order.weight ? (
        <Section title="Cargo">
          <Card>
            <KeyValue label="Goods" value={Order.produceType || 'Produce'} />
            <KeyValue label="Weight" value={Order.weight ? `${parseFloat(Order.weight) || Order.weight} kg` : 'Not given'} />
          </Card>
        </Section>
      ) : null}

      <Section title="Payment">
        <PriceSummary
          totalLabel={RawStatus === 'REQUESTED' ? 'Total before delivery' : Unpaid ? 'Total to pay' : 'Total'}
          total={Cost}
          lines={[
            ...Items.map((i) => [`${i.quantity} x ${i.productName || i.product?.label || 'Product'}`, money((i.priceAtPurchase || 0) * (i.quantity || 0))]),
            Shipping != null && ['Delivery', deliveryCost(Order)],
            Discount > 0.01 && ['Discount', money(-Discount), 'success'],
          ]}
        />
      </Section>

      {CanCancel ? (
        <View style={{ marginTop: space.xxl }}>
          <Button title="Cancel this order" variant="danger" onPress={() => setConfirmCancel(true)} />
          <Text variant="small" color="inkSoft" align="center" style={{ marginTop: space.sm }}>{Unpaid ? 'You have not paid anything, so there is nothing to refund.' : 'Your money goes back to your wallet.'}</Text>
        </View>
      ) : null}

      <ProfessionalModal
        visible={confirmCancel}
        onClose={() => setConfirmCancel(false)}
        type="warning"
        title="Cancel this order?"
        message={Unpaid ? 'We will tell the farmer. You have not been charged.' : 'We will put your money back in your wallet.'}
        buttons={[
          { text: 'Keep it', style: 'cancel', disabled: isCancelling },
          { text: 'Cancel order', style: 'destructive', loading: isCancelling, autoClose: false, onPress: handleCancelOrder },
        ]}
      />
    </Screen>
  );
}
