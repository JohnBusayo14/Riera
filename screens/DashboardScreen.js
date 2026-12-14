import React, { useState, useCallback, useEffect, useRef } from 'react';
import { FlatList, Pressable, View, useWindowDimensions } from 'react-native';
import { useFocusEffect, useNavigation } from '@react-navigation/native';
import { ArrowRight, Beef, Carrot, CookingPot, CupSoda, Droplets, Package, Plus, ShoppingBasket, Wheat, WifiOff } from 'lucide-react-native';

import { useAuth } from '../auth/AuthContext';
import { useTheme } from '../context/ThemeContext';
import apiClient from '../services/apiClient';
import ConsoleScreen from '../components/ConsoleScreen';
import {
  BigFigure, Button, Card, EmptyState, IconTile, MAX_WIDTH, Notice, Photo, RoadProgress, Row, RowGroup, Section, SkeletonList,
  StatusPill, Text, radius, space,
} from '../components/ui';
import { money, moneyOrBlank, orderRef, pick, shortDate } from '../utils/format';
import { getValidUri } from '../utils/helpers';
import { getStatus, isActiveStatus } from '../utils/orderStatus';

/** Market categories, named as the market filters them. */
const SHORTCUTS = [
  { id: 'Vegetables', icon: Carrot },
  { id: 'Grains', icon: Wheat },
  { id: 'Proteins', icon: Beef },
  { id: 'Oils & Spices', icon: Droplets },
  { id: 'Kitchen', icon: CookingPot },
  { id: 'Beverages', icon: CupSoda },
];

function BuyTile({ onPress }) {
  const { ui } = useTheme();
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel="Buy fresh produce, straight from Nigerian farms"
      style={({ pressed }) => ({
        flexDirection: 'row',
        alignItems: 'center',
        gap: space.md,
        padding: space.lg,
        borderRadius: radius.lg,
        backgroundColor: ui.maize,
        opacity: pressed ? 0.85 : 1,
      })}
    >
      <IconTile icon={ShoppingBasket} tone="field" size={48} />
      <View style={{ flex: 1 }}>
        <Text variant="heading" color="onMaize">Buy fresh produce</Text>
        <Text variant="small" color="onMaize">Straight from Nigerian farms</Text>
      </View>
      <ArrowRight size={22} color={ui.onMaize} />
    </Pressable>
  );
}

function CategoryTile({ id, icon: Icon, onPress }) {
  const { ui } = useTheme();
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={`Shop ${id}`}
      style={({ pressed }) => ({
        flexGrow: 1,
        flexBasis: '29%',
        minHeight: 84,
        alignItems: 'center',
        justifyContent: 'center',
        gap: space.sm,
        borderRadius: radius.lg,
        backgroundColor: ui.surface,
        opacity: pressed ? 0.7 : 1,
      })}
    >
      <Icon size={24} color={ui.link} strokeWidth={1.9} />
      <Text variant="smallStrong" numberOfLines={1}>{id}</Text>
    </Pressable>
  );
}

