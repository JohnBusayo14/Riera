import React, { useCallback, useState } from 'react';
import { View } from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import Toast from 'react-native-toast-message';
import {
  BadgeCheck, ClipboardList, Lock, Package, PackagePlus, ShieldCheck, TrendingUp, TriangleAlert, WifiOff,
} from 'lucide-react-native';
import { useAuth } from '../auth/AuthContext';
import { useTheme } from '../context/ThemeContext';
import apiClient from '../services/apiClient';
import ConsoleScreen from '../components/ConsoleScreen';
import ProfessionalModal from '../components/ProfessionalModal';
import { sellerStage } from '../utils/orderStatus';
import { CURRENCY, money, moneyOrBlank, pick } from '../utils/format';
import { getValidUri } from '../utils/helpers';
import { pickImage, toUpload } from '../utils/pickImage';
import { Avatar, BigFigure, Button, Card, EmptyState, Notice, Row, RowGroup, Section, SkeletonList, Stat, Text, space } from '../components/ui';

const listOf = (result) => (result.status === 'fulfilled' && Array.isArray(result.value.data) ? result.value.data : []);

const SellerDashboard = ({ navigation }) => {
  const { currentUser: user, refreshUser } = useAuth();
  const { ui } = useTheme();

  const [refreshing, setRefreshing] = useState(false);
  const [loading, setLoading] = useState(true);
  const [failed, setFailed] = useState(false);
  // null means not loaded, so a failed call never looks like a zero.
  const [productCount, setProductCount] = useState(null);
  const [walletBalance, setWalletBalance] = useState(null);
  const [averageRating, setAverageRating] = useState(null);
  const [totalSales, setTotalSales] = useState(null);
  const [statusOverview, setStatusOverview] = useState(null);
  const [lowStock, setLowStock] = useState([]);
  const [topMovers, setTopMovers] = useState(null);
  const [askToVerify, setAskToVerify] = useState(false);
  const [shopPhoto, setShopPhoto] = useState(null);
  const [savingPhoto, setSavingPhoto] = useState(false);

  const isVerified = user?.isVerified === true;
  const isSeller = user?.role?.toUpperCase() === 'SELLER';

  const fetchDashboardData = useCallback(async () => {
    if (!isSeller) { setLoading(false); return; }
    const [products, wallet, stats, overview, stock, movers, photo] = await Promise.allSettled([
      apiClient.get('/Products/seller/my-products'),
      apiClient.get('/wallet/balance'),
      apiClient.get('/seller/orders/profile-stats'),
      apiClient.get('/seller/orders/status-overview'),
      apiClient.get('/seller/orders/low-stock-alerts'),
      apiClient.get('/seller/orders/top-movers'),
      apiClient.get('/seller/shop-photo'),
    ]);

    if (products.status === 'fulfilled') setProductCount(listOf(products).length);
    if (wallet.status === 'fulfilled') setWalletBalance(wallet.value.data?.balance ?? 0);
    if (stats.status === 'fulfilled') {
      const s = stats.value.data || {};
      setAverageRating(Number(s.averageRating) || 0);
      setTotalSales(s.totalSales ?? 0);
    }
    if (overview.status === 'fulfilled') setStatusOverview(listOf(overview));
    if (stock.status === 'fulfilled') setLowStock(listOf(stock));
    if (movers.status === 'fulfilled') setTopMovers(listOf(movers));
    if (photo.status === 'fulfilled') setShopPhoto(photo.value.data?.url || null);
    setFailed([products, wallet, stats].every((r) => r.status === 'rejected'));
    setLoading(false);
  }, [isSeller]);

  useFocusEffect(useCallback(() => { fetchDashboardData(); }, [fetchDashboardData]));

  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    // Approval happens on our side, so pulling to refresh is how a seller sees it.
    await Promise.all([fetchDashboardData(), isVerified ? null : refreshUser?.()]);
    setRefreshing(false);
  }, [fetchDashboardData, isVerified, refreshUser]);

  const open = (route) => (isVerified ? navigation.navigate(route) : setAskToVerify(true));

  // Buyers see this photo on the shop and next to every product
  const changeShopPhoto = async () => {
    if (savingPhoto) return;
    const uri = await pickImage({ square: true, quality: 0.7 });
    if (!uri) return;
    setSavingPhoto(true);
    try {
      const body = new FormData();
      body.append('photo', toUpload(uri));
      const { data } = await apiClient.post('/seller/shop-photo', body, { headers: { 'Content-Type': 'multipart/form-data' }, timeout: 90000 });
      setShopPhoto(data?.url || null);
      Toast.show({ type: 'success', text1: 'Shop photo saved', text2: 'Buyers see it on your shop.' });
    } catch (error) {
      Toast.show({ type: 'error', text1: "We couldn't save the photo", text2: error.response?.data?.message || 'Check your connection and try again.' });
    } finally {
      setSavingPhoto(false);
    }
  };

  // The same stages as the orders screen, so the numbers match its filters
  const count = (stage) => (statusOverview || [])
    .filter((s) => sellerStage(pick(s, 'status')) === stage)
    .reduce((sum, s) => sum + (Number(pick(s, 'count')) || 0), 0);
  const newOrders = count('new');
  const toSend = count('send');
  const onTheRoad = count('road');

  const lock = isVerified ? undefined : <Lock size={18} color={ui.inkFaint} />;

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
          It takes a few minutes. You need your ID and a selfie.
        </Notice>
      ) : null}
      {failed ? (
        <Notice tone="danger" icon={WifiOff} title="We couldn't load your farm" action="Try again" onAction={fetchDashboardData} style={{ marginTop: space.xl }}>
          Check your connection.
        </Notice>
      ) : null}
      {isVerified && lowStock.length > 0 ? (
        <Notice tone="warning" icon={TriangleAlert} title={`${lowStock.length} ${lowStock.length === 1 ? 'product is' : 'products are'} running low`} action="Check your products" onAction={() => open('Inventory')} style={{ marginTop: space.xl }}>
          {lowStock.slice(0, 3).map((p) => pick(p, 'name')).filter(Boolean).join(', ')}
        </Notice>
      ) : null}

      <Section title="Orders">
        {loading ? <SkeletonList count={1} height={96} /> : (
          <Card onPress={() => open('ActiveOrders')} accessibilityLabel={`Orders: ${newOrders} new, ${toSend} to send, ${onTheRoad} on the road`}>
            <View style={{ flexDirection: 'row', gap: space.lg }}>
              <Stat label="New" value={statusOverview ? newOrders : '–'} tone={newOrders ? 'warning' : undefined} />
              <Stat label="To send" value={statusOverview ? toSend : '–'} />
              <Stat label="On the road" value={statusOverview ? onTheRoad : '–'} />
            </View>
            {newOrders > 0 ? (
              <Text variant="smallStrong" color="link" style={{ marginTop: space.md }}>
                {`Review ${newOrders === 1 ? 'the new order' : `${newOrders} new orders`}`}
              </Text>
            ) : null}
          </Card>
        )}
      </Section>

      <Section title="Run your farm">
        <RowGroup>
          <Row
            leading={<Avatar name={user?.businessName || user?.name} uri={getValidUri(shopPhoto)} size={42} />}
            title="Shop photo"
            subtitle={savingPhoto ? 'Saving your photo…' : shopPhoto ? 'Buyers see it on your shop. Tap to change it' : 'Add a photo of your shop or farm'}
            onPress={changeShopPhoto}
          />
          <Row icon={ClipboardList} title="Orders to fill" subtitle="Accept, pack and send" right={lock} onPress={() => open('ActiveOrders')} />
          <Row icon={Package} title="Your products" subtitle={isVerified && productCount != null ? `${productCount} listed` : 'Prices, photos and sizes'} right={lock} onPress={() => open('Inventory')} />
          {isVerified ? <Row icon={BadgeCheck} title="Verification" subtitle="Your account is verified" onPress={() => navigation.navigate('SellerVerification')} /> : null}
        </RowGroup>
      </Section>

      {isVerified && !loading ? (
        <Section title="How you're doing">
          <Card style={{ flexDirection: 'row', gap: space.lg }}>
            <Stat label="Total sales" value={moneyOrBlank(totalSales)} />
            <Stat label="Buyer rating" value={averageRating ? `${averageRating.toFixed(1)} of 5` : averageRating === 0 ? 'None yet' : '–'} />
          </Card>
        </Section>
      ) : null}

      {isVerified && topMovers ? (
        <Section title="Best sellers">
          {topMovers.length ? (
            <RowGroup>
              {topMovers.slice(0, 3).map((item, i) => (
                <Row
                  key={i}
                  leading={<Text variant="title" color="inkFaint" style={{ width: 26 }}>{i + 1}</Text>}
                  title={pick(item, 'productName') || 'Product'}
                  value={`${pick(item, 'totalSold') ?? 0} sold`}
                />
              ))}
            </RowGroup>
          ) : (
            <Card><EmptyState icon={TrendingUp} title="No sales yet" body="Your best sellers show here after your first orders." style={{ paddingVertical: space.lg }} /></Card>
          )}
        </Section>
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
