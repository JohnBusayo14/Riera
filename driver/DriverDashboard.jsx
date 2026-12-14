import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { View } from 'react-native';
import * as Location from 'expo-location';
import { useFocusEffect, useNavigation } from '@react-navigation/native';
import Toast from 'react-native-toast-message';
import {
  ClipboardList, Clock, History, Moon, Power, Radar, ShieldCheck, Sun, Wallet, WifiOff, XCircle,
} from 'lucide-react-native';
import { useAuth } from '../auth/AuthContext';
import { useTheme } from '../context/ThemeContext';
import apiClient from '../services/apiClient';
import ConsoleScreen from '../components/ConsoleScreen';
import { readJob } from '../utils/driverJobs';
import { money, moneyOrBlank, moneyShort, pick } from '../utils/format';
import {
  BigFigure, Button, Card, EmptyState, IconTile, Notice, Row, RowGroup, Section, SkeletonList, Stat, Text, Toggle, space,
} from '../components/ui';
import MyOfferCard from './MyOfferCard';

const POLL_MS_ONLINE = 8000;
const POLL_MS_OFFLINE = 15000;

const CHECK_STEPS = ['Documents received', 'Our team checks them', 'You can start driving'];

/** Replaces the dashboard until the driver is approved. */
function VerificationGate({ pending, rejected, onVerify }) {
  if (rejected || !pending) {
    return (
      <Card style={{ marginTop: space.xl }}>
        <EmptyState
          icon={rejected ? XCircle : ShieldCheck}
          title={rejected ? "We couldn't approve your documents" : 'Get verified to start earning'}
          body={rejected ? 'Check that every photo is clear and up to date, then send them again.' : 'We need your details, your vehicle and four documents. It takes about 5 minutes.'}
          action={rejected ? 'Send them again' : 'Start verification'}
          onAction={onVerify}
          style={{ paddingVertical: space.lg, paddingHorizontal: 0 }}
        />
      </Card>
    );
  }
  return (
    <Card style={{ marginTop: space.xl }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.md, marginBottom: space.lg }}>
        <IconTile icon={Clock} tone="info" />
        <View style={{ flex: 1 }}>
          <Text variant="heading">We are checking your documents</Text>
          <Text variant="small" color="inkSoft">Usually 24 to 48 hours</Text>
        </View>
      </View>
      {CHECK_STEPS.map((step, i) => (
        <View key={step} style={{ flexDirection: 'row', alignItems: 'center', gap: space.md, paddingVertical: space.sm }}>
          <IconTile icon={<Text variant="smallStrong" color={i === 0 ? 'success' : i === 1 ? 'info' : 'inkFaint'}>{i + 1}</Text>} tone={i === 0 ? 'success' : i === 1 ? 'info' : 'neutral'} size={32} />
          <Text variant={i === 1 ? 'bodyStrong' : 'body'} color={i === 2 ? 'inkSoft' : 'ink'} style={{ flex: 1 }}>{step}</Text>
          {i === 0 ? <Text variant="small" color="success">Done</Text> : i === 1 ? <Text variant="small" color="info">Now</Text> : null}
        </View>
      ))}
    </Card>
  );
}

