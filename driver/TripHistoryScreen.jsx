import React, { useCallback, useEffect, useState } from 'react';
import { FlatList, RefreshControl, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { MapPin, Star, Truck, WifiOff } from 'lucide-react-native';
import { useTheme } from '../context/ThemeContext';
import apiClient from '../services/apiClient';
import { dateTime, money, orderRef, pick } from '../utils/format';
import { Button, Card, EmptyState, Screen, SkeletonList, Stat, Text, space } from '../components/ui';

const PAGE_SIZE = 10;

function TripCard({ trip }) {
  const { ui } = useTheme();
  const count = pick(trip, 'totalItems');
  const rating = Number(pick(trip, 'rating')) || 0;
  return (
    <Card>
      <View style={{ flexDirection: 'row', justifyContent: 'space-between', gap: space.md }}>
        <View style={{ flex: 1 }}>
          <Text variant="bodyStrong">{orderRef(pick(trip, 'orderNumber') || pick(trip, 'id'))}</Text>
          <Text variant="small" color="inkSoft">{dateTime(pick(trip, 'completedAt')) || 'Date not recorded'}</Text>
        </View>
        <Text variant="figure" color="success">{`+${money(pick(trip, 'payout'))}`}</Text>
      </View>
      <View style={{ flexDirection: 'row', gap: space.sm, marginTop: space.md }}>
        <MapPin size={17} color={ui.inkSoft} style={{ marginTop: 2 }} />
        <Text style={{ flex: 1 }} numberOfLines={2}>{pick(trip, 'deliveryAddress') || 'Address not given'}</Text>
      </View>
      {count || rating ? (
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.md, marginTop: space.sm }}>
          {count ? <Text variant="small" color="inkSoft">{`${count} ${count === 1 ? 'item' : 'items'}`}</Text> : null}
          {rating ? (
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
              <Star size={15} color={ui.warning} fill={ui.maize} />
              <Text variant="small" color="inkSoft">{rating.toFixed(1)}</Text>
            </View>
          ) : null}
        </View>
      ) : null}
    </Card>
  );
}

const TripHistoryScreen = () => {
  const { ui } = useTheme();
  const insets = useSafeAreaInsets();
  const [trips, setTrips] = useState([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [failed, setFailed] = useState(false);

  const fetchHistory = useCallback(async (next = 1) => {
    try {
      const { data } = await apiClient.get('/driver/history', { params: { page: next, pageSize: PAGE_SIZE } });
      const list = pick(data, 'trips') || (Array.isArray(data) ? data : []);
      setTrips((prev) => (next === 1 ? list : [...prev, ...list]));
      setTotal(pick(data, 'totalTrips') ?? list.length);
      setPage(next);
      setFailed(false);
    } catch (error) {
      console.error('Failed to load history:', error);
      setFailed(true);
    } finally {
      setLoading(false);
      setLoadingMore(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => { fetchHistory(); }, [fetchHistory]);

  const earned = trips.reduce((sum, t) => sum + (Number(pick(t, 'payout')) || 0), 0);
  const hasMore = trips.length < total;

  return (
    <Screen title="Trip history" scroll={false}>
      {loading ? (
        <View style={{ paddingHorizontal: space.gutter, paddingTop: space.sm }}><SkeletonList count={4} height={120} /></View>
      ) : (
        <FlatList
          data={trips}
          keyExtractor={(trip, i) => String(pick(trip, 'id') || i)}
          renderItem={({ item }) => <TripCard trip={item} />}
          style={{ flex: 1 }}
          contentContainerStyle={{ paddingHorizontal: space.gutter, paddingTop: space.xs, paddingBottom: insets.bottom + space.xxl, gap: space.md }}
          showsVerticalScrollIndicator={false}
          refreshControl={<RefreshControl refreshing={refreshing} onRefresh={() => { setRefreshing(true); fetchHistory(); }} tintColor={ui.link} colors={[ui.primary]} />}
          ListHeaderComponent={trips.length ? (
            <Card style={{ flexDirection: 'row', gap: space.lg }}>
              <Stat label={hasMore ? `Earned on the last ${trips.length} trips` : 'Earned'} value={money(earned)} tone="success" />
              <Stat label="Trips finished" value={total} />
            </Card>
          ) : null}
          ListFooterComponent={hasMore ? (
            <Button title="Show older trips" variant="soft" loading={loadingMore} onPress={() => { setLoadingMore(true); fetchHistory(page + 1); }} />
          ) : null}
          ListEmptyComponent={failed ? (
            <EmptyState icon={WifiOff} title="We couldn't load your trips" body="Check your connection and try again." action="Try again" onAction={() => { setLoading(true); fetchHistory(); }} />
          ) : (
            <EmptyState icon={Truck} title="No trips yet" body="Deliveries you finish show here with what you earned." />
          )}
        />
      )}
    </Screen>
  );
};

export default TripHistoryScreen;
