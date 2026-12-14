import React, { useCallback, useEffect, useRef, useState } from 'react';
import { View } from 'react-native';
import Toast from 'react-native-toast-message';
import { Clock, Info, Truck, WifiOff } from 'lucide-react-native';
import apiClient from '../services/apiClient';
import { pick } from '../utils/format';
import { Card, EmptyState, Notice, Screen, SkeletonList, Text, space } from '../components/ui';
import DriverCard from './components/DriverCard';
import DeliveryFallback from './components/DeliveryFallback';

const POLL_PENDING_MS = 4000;
const POLL_BROWSING_MS = 10000;
const OFFER_SECONDS = 120;

/** Counts down the time a driver has left to answer. */
const Countdown = ({ startedAt }) => {
  const [now, setNow] = useState(Date.now());
  useEffect(() => {
    const tick = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(tick);
  }, []);
  const left = Math.max(0, OFFER_SECONDS - Math.floor((now - new Date(startedAt).getTime()) / 1000));
  return (
    <Card tone="field" style={{ alignItems: 'center', paddingVertical: space.xl }}>
      <Text variant="small" color="onFieldSoft">{left ? 'Time left to answer' : 'Time is up'}</Text>
      <Text variant="hero" color={left <= 30 ? 'maize' : 'onField'} accessibilityLabel={`${left} seconds left`}>
        {`${Math.floor(left / 60)}:${String(left % 60).padStart(2, '0')}`}
      </Text>
      <Text variant="small" color="onFieldSoft" align="center">
        {left ? 'We will tell you as soon as they reply.' : 'Checking for a reply.'}
      </Text>
    </Card>
  );
};