const DriverDashboard = () => {
  const { currentUser: user, refreshUser } = useAuth();
  const navigation = useNavigation();
  const { isDark, toggleTheme } = useTheme();

  const [isOnline, setIsOnline] = useState(pick(user, 'isOnline') === true);
  const [toggling, setToggling] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [activeJob, setActiveJob] = useState(null);
  const [jobs, setJobs] = useState([]);
  const [stats, setStats] = useState(null);
  const [balance, setBalance] = useState(pick(user, 'walletBalance') ?? null);
  const [hasSubmitted, setHasSubmitted] = useState(false);
  const [checking, setChecking] = useState(true);
  const [loading, setLoading] = useState(true);
  const [failed, setFailed] = useState(false);

  const userStatus = pick(user, 'status');
  const isVerified = user?.isVerified === true || userStatus === 'Approved' || userStatus === 'Active';
  // Rejected comes first: those drivers have submitted before and must be able to try again.
  const isRejected = userStatus === 'Rejected';
  const isPending = !isRejected && (/^Pending/.test(userStatus || '') || hasSubmitted);

  const checkVerificationStatus = useCallback(async () => {
    try {
      const res = await apiClient.get('/driver/verification-status');
      setHasSubmitted(res.data?.hasSubmitted || false);
    } catch (e) {
      console.log('Verification check error:', e?.message);
    } finally {
      setChecking(false);
    }
  }, []);

  /** Offers and the current delivery. Runs on a timer while the page is open. */
  const fetchJobs = useCallback(async () => {
    if (!isVerified) { setLoading(false); return; }
    const quiet = { _silent: true };
    const [active, offers] = await Promise.allSettled([
      apiClient.get('/driver/active-order', { ...quiet, validateStatus: (s) => s === 200 || s === 404 }),
      apiClient.get('/driver/my-offers', quiet),
    ]);
    const list = offers.status === 'fulfilled' && Array.isArray(offers.value.data) ? offers.value.data.map(readJob) : null;
    if (list) setJobs(list);
    const reported = active.status === 'fulfilled' && active.value.status === 200 ? active.value.data : null;
    if (reported && pick(reported, 'orderId')) setActiveJob(readJob(reported));
    else if (list) setActiveJob(list.find((job) => job.taken) || null);
    setFailed(offers.status === 'rejected');
    setLoading(false);
  }, [isVerified]);

  const fetchStats = useCallback(async () => {
    if (!isVerified) return;
    const [statsRes, walletRes, beat] = await Promise.allSettled([
      apiClient.get('/driver/stats'),
      apiClient.get('/wallet/balance'),
      apiClient.post('/driver/heartbeat', {}, { _silent: true }), // Also says whether the server still has us online.
    ]);
    if (statsRes.status === 'fulfilled' && statsRes.value.data) setStats(statsRes.value.data);
    if (walletRes.status === 'fulfilled') setBalance(walletRes.value.data?.balance ?? 0);
    const serverOnline = beat.status === 'fulfilled' ? pick(beat.value.data, 'isOnline') : undefined;
    if (typeof serverOnline === 'boolean') setIsOnline(serverOnline);
  }, [isVerified]);

  useFocusEffect(useCallback(() => {
    checkVerificationStatus();
    fetchStats();
    fetchJobs();
  }, [checkVerificationStatus, fetchStats, fetchJobs]));

  useFocusEffect(useCallback(() => {
    if (!isVerified) return undefined;
    const timer = setInterval(fetchJobs, isOnline ? POLL_MS_ONLINE : POLL_MS_OFFLINE);
    return () => clearInterval(timer);
  }, [isVerified, isOnline, fetchJobs]));

  // Asked up front so going online later is a single tap.
  useEffect(() => { Location.requestForegroundPermissionsAsync().catch(() => {}); }, []);

  const toggleOnlineStatus = async () => {
    if (toggling) return;
    setToggling(true);
    const next = !isOnline;
    try {
      let lat = null;
      let lng = null;
      if (next) {
        const { status } = await Location.requestForegroundPermissionsAsync();
        if (status !== 'granted') {
          Toast.show({ type: 'error', text1: 'Location is turned off', text2: 'Turn it on so sellers near you can find you.' });
          return;
        }
        try {
          const { coords } = await Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.Balanced });
          lat = coords.latitude;
          lng = coords.longitude;
        } catch (locError) {
          console.warn('Location fetch failed:', locError);
        }
      }
      const res = await apiClient.post('/driver/toggle-availability', { IsOnline: next, Latitude: lat, Longitude: lng });
      const now = pick(res.data, 'isOnline') ?? next;
      setIsOnline(now);
      Toast.show(now
        ? { type: 'success', text1: "You're online", text2: 'Sellers near you can send you offers.' }
        : { type: 'info', text1: "You're offline", text2: 'No new offers until you go online again.' });
    } catch (error) {
      Toast.show({
        type: 'error',
        text1: next ? "We couldn't put you online" : "We couldn't put you offline",
        text2: pick(error.response?.data, 'message') || 'Check your connection and try again.',
      });
    } finally {
      setToggling(false);
    }
  };

  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    await Promise.all([checkVerificationStatus(), fetchJobs(), fetchStats(), isVerified ? null : refreshUser?.()]);
    setRefreshing(false);
  }, [checkVerificationStatus, fetchJobs, fetchStats, isVerified, refreshUser]);

  const openJob = (job) => navigation.navigate('DriverOrderDetails', { orderId: job.orderId, offerId: job.offerId });
  const offers = useMemo(() => jobs.filter((job) => !job.taken), [jobs]);

  const rating = Number(pick(stats, 'rating') ?? pick(user, 'rating')) || 0;
  const trips = pick(stats, 'totalTrips') ?? pick(user, 'totalTrips') ?? '–';
  const earned = pick(stats, 'totalEarnings') ?? pick(user, 'totalEarnings');

  return (
    <ConsoleScreen
      name={pick(user, 'name')?.split(' ')[0] || 'Driver'}
      refreshing={refreshing}
      onRefresh={onRefresh}
      panel={isVerified ? (
        <BigFigure
          label="Wallet balance"
          value={moneyOrBlank(balance)}
          onPress={() => navigation.navigate('Wallet')}
          accessibilityLabel={`Wallet balance ${balance == null ? 'not loaded' : money(balance)}. Open wallet`}
          right={<Button title="Withdraw" icon={Wallet} variant="onField" onPress={() => navigation.navigate('Wallet')} />}
        />
      ) : null}
    >
      {!isVerified ? (
        checking ? <SkeletonList count={2} height={160} /> : (
          <VerificationGate pending={isPending} rejected={isRejected} onVerify={() => navigation.navigate('Driververification')} />
        )
      ) : (
        <>
          {activeJob ? null : (
            <Card style={{ flexDirection: 'row', alignItems: 'center', gap: space.md, marginTop: space.xl }}>
              <IconTile icon={Power} tone={isOnline ? 'success' : 'neutral'} size={48} />
              <View style={{ flex: 1 }}>
                <Text variant="heading">{toggling ? 'One moment' : isOnline ? "You're online" : "You're offline"}</Text>
                <Text variant="small" color="inkSoft">{isOnline ? 'Sellers can send you offers' : 'Go online to get offers'}</Text>
              </View>
              <Toggle label={isOnline ? 'Go offline' : 'Go online'} value={isOnline} disabled={toggling} onValueChange={toggleOnlineStatus} />
            </Card>
          )}

          {failed ? (
            <Notice tone="danger" icon={WifiOff} title="We couldn't check for offers" action="Try again" onAction={fetchJobs} style={{ marginTop: space.md }}>
              Check your connection.
            </Notice>
          ) : null}

          {activeJob ? (
            <Section title="Your delivery">
              <MyOfferCard job={activeJob} onPress={() => openJob(activeJob)} />
              <Text variant="small" color="inkSoft" style={{ marginTop: space.md }}>New offers open again when this one is done.</Text>
            </Section>
          ) : (
            <Section title={offers.length > 1 ? `${offers.length} offers for you` : 'Offers for you'}>
              {loading ? <SkeletonList count={1} height={180} /> : offers.length ? (
                <View style={{ gap: space.md }}>
                  {offers.map((job) => <MyOfferCard key={job.offerId || job.orderId} job={job} onPress={() => openJob(job)} />)}
                </View>
              ) : (
                <Card>
                  <EmptyState
                    icon={isOnline ? Radar : Power}
                    title={isOnline ? 'Waiting for offers' : 'Go online to start'}
                    body={isOnline ? 'Keep the app open. Offers show here as soon as a seller picks you.' : 'Sellers only see drivers who are online.'}
                    action={isOnline ? undefined : 'Go online'}
                    onAction={toggleOnlineStatus}
                    style={{ paddingVertical: space.lg }}
                  />
                </Card>
              )}
            </Section>
          )}

          <Section title="Your driving">
            <Card style={{ flexDirection: 'row', gap: space.md }}>
              <Stat label="Earned" value={earned == null ? moneyOrBlank(earned) : moneyShort(earned)} />
              <Stat label={trips === 1 ? 'Trip' : 'Trips'} value={trips} />
              <Stat label="Rating" value={rating ? rating.toFixed(1) : stats ? 'New' : '–'} />
            </Card>
          </Section>

          <RowGroup style={{ marginTop: space.md }}>
            <Row icon={ClipboardList} title="All offers and deliveries" subtitle="Everything sellers have sent you" onPress={() => navigation.navigate('AvailableDeliveries')} />
            <Row icon={History} title="Trip history" subtitle="Finished deliveries and what you earned" onPress={() => navigation.navigate('TripHistory')} />
            <Row icon={isDark ? Sun : Moon} title={isDark ? 'Switch to light' : 'Switch to dark'} subtitle={isDark ? 'Easier to read in the sun' : 'Easier on the eyes at night'} chevron={false} onPress={toggleTheme} />
          </RowGroup>
        </>
      )}
    </ConsoleScreen>
  );
};

export default DriverDashboard;
