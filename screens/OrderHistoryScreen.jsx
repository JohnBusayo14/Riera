import React, { useState, useMemo, useEffect, useCallback } from 'react';
import { View } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { MapPin, Package, Trash2, WifiOff } from 'lucide-react-native';
import Toast from 'react-native-toast-message';
import { useTheme } from '../context/ThemeContext';
import apiClient from '../services/apiClient';
import ProfessionalModal from '../components/ProfessionalModal';
import {
  Button, Card, ChipRow, EmptyState, IconButton, Photo, Screen, SearchField, SkeletonList, StatusPill, Text, space,
} from '../components/ui';
import { money, orderRef, pick as getVal, shortDate } from '../utils/format';
import { getValidUri } from '../utils/helpers';
import { getStatus } from '../utils/orderStatus';

const statusLabel = (order) => getStatus(getVal(order, 'status')).label;
const statusKey = (order) => String(getVal(order, 'status') || '').toLowerCase();
const isCancelled = (order) => statusKey(order) === 'cancelled';
// Finished orders only, the same ones the server lets a buyer remove. Open orders still need them.
const canDelete = (order) => ['cancelled', 'completed', 'settled'].includes(statusKey(order));

function OrderCard({ order, onPress, onDelete }) {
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
        {onDelete ? (
          <IconButton icon={<Trash2 size={18} color={ui.inkSoft} />} label={`Delete order ${orderRef(getVal(order, 'id'))}`} variant="ghost" size={40} onPress={onDelete} style={{ marginVertical: -8, marginRight: -8 }} />
        ) : null}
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
  // The finished orders the buyer is about to delete: one, or all of those in the filter.
  const [ToDelete, setToDelete] = useState(null);
  const [Deleting, setDeleting] = useState(false);
  // "Delete all" is offered when every order in the chosen filter is finished.
  const InFilter = useMemo(() => DbOrders.filter((o) => statusLabel(o) === ActiveFilter), [DbOrders, ActiveFilter]);
  const CanDeleteAll = ActiveFilter !== 'All' && InFilter.length > 1 && InFilter.every(canDelete);

  // Hides the orders from this list only. The seller, our team and the payment records keep them.
  const DeleteOrders = async () => {
    const ids = ToDelete.map((o) => String(getVal(o, 'id')));
    setDeleting(true);
    const results = await Promise.allSettled(ids.map((id) => apiClient.delete(`/orders/marketplace/${id}`)));
    const gone = new Set(ids.filter((_, i) => results[i].status === 'fulfilled'));
    setDbOrders((prev) => prev.filter((o) => !gone.has(String(getVal(o, 'id')))));
    if (gone.size === ids.length) {
      Toast.show({ type: 'success', text1: gone.size === 1 ? 'Order deleted' : `${gone.size} orders deleted` });
    } else {
      Toast.show({ type: 'error', text1: gone.size ? `${ids.length - gone.size} could not be deleted` : "We couldn't delete it", text2: 'Check your connection and try again.' });
    }
    setDeleting(false);
    setToDelete(null);
  };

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

  // The filter disappears with its last order, so go back to everything.
  useEffect(() => {
    if (ActiveFilter !== 'All' && !DbOrders.some((o) => statusLabel(o) === ActiveFilter)) setActiveFilter('All');
  }, [DbOrders, ActiveFilter]);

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
          {CanDeleteAll ? (
            <Button title={`Delete all ${InFilter.length} ${ActiveFilter.toLowerCase()} orders`} icon={Trash2} variant="soft" size="sm" onPress={() => setToDelete(InFilter)} style={{ alignSelf: 'flex-start' }} />
          ) : null}
          {FilteredOrders.map((order) => {
            const orderId = String(getVal(order, 'id'));
            return (
              <OrderCard
                key={orderId}
                order={order}
                onPress={() => Navigation.navigate('TrackingScreen', { orderId, order })}
                onDelete={canDelete(order) ? () => setToDelete([order]) : undefined}
              />
            );
          })}
        </View>
      )}

      <ProfessionalModal
        visible={!!ToDelete}
        onClose={() => setToDelete(null)}
        type="warning"
        title={ToDelete?.length > 1 ? `Delete ${ToDelete.length} orders?` : 'Delete this order?'}
        message={ToDelete?.every(isCancelled)
          ? 'It disappears from your orders. Any refund is already in your wallet and stays there.'
          : 'It disappears from your orders. Your payment stays in your wallet history, and your review stays on the shop.'}
        buttons={[
          { text: 'Keep', style: 'cancel', disabled: Deleting },
          { text: 'Delete', style: 'destructive', loading: Deleting, autoClose: false, onPress: DeleteOrders },
        ]}
      />
    </Screen>
  );
}
