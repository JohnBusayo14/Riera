import React, { useCallback, useState } from 'react';
import { useFocusEffect } from '@react-navigation/native';
import { ClipboardList, Lock, Package, PackagePlus, ShieldCheck, WifiOff } from 'lucide-react-native';
import { useAuth } from '../auth/AuthContext';
import { useTheme } from '../context/ThemeContext';
import apiClient from '../services/apiClient';
import ConsoleScreen from '../components/ConsoleScreen';
import ProfessionalModal from '../components/ProfessionalModal';
import { CURRENCY, money, moneyOrBlank } from '../utils/format';
import { BigFigure, Button, Notice, Row, RowGroup, Section, space } from '../components/ui';

const listOf = (result) => (result.status === 'fulfilled' && Array.isArray(result.value.data) ? result.value.data : []);

/**
 * The seller's home: the money they can withdraw and the two things they do every day.
 * The shop photo lives in Settings, and is first set during verification.
 */
const SellerDashboard = ({ navigation }) => {
  const { currentUser: user, refreshUser } = useAuth();
  const { ui } = useTheme();

  const [refreshing, setRefreshing] = useState(false);
  const [failed, setFailed] = useState(false);
  // null means not loaded, so a failed call never looks like a zero.
  const [productCount, setProductCount] = useState(null);
  const [walletBalance, setWalletBalance] = useState(null);
  const [askToVerify, setAskToVerify] = useState(false);

  const isVerified = user?.isVerified === true;
  const isSeller = user?.role?.toUpperCase() === 'SELLER';

  const fetchDashboardData = useCallback(async () => {
    if (!isSeller) return;
    const [products, wallet] = await Promise.allSettled([
      apiClient.get('/Products/seller/my-products'),
      apiClient.get('/wallet/balance'),
    ]);
    if (products.status === 'fulfilled') setProductCount(listOf(products).length);
    if (wallet.status === 'fulfilled') setWalletBalance(wallet.value.data?.balance ?? 0);
    setFailed(products.status === 'rejected' && wallet.status === 'rejected');
  }, [isSeller]);

  useFocusEffect(useCallback(() => { fetchDashboardData(); }, [fetchDashboardData]));

  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    // Approval happens on our side, so pulling to refresh is how a seller sees it.
    await Promise.all([fetchDashboardData(), isVerified ? null : refreshUser?.()]);
    setRefreshing(false);
  }, [fetchDashboardData, isVerified, refreshUser]);

  const open = (route) => (isVerified ? navigation.navigate(route) : setAskToVerify(true));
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
          It takes a few minutes. You need your ID, a selfie and a photo of your shop.
        </Notice>
      ) : null}
      {failed ? (
        <Notice tone="danger" icon={WifiOff} title="We couldn't load your farm" action="Try again" onAction={fetchDashboardData} style={{ marginTop: space.xl }}>
          Check your connection.
        </Notice>
      ) : null}

      <Section title="Run your farm">
        <RowGroup>
          <Row icon={ClipboardList} title="Orders to fill" subtitle="Accept, pack and send" right={lock} onPress={() => open('ActiveOrders')} />
          <Row icon={Package} title="Your products" subtitle={isVerified && productCount != null ? `${productCount} listed` : 'Prices, photos and how many are left'} right={lock} onPress={() => open('Inventory')} />
        </RowGroup>
      </Section>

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