export default function DashboardScreen() {

  const nav = useNavigation();
  const { currentUser: user } = useAuth();

  // DASHBOARD STATE
  const [orders, setOrders] = useState([]);
  const [balance, setBalance] = useState(null); // null until it loads
  const [refreshing, setRefreshing] = useState(false);

  // CAROUSEL STATE
  const [promoBanners, setPromoBanners] = useState([]);
  const [activeSlide, setActiveSlide] = useState(0);
  const [loadingBanners, setLoadingBanners] = useState(true);

  const flatListRef = useRef(null);

  // --- AUTOMATIC SLIDING LOGIC ---
  useEffect(() => {
    if (promoBanners.length === 0) return;

    const timer = setInterval(() => {
      let nextSlide = activeSlide + 1;

      if (nextSlide >= promoBanners.length) {
        nextSlide = 0;
      }

      flatListRef.current?.scrollToIndex({
        index: nextSlide,
        animated: true,
      });

      setActiveSlide(nextSlide);
    }, 4000);

    return () => clearInterval(timer);
  }, [activeSlide, promoBanners]);

  const onRefresh = async () => {
    setRefreshing(true);
    await fetchDashboardData();
    setRefreshing(false);
  };

  const [loading, setLoading] = useState(true);
  const [ordersFailed, setOrdersFailed] = useState(false);
  const { width: windowWidth } = useWindowDimensions();
  const width = Math.min(windowWidth, MAX_WIDTH);

  // Each call stands alone, so a failed banner never hides the balance or orders.
  const fetchDashboardData = useCallback(async () => {
    const [walletRes, ordersRes, bannersRes] = await Promise.allSettled([
      apiClient.get('/wallet/balance'),
      apiClient.get('/orders/marketplace/history'),
      apiClient.get('/admin/banners'),
    ]);
    if (walletRes.status === 'fulfilled') setBalance(walletRes.value.data?.balance || 0);

    setOrdersFailed(ordersRes.status === 'rejected');
    if (ordersRes.status === 'fulfilled') {
      const fetchedOrders = ordersRes.value.data?.orders || ordersRes.value.data || [];
      setOrders(Array.isArray(fetchedOrders) ? fetchedOrders : []);
    }

    if (bannersRes.status === 'fulfilled' && Array.isArray(bannersRes.value.data)) {
      setPromoBanners(bannersRes.value.data.map((banner) => ({ ...banner, imageUrl: getValidUri(banner.imageUrl) })));
    }
    setLoading(false);
    setLoadingBanners(false);
  }, []);

  useFocusEffect(useCallback(() => { fetchDashboardData(); }, [fetchDashboardData]));

  const firstName = pick(user, 'name')?.split(' ')[0] || 'there';
  const active = orders.filter((o) => isActiveStatus(pick(o, 'status')));
  // An order that waits for the buyer's money comes first.
  const current = active.find((o) => getStatus(pick(o, 'status')).buyerPays) || active[0];
  const mustPay = !!getStatus(pick(current, 'status')).buyerPays;
  const recent = orders.filter((o) => o !== current).slice(0, 3);
  const openOrder = (item) => nav.navigate('TrackingScreen', { order: item });

  return (
    <ConsoleScreen
      name={firstName}
      refreshing={refreshing}
      onRefresh={onRefresh}
      panel={(
        <BigFigure
          label="Wallet balance"
          value={moneyOrBlank(balance)}
          onPress={() => nav.navigate('Wallet')}
          accessibilityLabel={`Wallet balance ${balance == null ? 'not loaded' : money(balance)}. Open wallet`}
          right={<Button title="Add money" icon={Plus} variant="accent" onPress={() => nav.navigate('AddFunds')} />}
        />
      )}
    >
      {ordersFailed ? (
        <Notice tone="danger" icon={WifiOff} title="Could not load your orders" action="Try again" onAction={fetchDashboardData} style={{ marginTop: space.xl }}>
          Check your connection.
        </Notice>
      ) : null}

      {current ? (
        <Section
          title={mustPay ? 'Ready for you to pay' : getStatus(pick(current, 'status')).progress > 0.5 ? 'On its way to you' : 'Your latest order'}
          action={active.length > 1 ? `All ${active.length} active` : undefined}
          onAction={() => nav.navigate('Orders')}
        >
          <Card onPress={() => openOrder(current)} accessibilityLabel={`Track order ${orderRef(pick(current, 'id'))}`}>
            <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: space.md }}>
              <Text variant="figure">{orderRef(pick(current, 'id'))}</Text>
              <StatusPill status={pick(current, 'status')} />
            </View>
            <RoadProgress progress={getStatus(pick(current, 'status')).progress} style={{ marginVertical: space.md }} />
            <Text variant="label" color="inkSoft">Deliver to</Text>
            <Text variant="bodyStrong" numberOfLines={1}>{pick(current, 'deliveryAddress') || 'Address not set'}</Text>
            {mustPay ? <Text variant="smallStrong" color="link" style={{ marginTop: space.md }}>{`Check the delivery price and pay ${money(pick(current, 'totalAmount'))}`}</Text> : null}
          </Card>
        </Section>
      ) : null}

      <Section title="What do you need today?">
        <View style={{ gap: space.md }}>
          <BuyTile onPress={() => nav.navigate('ShopHome')} />
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: space.md }}>
            {SHORTCUTS.map((item) => (
              <CategoryTile key={item.id} {...item} onPress={() => nav.navigate('ShopHome', { category: item.id })} />
            ))}
          </View>
        </View>
      </Section>

      {!loadingBanners && promoBanners.length > 0 ? (
        <Section title="From the market">
          <FlatList
            ref={flatListRef}
            data={promoBanners}
            keyExtractor={(item) => String(item.id)}
            horizontal
            pagingEnabled
            showsHorizontalScrollIndicator={false}
            style={{ marginHorizontal: -space.gutter }}
            getItemLayout={(_, index) => ({ length: width, offset: width * index, index })}
            onMomentumScrollEnd={(e) => setActiveSlide(Math.round(e.nativeEvent.contentOffset.x / width))}
            renderItem={({ item }) => (
              <View style={{ width, paddingHorizontal: space.gutter }}>
                <Card padded={false} onPress={() => nav.navigate('ShopHome')} accessibilityLabel={item.title} style={{ overflow: 'hidden', flex: 1 }}>
                  <Photo uri={item.imageUrl} round={0} icon={ShoppingBasket} iconSize={34} style={{ height: 150 }} />
                  <View style={{ padding: space.lg }}>
                    <Text variant="heading" numberOfLines={2}>{item.title}</Text>
                    {item.subtitle ? <Text variant="small" color="inkSoft" numberOfLines={2}>{item.subtitle}</Text> : null}
                    {item.tag || item.category ? <Text variant="smallStrong" color="link" style={{ marginTop: space.sm }}>{item.tag || item.category}</Text> : null}
                  </View>
                </Card>
              </View>
            )}
          />
          {promoBanners.length > 1 ? (
            <View style={{ flexDirection: 'row', justifyContent: 'center', gap: 6, marginTop: space.md }}>
              {promoBanners.map((banner, i) => <SlideDot key={banner.id} on={i === activeSlide} />)}
            </View>
          ) : null}
        </Section>
      ) : null}

      {loading ? (
        <Section title="Recent orders"><SkeletonList count={2} height={76} /></Section>
      ) : recent.length > 0 ? (
        <Section title="Recent orders" action="See all" onAction={() => nav.navigate('Orders')}>
          <RowGroup>
            {recent.map((item) => {
              const status = getStatus(pick(item, 'status'));
              return (
                <Row
                  key={pick(item, 'id')}
                  icon={status.icon}
                  tone={status.tone}
                  title={orderRef(pick(item, 'id'))}
                  subtitle={[status.label, shortDate(pick(item, 'createdAt'))].filter(Boolean).join(', ')}
                  value={money(pick(item, 'totalAmount'))}
                  onPress={() => openOrder(item)}
                />
              );
            })}
          </RowGroup>
        </Section>
      ) : !current && !ordersFailed ? (
        <Section title="Recent orders">
          <Card>
            <EmptyState icon={Package} title="No orders yet" body="When you buy produce, you can follow the delivery from here." style={{ paddingVertical: space.lg }} />
          </Card>
        </Section>
      ) : null}
    </ConsoleScreen>
  );
}

function SlideDot({ on }) {
  const { ui } = useTheme();
  return <View style={{ width: on ? 20 : 7, height: 7, borderRadius: 4, backgroundColor: on ? ui.link : ui.line }} />;
}
