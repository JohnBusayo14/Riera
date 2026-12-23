import React, { useCallback, useState } from 'react';
import { View } from 'react-native';
import Animated, { FadeInDown } from 'react-native-reanimated';
import { useFocusEffect } from '@react-navigation/native';
import {
  ClipboardList, Clock, Hash, Lock, Package, PackageCheck, PackagePlus, ShieldCheck, Star, TriangleAlert, WifiOff,
} from 'lucide-react-native';
import { useAuth } from '../auth/AuthContext';
import { useTheme } from '../context/ThemeContext';
import apiClient from '../services/apiClient';
import ConsoleScreen from '../components/ConsoleScreen';
import ProfessionalModal from '../components/ProfessionalModal';
import { CURRENCY, money, moneyOrBlank, moneyShort, pick, timeAgo } from '../utils/format';
import {
  BigFigure, Button, Card, Notice, Row, RowGroup, Section, SkeletonList, Stat, StatusPill, Text, space,
} from '../components/ui';

const plural = (n, one, many = `${one}s`) => `${n} ${n === 1 ? one : many}`;

/** The to-do list: only what the seller has to act on, each opening the screen where they do it. */
const attentionItems = (a) => {
  if (!a) return [];
  const items = [];
  const needPrice = pick(a, 'needPrice') || 0;
  const toSend = pick(a, 'toSend') || 0;
  const toRate = pick(a, 'toRate') || 0;
  const soldOut = pick(a, 'soldOutCount') || 0;
  const names = pick(a, 'soldOut') || [];
  const uncounted = pick(a, 'uncounted') || 0;
  if (needPrice) items.push({ key: 'price', icon: Clock, title: `${plural(needPrice, 'order')} ${needPrice === 1 ? 'needs' : 'need'} a delivery price`, subtitle: 'The buyer is waiting. Set it to accept the order.', route: 'ActiveOrders' });
  if (toSend) items.push({ key: 'send', icon: PackageCheck, title: `${plural(toSend, 'paid order')} to send`, subtitle: 'Pack them and arrange the delivery.', route: 'ActiveOrders' });
  if (toRate) items.push({ key: 'rate', icon: Star, title: `Rate ${plural(toRate, 'buyer')} to get paid`, subtitle: 'The money is released as soon as you do.', route: 'ActiveOrders' });
  if (soldOut) items.push({ key: 'out', icon: TriangleAlert, title: soldOut === 1 ? `${names[0]} is sold out` : `${soldOut} sizes are sold out`, subtitle: soldOut === 1 ? 'Add more when you have it.' : names.join(', '), route: 'Inventory' });
  if (uncounted) items.push({ key: 'count', icon: Hash, title: `${plural(uncounted, 'size')} ${uncounted === 1 ? 'has' : 'have'} no quantity`, subtitle: 'Tell buyers how many you have.', route: 'Inventory' });
  return items;
};

/** Rises into place, a moment after the section above it. */
const Appear = ({ order, children }) => <Animated.View entering={FadeInDown.duration(260).delay(order * 60)}>{children}</Animated.View>;

/**
 * The seller's home: the money they can withdraw, what needs doing, the latest orders and what buyers say.
 * The shop photo lives in Settings, and is first set during verification.
 */
