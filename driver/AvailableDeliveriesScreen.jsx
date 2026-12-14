import React, { useCallback, useMemo, useState } from 'react';
import { FlatList, RefreshControl, View } from 'react-native';
import { useFocusEffect, useNavigation } from '@react-navigation/native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { PackageSearch, WifiOff } from 'lucide-react-native';
import { useTheme } from '../context/ThemeContext';
import apiClient from '../services/apiClient';
import { readJob } from '../utils/driverJobs';
import { EmptyState, Screen, Segmented, SkeletonList, space } from '../components/ui';
import MyOfferCard from './MyOfferCard';

const AvailableDeliveriesScreen = () => {
  const navigation = useNavigation();
  const insets = useSafeAreaInsets();
  const { ui } = useTheme();
  const [refreshing, setRefreshing] = useState(false);
  const [loading, setLoading] = useState(true);
  const [failed, setFailed] = useState(false);
  const [jobs, setJobs] = useState([]);
  const [filter, setFilter] = useState('all');

  const fetchMyOffers = useCallback(async () => {
    try {
      const response = await apiClient.get('/driver/my-offers');
      setJobs((Array.isArray(response.data) ? response.data : []).map(readJob).filter((job) => job.waiting || job.taken));
      setFailed(false);
    } catch (error) {
      console.error('Fetch Offers Error:', error);
      setFailed(true);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useFocusEffect(useCallback(() => { fetchMyOffers(); }, [fetchMyOffers]));

  const onRefresh = useCallback(() => {
    setRefreshing(true);
    fetchMyOffers();
  }, [fetchMyOffers]);

  const options = useMemo(() => {
    const waiting = jobs.filter((j) => j.waiting).length;
    return [
      { id: 'all', label: `All ${jobs.length}` },
      { id: 'waiting', label: `New ${waiting}` },
      { id: 'taken', label: `Taken ${jobs.length - waiting}` },
    ];
  }, [jobs]);
  const shown = filter === 'all' ? jobs : jobs.filter((job) => job[filter]);

  return (
    <Screen
      title="Offers and deliveries"
      headerContent={jobs.length ? <Segmented options={options} value={filter} onChange={setFilter} style={{ marginTop: space.md }} /> : null}
      scroll={false}
    >
      {loading ? (
        <View style={{ paddingHorizontal: space.gutter, paddingTop: space.sm }}><SkeletonList count={3} height={190} /></View>
      ) : (
        <FlatList
          data={shown}
          keyExtractor={(job, i) => String(job.offerId || job.orderId || i)}
          renderItem={({ item }) => (
            <MyOfferCard job={item} onPress={() => navigation.navigate('DriverOrderDetails', { orderId: item.orderId, offerId: item.offerId })} />
          )}
          style={{ flex: 1 }}
          contentContainerStyle={{ paddingHorizontal: space.gutter, paddingTop: space.xs, paddingBottom: insets.bottom + space.xxl, gap: space.md }}
          showsVerticalScrollIndicator={false}
          refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={ui.link} colors={[ui.primary]} />}
          ListEmptyComponent={failed ? (
            <EmptyState icon={WifiOff} title="We couldn't load your offers" body="Check your connection and try again." action="Try again" onAction={() => { setLoading(true); fetchMyOffers(); }} />
          ) : jobs.length ? (
            <EmptyState icon={PackageSearch} title="None here" action="Show all" onAction={() => setFilter('all')} />
          ) : (
            <EmptyState icon={PackageSearch} title="No offers yet" body="Stay online. We will notify you when a seller sends one." action="Check again" onAction={onRefresh} />
          )}
        />
      )}
    </Screen>
  );
};

export default AvailableDeliveriesScreen;
