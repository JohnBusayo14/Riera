import React, { useState, useMemo, useEffect, useCallback } from 'react';
import { View } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { MapPin, Package, WifiOff } from 'lucide-react-native';
import { useTheme } from '../context/ThemeContext';
import apiClient from '../services/apiClient';
import {
  Card, ChipRow, EmptyState, Photo, Screen, SearchField, SkeletonList, StatusPill, Text, space,
} from '../components/ui';
import { money, orderRef, pick as getVal, shortDate } from '../utils/format';
import { getValidUri } from '../utils/helpers';
import { getStatus } from '../utils/orderStatus';

const statusLabel = (order) => getStatus(getVal(order, 'status')).label;

function OrderCard({ order, onPress }) {
  const { ui } = useTheme();
  const items = getVal(order, 'items') || [];
  const firstItem = items[0] || {};
  const name = getVal(firstItem, 'productName') || 'Marketplace order';
  const more = items.length - 1;
  return (
    <Card onPress={onPress} accessibilityLabel={`${name}, ${statusLabel(order)}, ${money(getVal(order, 'totalAmount'))}`}>
      <View style={{ flexDirection: 'row', gap: space.md }}>
        <Photo uri={getValidUri(getVal(firstItem, 'imageUrl') || getVal(firstItem, 'image'))} icon={Package} style={{ width: 64, height: 64 }} />
        <View style={{ flex: 1 }}>
          <View style={{ flexDirection: 'row', alignItems: 'flex-start', gap: space.sm }}>
            <Text variant="bodyStrong" style={{ flex: 1 }} numberOfLines={2}>{name}</Text>
            <Text variant="figure">{money(getVal(order, 'totalAmount'))}</Text>
          </View>
          <Text variant="small" color="inkSoft">
            {[more > 0 && `and ${more} more`, orderRef(getVal(order, 'id')), shortDate(getVal(order, 'createdAt'))].filter(Boolean).join('  ')}
          </Text>
        </View>
      </View>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.sm, marginTop: space.md }}>
        <StatusPill status={getVal(order, 'status')} />
        <View style={{ flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'flex-end', gap: 4 }}>
          <MapPin size={14} color={ui.inkFaint} />
          <Text variant="small" color="inkSoft" numberOfLines={1} style={{ flexShrink: 1 }}>{getVal(order, 'deliveryAddress') || 'Address not set'}</Text>
        </View>
      </View>
    </Card>
  );
}

// ─── Theme builder — mirrors DriverDashboard exactly ─────────────────────────────

export default function OrderHistoryScreen() {
  const Navigation = useNavigation();

  const [DbOrders, setDbOrders] = useState([]);
  const [Loading, setLoading] = useState(true);
  const [Refreshing, setRefreshing] = useState(false);
  const [SearchQuery, setSearchQuery] = useState('');
  const [ActiveFilter, setActiveFilter] = useState('All');

  const [LoadFailed, setLoadFailed] = useState(false);

  // One filter per status the customer actually has, so no filter is a dead end.
  const Filters = useMemo(() => {
    const counts = new Map();
    DbOrders.forEach((o) => counts.set(statusLabel(o), (counts.get(statusLabel(o)) || 0) + 1));
    return [{ id: 'All', label: 'All', count: DbOrders.length }, ...[...counts].map(([label, count]) => ({ id: label, label, count }))];
  }, [DbOrders]);

  // HELPER: Reliable data extraction for C# PascalCase vs JS camelCase

  const FetchOrders = useCallback(async () => {
    try {
      const Response = await apiClient.get('/orders/marketplace/history');
      const List = Response.data?.orders || Response.data;
      setDbOrders(Array.isArray(List) ? List : []);
      setLoadFailed(false);
    } catch (Err) {
      console.error("Fetch Error:", Err);
      setLoadFailed(true);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => { FetchOrders(); }, [FetchOrders]);

  const FilteredOrders = useMemo(() => {
    let Result = [...DbOrders];

    if (ActiveFilter !== 'All') {
      Result = Result.filter(O => statusLabel(O) === ActiveFilter);
    }

    if (SearchQuery.trim() !== '') {
      const Q = SearchQuery.toLowerCase();
      Result = Result.filter(O => {
        const idMatch = String(getVal(O, 'id')).toLowerCase().includes(Q);
        const items = getVal(O, 'items') || [];
        const productMatch = items.some(i => getVal(i, 'productName')?.toLowerCase().includes(Q));
        return idMatch || productMatch;
      });
    }

    return Result.sort((a, b) => new Date(getVal(b, 'createdAt')) - new Date(getVal(a, 'createdAt')));
  }, [DbOrders, ActiveFilter, SearchQuery]);

  const Retry = () => { setLoading(true); FetchOrders(); };
  const Filtering = ActiveFilter !== 'All' || SearchQuery.trim() !== '';

  return (
    <Screen
      root
      title="Orders"
      refreshing={Refreshing}
      onRefresh={() => { setRefreshing(true); FetchOrders(); }}
      headerContent={DbOrders.length > 0 ? (
        <View style={{ gap: space.md, marginTop: space.sm }}>
          <SearchField value={SearchQuery} onChangeText={setSearchQuery} placeholder="Search by product or order number" />
          {Filters.length > 2 ? <ChipRow options={Filters} value={ActiveFilter} onChange={setActiveFilter} /> : null}
        </View>
      ) : null}
    >
      {Loading ? (
        <SkeletonList count={4} height={124} />
      ) : LoadFailed && DbOrders.length === 0 ? (
        <EmptyState icon={WifiOff} title="Could not load your orders" body="Check your connection and try again." action="Try again" onAction={Retry} />
      ) : DbOrders.length === 0 ? (
        <EmptyState icon={Package} title="No orders yet" body="Orders you place in the market will show here, with live delivery progress." action="Go to the market" onAction={() => Navigation.navigate('ShopHome')} />
      ) : FilteredOrders.length === 0 ? (
        <EmptyState icon={Package} title="No matching orders" body="Try a different product name or order number." action={Filtering ? 'Show all orders' : undefined} onAction={() => { setActiveFilter('All'); setSearchQuery(''); }} />
      ) : (
        <View style={{ gap: space.md }}>
          {FilteredOrders.map((order) => {
            const orderId = String(getVal(order, 'id'));
            return <OrderCard key={orderId} order={order} onPress={() => Navigation.navigate('TrackingScreen', { orderId, order })} />;
          })}
        </View>
      )}
    </Screen>
  );
}