const SellerDashboard = ({ navigation }) => {
  const { currentUser: user, refreshUser } = useAuth();
  const { ui } = useTheme();

  const [refreshing, setRefreshing] = useState(false);
  const [loading, setLoading] = useState(true);
  const [failed, setFailed] = useState(false);
  // null means not loaded, so a failed call never looks like a zero.
  const [productCount, setProductCount] = useState(null);
  const [walletBalance, setWalletBalance] = useState(null);
  const [board, setBoard] = useState(null);
  const [askToVerify, setAskToVerify] = useState(false);

  const isVerified = user?.isVerified === true;
  const isSeller = user?.role?.toUpperCase() === 'SELLER';

  const fetchDashboardData = useCallback(async () => {
    if (!isSeller) { setLoading(false); return; }
    const [products, wallet, dashboard] = await Promise.allSettled([
      apiClient.get('/Products/seller/my-products'),
      apiClient.get('/wallet/balance'),
      apiClient.get('/seller/orders/dashboard'),
    ]);
    if (products.status === 'fulfilled') setProductCount(Array.isArray(products.value.data) ? products.value.data.length : 0);
    if (wallet.status === 'fulfilled') setWalletBalance(wallet.value.data?.balance ?? 0);
    if (dashboard.status === 'fulfilled') setBoard(dashboard.value.data || null);
    setFailed([products, wallet, dashboard].every((r) => r.status === 'rejected'));
    setLoading(false);
  }, [isSeller]);

  useFocusEffect(useCallback(() => { fetchDashboardData(); }, [fetchDashboardData]));

  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    // Approval happens on our side, so pulling to refresh is how a seller sees it.
    await Promise.all([fetchDashboardData(), isVerified ? null : refreshUser?.()]);
    setRefreshing(false);
  }, [fetchDashboardData, isVerified, refreshUser]);

  const open = (route, params) => (isVerified ? navigation.navigate(route, params) : setAskToVerify(true));
  const lock = isVerified ? undefined : <Lock size={18} color={ui.inkFaint} />;

  const moneyInfo = pick(board, 'money');
  const todo = isVerified ? attentionItems(pick(board, 'attention')) : [];
  const recent = pick(board, 'recent') || [];
  const rating = pick(board, 'rating');
  const ratingCount = Number(pick(rating, 'count')) || 0;
  const reviews = pick(rating, 'latest') || [];
  const showBoard = isVerified && !loading && !!board;

  return (
    <ConsoleScreen
      name={user?.businessName || user?.name || 'Your farm'}
      refreshing={refreshing}
      onRefresh={onRefresh}
      panel={(
        <BigFigure
          label={isVerified ? 'Ready to withdraw' : 'Wallet opens once you are verified'}
          value={isVerified ? moneyOrBlank(walletBalance) : `${CURRENCY} ••••`}
          onPress={() => open('Wallet')}
          accessibilityLabel={isVerified ? `Balance ${walletBalance == null ? 'not loaded' : money(walletBalance)}. Open wallet` : 'Balance locked until you are verified'}
          right={<Button title="Add product" icon={PackagePlus} variant="accent" onPress={() => open('AddProduct')} />}
        />
      )}
    >
      {!isVerified ? (
        <Notice tone="warning" icon={ShieldCheck} title="Verify your account to start selling" action="Verify now" onAction={() => navigation.navigate('SellerVerification')} style={{ marginTop: space.xl }}>
          It takes a few minutes. You need your ID, a selfie and a photo of your shop.
        </Notice>
      ) : null}
      {failed ? (
        <Notice tone="danger" icon={WifiOff} title="We couldn't load your farm" action="Try again" onAction={fetchDashboardData} style={{ marginTop: space.xl }}>
          Check your connection.
        </Notice>
      ) : null}

      {/* Money that is not in the wallet yet, and what this month brought in */}
      {isVerified && loading ? <View style={{ marginTop: space.xl }}><SkeletonList count={1} height={88} /></View> : null}
      {showBoard && moneyInfo ? (
        <Appear order={0}>
          <View style={{ flexDirection: 'row', gap: space.md, marginTop: space.xl }}>
            <Card style={{ flex: 1 }} onPress={() => open('ActiveOrders')} accessibilityLabel={`On the way to you: ${money(pick(moneyInfo, 'onTheWay') || 0)} from ${plural(pick(moneyInfo, 'onTheWayOrders') || 0, 'paid order')}`}>
              <Stat label="On the way to you" value={moneyShort(pick(moneyInfo, 'onTheWay') || 0)} />
              <Text variant="label" color="inkFaint" style={{ marginTop: space.xs }}>{plural(pick(moneyInfo, 'onTheWayOrders') || 0, 'paid order')}</Text>
            </Card>
            <Card style={{ flex: 1 }} onPress={() => open('Wallet')} accessibilityLabel={`Earned this month: ${money(pick(moneyInfo, 'thisMonth') || 0)} from ${plural(pick(moneyInfo, 'thisMonthOrders') || 0, 'order')}`}>
              <Stat label="Earned this month" value={moneyShort(pick(moneyInfo, 'thisMonth') || 0)} tone="success" />
              <Text variant="label" color="inkFaint" style={{ marginTop: space.xs }}>{plural(pick(moneyInfo, 'thisMonthOrders') || 0, 'order')}</Text>
            </Card>
          </View>
        </Appear>
      ) : null}

      {todo.length ? (
        <Appear order={1}>
          <Section title="Needs your attention">
            <RowGroup>
              {todo.map((item, i) => (
                <Row key={item.key} divider={i > 0} icon={item.icon} tone="warning" title={item.title} subtitle={item.subtitle} onPress={() => open(item.route)} />
              ))}
            </RowGroup>
          </Section>
        </Appear>
      ) : null}

      <Section title="Run your farm">
        <RowGroup>
          <Row icon={ClipboardList} title="Orders to fill" subtitle="Accept, pack and send" right={lock} onPress={() => open('ActiveOrders')} />
          <Row icon={Package} title="Your products" subtitle={isVerified && productCount != null ? `${productCount} listed` : 'Prices, photos and how many are left'} right={lock} onPress={() => open('Inventory')} />
        </RowGroup>
      </Section>

      {showBoard ? (
        <Appear order={2}>
          <Section title="Recent orders" action={recent.length ? 'See all' : undefined} onAction={() => open('ActiveOrders')}>
            {recent.length ? (
              <RowGroup>
                {recent.map((o, i) => (
                  <Row
                    key={pick(o, 'orderId')}
                    divider={i > 0}
                    title={pick(o, 'summary') || pick(o, 'reference')}
                    subtitle={[pick(o, 'reference'), pick(o, 'area'), timeAgo(pick(o, 'createdAt'))].filter(Boolean).join(' · ')}
                    right={(
                      <View style={{ alignItems: 'flex-end', gap: 4 }}>
                        <Text variant="bodyStrong">{moneyShort(pick(o, 'total') || 0)}</Text>
                        <StatusPill status={pick(o, 'status')} />
                      </View>
                    )}
                    onPress={() => open('SellerOrderDetails', { orderId: pick(o, 'orderId') })}
                  />
                ))}
              </RowGroup>
            ) : (
              <Card><Text color="inkSoft">No orders yet. They show here as soon as a buyer orders from your shop.</Text></Card>
            )}
          </Section>
        </Appear>
      ) : null}

      {showBoard && rating ? (
        <Appear order={3}>
          <Section title="What buyers say">
            <Card>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.sm }}>
                <Star size={22} color={ui.warning} fill={ratingCount ? ui.maize : 'transparent'} />
                <Text variant="figure">{ratingCount ? Number(pick(rating, 'average') || 0).toFixed(1) : 'No ratings yet'}</Text>
                {ratingCount ? <Text color="inkSoft">{`from ${plural(ratingCount, 'review')}`}</Text> : null}
              </View>
              {reviews.length ? reviews.map((r, i) => (
                <View key={i} style={{ marginTop: space.md, paddingTop: space.md, borderTopWidth: 1, borderTopColor: ui.line }}>
                  <Text numberOfLines={3}>{`“${pick(r, 'comment')}”`}</Text>
                  <Text variant="small" color="inkSoft" style={{ marginTop: 2 }}>
                    {['★'.repeat(Math.max(1, Math.min(5, Number(pick(r, 'rating')) || 0))), pick(r, 'buyer'), timeAgo(pick(r, 'createdAt'))].filter(Boolean).join(' · ')}
                  </Text>
                </View>
              )) : (
                <Text variant="small" color="inkSoft" style={{ marginTop: space.sm }}>
                  {ratingCount ? 'Buyers rated you without writing a comment.' : 'Buyers rate your shop after each order. Good packing and quick replies earn stars.'}
                </Text>
              )}
            </Card>
          </Section>
        </Appear>
      ) : null}

      <ProfessionalModal
        visible={askToVerify}
        onClose={() => setAskToVerify(false)}
        type="warning"
        title="Verify your account first"
        message="Selling opens once we have checked your ID."
        buttons={[
          { text: 'Not now', style: 'cancel' },
          { text: 'Verify now', onPress: () => navigation.navigate('SellerVerification') },
        ]}
      />
    </ConsoleScreen>
  );
};

export default SellerDashboard;