const DriverSearchScreen = ({ route, navigation }) => {
  const { orderId, shippingFee } = route.params || {};
  const [drivers, setDrivers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [failed, setFailed] = useState(false);
  const [busyId, setBusyId] = useState(null);
  const [pendingDriver, setPendingDriver] = useState(null);
  const [offerSentAt, setOfferSentAt] = useState(null);
  const [declinedBy, setDeclinedBy] = useState(null);
  const pendingRef = useRef(null); // Lets the timer read the current driver without restarting.
  const finished = useRef(false);

  const setPending = useCallback((driver, sentAt = null) => {
    pendingRef.current = driver;
    setPendingDriver(driver);
    setOfferSentAt(sentAt);
  }, []);

  const fetchNearbyDrivers = useCallback(async () => {
    try {
      const res = await apiClient.get('/seller/orders/search-drivers', { params: { orderId, radiusKm: 99999 } });
      setDrivers(Array.isArray(res.data) ? res.data : []);
      setFailed(false);
    } catch (err) {
      console.error('Fetch Drivers Error:', err);
      setFailed(true);
    }
  }, [orderId]);

  /**
   * The pending-offer reply only says that no offer is open any more, not why.
   * The order itself shows whether the driver took the job.
   */
  const wasAccepted = useCallback(async (data) => {
    if (data?.offerAccepted) return true;
    if (data?.offerDeclined) return false;
    try {
      const { data: order } = await apiClient.get(`/seller/orders/${orderId}`);
      return !!pick(order, 'driverId');
    } catch {
      return false;
    }
  }, [orderId]);

  const checkPendingOffer = useCallback(async () => {
    if (finished.current) return;
    try {
      const { data } = await apiClient.get(`/driver/orders/${orderId}/pending-offer`);
      if (data?.hasPendingOffer) {
        if (!pendingRef.current) setPending(data.driver, data.sentAt || new Date().toISOString());
      } else {
        const driver = pendingRef.current;
        if (driver) {
          const accepted = await wasAccepted(data);
          const name = pick(driver, 'name') || 'The driver';
          if (accepted) {
            finished.current = true;
            Toast.show({ type: 'success', text1: `${name} took the job`, text2: 'Hand over the goods, then mark the order as sent.' });
            navigation.goBack();
            return;
          }
          setDeclinedBy(name);
          setPending(null);
        }
        await fetchNearbyDrivers();
      }
    } catch (err) {
      console.error('Status Check Error:', err);
      if (!pendingRef.current) await fetchNearbyDrivers();
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [orderId, fetchNearbyDrivers, wasAccepted, setPending, navigation]);

  useEffect(() => { checkPendingOffer(); }, [checkPendingOffer]);

  useEffect(() => {
    if (loading) return undefined;
    const timer = setInterval(pendingDriver ? checkPendingOffer : fetchNearbyDrivers, pendingDriver ? POLL_PENDING_MS : POLL_BROWSING_MS);
    return () => clearInterval(timer);
  }, [loading, pendingDriver, checkPendingOffer, fetchNearbyDrivers]);

  const sendOfferToDriver = async (driver) => {
    setBusyId(driver.id);
    setDeclinedBy(null);
    try {
      await apiClient.post(`/seller/orders/${orderId}/send-offer/${driver.id}`);
      setPending(driver, new Date().toISOString());
    } catch (error) {
      const data = error.response?.data;
      Toast.show({ type: 'error', text1: "We couldn't send the offer", text2: typeof data === 'string' ? data : data?.message || 'Check your connection and try again.' });
    } finally {
      setBusyId(null);
    }
  };

  const cancelOffer = async () => {
    setBusyId(pendingDriver.id);
    try {
      await apiClient.post(`/driver/orders/${orderId}/cancel-offer`);
      setPending(null);
      await fetchNearbyDrivers();
    } catch (error) {
      Toast.show({ type: 'error', text1: "We couldn't cancel the offer", text2: 'The driver may have just replied.' });
    } finally {
      setBusyId(null);
    }
  };

  const subtitle = loading ? undefined
    : pendingDriver ? 'Waiting for a reply'
      : `${drivers.length} ${drivers.length === 1 ? 'driver' : 'drivers'} online`;

  return (
    <Screen
      title={pendingDriver ? 'Offer sent' : 'Find a driver'}
      subtitle={subtitle}
      refreshing={refreshing}
      onRefresh={() => { setRefreshing(true); checkPendingOffer(); }}
    >
      {loading ? <SkeletonList count={3} height={150} /> : pendingDriver ? (
        <View style={{ gap: space.md }}>
          <Countdown startedAt={offerSentAt} />
          <DriverCard item={pendingDriver} waiting busy={busyId === pendingDriver.id} onPress={cancelOffer} />
          <Notice tone="info" icon={Info}>You can ask one driver at a time. If there is no reply in 2 minutes you can choose someone else.</Notice>
        </View>
      ) : (
        <View style={{ gap: space.md }}>
          {declinedBy ? (
            <Notice tone="warning" icon={Clock} title={`${declinedBy} can't take this one`}>They declined or ran out of time. Choose another driver below.</Notice>
          ) : null}
          {drivers.map((driver) => (
            <DriverCard
              key={driver.id}
              item={driver}
              busy={busyId === driver.id}
              disabled={!!busyId && busyId !== driver.id}
              onPress={() => sendOfferToDriver(driver)}
            />
          ))}
          {!drivers.length ? (
            failed ? (
              <EmptyState icon={WifiOff} title="We couldn't look for drivers" body="Check your connection and try again." action="Try again" onAction={() => { setLoading(true); checkPendingOffer(); }} />
            ) : (
              <EmptyState icon={Truck} title="No drivers online right now" body="We keep looking while this page is open." action="Look again" onAction={() => { setRefreshing(true); checkPendingOffer(); }} />
            )
          ) : null}
          {Number(shippingFee) > 0 ? <DeliveryFallback orderId={orderId} fee={shippingFee} onDone={() => navigation.goBack()} /> : null}
        </View>
      )}
    </Screen>
  );
};

export default DriverSearchScreen;
