import React, { useCallback, useMemo, useState } from 'react';
import { FlatList, Linking, Platform, Pressable, RefreshControl, View } from 'react-native';
import { useFocusEffect, useNavigation } from '@react-navigation/native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { CheckCircle2, MapPinned, Phone, SearchX, WifiOff } from 'lucide-react-native';
import { useTheme } from '../context/ThemeContext';
import apiClient from '../services/apiClient';
import { getStatus, isUnpaid } from '../utils/orderStatus';
import { money, orderRef, pick, timeAgo } from '../utils/format';
import { sellerDelivers } from '../utils/delivery';
import {
  Button, Card, ChipRow, EmptyState, Screen, SkeletonList, StatusPill, TearLine, Text, space,
} from '../components/ui';

const orderId = (order) => pick(order, 'orderId') || pick(order, 'id');
const buyerPays = (order) => !!getStatus(pick(order, 'status')).buyerPays;
const isNew = (order) => getStatus(pick(order, 'status')).progress < 0.2 && !buyerPays(order);
const isMoving = (order) => getStatus(pick(order, 'status')).progress >= 0.6;

const FILTERS = [
  { id: 'all', label: 'All', test: () => true },
  { id: 'new', label: 'New', test: isNew },
  { id: 'pay', label: 'Waiting for payment', test: buyerPays },
  { id: 'send', label: 'To send', test: (o) => !isNew(o) && !isMoving(o) && !buyerPays(o) },
  { id: 'road', label: 'On the road', test: isMoving },
];

const openInMaps = (address) => Linking.openURL(Platform.select({
  ios: `maps:0,0?q=${encodeURIComponent(address)}`,
  default: `geo:0,0?q=${encodeURIComponent(address)}`,
})).catch(() => {});

function OrderCard({ order, onOpen }) {
  const shipping = pick(order, 'shippingDetails') || {};
  const address = pick(shipping, 'address') || pick(order, 'deliveryAddress');
  const unpaid = isUnpaid(pick(order, 'status'));
  const customer = unpaid ? 'New buyer' : pick(shipping, 'customerName') || pick(order, 'receiverName') || 'Buyer';
  const phone = pick(shipping, 'phone') || pick(shipping, 'receiverPhone') || pick(order, 'receiverPhone');
  const items = pick(order, 'items') || [];
  const contents = items.map((i) => `${pick(i, 'quantity')} x ${pick(i, 'productName')}`).join(', ');

  return (
    <Card>
      <Pressable
        onPress={onOpen}
        accessibilityRole="button"
        accessibilityLabel={`Open order ${orderRef(orderId(order))} for ${customer}`}
        style={({ pressed }) => ({ opacity: pressed ? 0.7 : 1 })}
      >
        <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: space.md }}>
          <Text variant="figure">{orderRef(orderId(order))}</Text>
          <StatusPill status={pick(order, 'status')} />
        </View>
        {contents ? <Text numberOfLines={2} style={{ marginTop: space.sm }}>{contents}</Text> : null}
        <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-end', gap: space.md, marginTop: space.sm }}>
          <View style={{ flex: 1 }}>
            <Text variant="bodyStrong" numberOfLines={1}>{customer}</Text>
            {sellerDelivers(order) && !unpaid ? <Text variant="smallStrong">You deliver this one</Text> : null}
            <Text variant="small" color="inkSoft" numberOfLines={2}>{unpaid ? 'You see their details once they pay' : address || 'No address given'}</Text>
          </View>
          <View style={{ alignItems: 'flex-end' }}>
            <Text variant="bodyStrong">{money(pick(order, 'totalAmount'))}</Text>
            <Text variant="small" color="inkSoft">{timeAgo(pick(order, 'createdAt'))}</Text>
          </View>
        </View>
      </Pressable>
      <TearLine />
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: space.sm }}>
        <Button size="sm" variant={isNew(order) ? 'primary' : 'soft'} title={isNew(order) ? (unpaid ? 'Set delivery price' : 'Review order') : 'Open order'} onPress={onOpen} style={{ flexGrow: 1 }} />
        {phone || address ? (
          <View style={{ flexDirection: 'row', flexGrow: 1, gap: space.sm }}>
            {phone ? <Button size="sm" variant="soft" icon={Phone} title="Call" onPress={() => Linking.openURL(`tel:${phone}`).catch(() => {})} style={{ flexGrow: 1 }} /> : null}
            {address ? <Button size="sm" variant="soft" icon={MapPinned} title="Map" onPress={() => openInMaps(address)} style={{ flexGrow: 1 }} /> : null}
          </View>
        ) : null}
      </View>
    </Card>
  );
}

const ActiveOrders = () => {
  const navigation = useNavigation();
  const insets = useSafeAreaInsets();
  const { ui } = useTheme();
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [failed, setFailed] = useState(false);
  const [filter, setFilter] = useState('all');

  const fetchActiveOrders = useCallback(async () => {
    try {
      const response = await apiClient.get('/seller/orders/active');
      setOrders(Array.isArray(response.data) ? response.data : []);
      setFailed(false);
    } catch (err) {
      console.error('Fulfillment Fetch Error:', err);
      setFailed(true);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useFocusEffect(useCallback(() => { fetchActiveOrders(); }, [fetchActiveOrders]));

  const options = useMemo(() => FILTERS.map(({ id, label, test }) => ({ id, label, count: orders.filter(test).length })), [orders]);
  const shown = orders.filter(FILTERS.find((f) => f.id === filter).test);

  return (
    <Screen
      title="Orders to fill"
      headerContent={orders.length ? <ChipRow options={options} value={filter} onChange={setFilter} style={{ marginTop: space.md }} /> : null}
      scroll={false}
    >
      {loading ? (
        <View style={{ paddingHorizontal: space.gutter, paddingTop: space.sm }}><SkeletonList count={3} height={190} /></View>
      ) : (
        <FlatList
          data={shown}
          keyExtractor={(item, i) => String(orderId(item) || i)}
          renderItem={({ item }) => <OrderCard order={item} onOpen={() => navigation.navigate('SellerOrderDetails', { orderId: orderId(item) })} />}
          style={{ flex: 1 }}
          contentContainerStyle={{ paddingHorizontal: space.gutter, paddingTop: space.xs, paddingBottom: insets.bottom + space.xxl, gap: space.md }}
          showsVerticalScrollIndicator={false}
          refreshControl={<RefreshControl refreshing={refreshing} onRefresh={() => { setRefreshing(true); fetchActiveOrders(); }} tintColor={ui.link} colors={[ui.primary]} />}
          ListEmptyComponent={failed ? (
            <EmptyState icon={WifiOff} title="We couldn't load your orders" body="Check your connection and try again." action="Try again" onAction={() => { setLoading(true); fetchActiveOrders(); }} />
          ) : orders.length ? (
            <EmptyState icon={SearchX} title="None at this stage" action="Show all orders" onAction={() => setFilter('all')} />
          ) : (
            <EmptyState icon={CheckCircle2} title="You're all caught up" body="New orders show here as soon as a buyer places one." />
          )}
        />
      )}
    </Screen>
  );
};

export default ActiveOrders;
