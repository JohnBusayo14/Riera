import React, { useEffect, useState } from 'react';
import { ActivityIndicator, View } from 'react-native';
import { WebView } from 'react-native-webview';
import { useNavigation, useRoute } from '@react-navigation/native';
import { AlertCircle } from 'lucide-react-native';
import { useTheme } from '../context/ThemeContext';
import { walletApi } from '../api/walletApi';
import { money } from '../utils/format';
import { EmptyState, Screen } from '../components/ui';

export default function OzowPaymentScreen() {
  const navigation = useNavigation();
  const route = useRoute();
  const { ui } = useTheme();
  const amount = Number(route.params?.amount) || 0;

  const [paymentUrl, setPaymentUrl] = useState(null);
  const [problem, setProblem] = useState(null);
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    let active = true;
    const initializePayment = async () => {
      if (!(amount > 0)) {
        setProblem('Go back and choose an amount first.');
        return;
      }
      try {
        const response = await walletApi.post('/wallet/ozow/initialize', { Amount: amount, Method: 'OZOW' });
        const url = response.data?.PaymentUrl || response.data?.paymentUrl;
        if (!url) throw new Error('No payment URL received');
        if (active) setPaymentUrl(url);
      } catch (error) {
        console.error('Ozow Init Error:', error?.response?.data || error.message);
        if (active) setProblem("We couldn't connect to Ozow. No money was taken.");
      }
    };
    initializePayment();
    return () => { active = false; };
  }, [amount, attempt]);

  const handleNavigationStateChange = ({ url }) => {
    const lowerUrl = (url || '').toLowerCase();
    if (!lowerUrl) return;

    if (lowerUrl.includes('success')) {
      navigation.reset({ index: 1, routes: [{ name: 'DrawerRoot' }, { name: 'Wallet' }] });
      return;
    }
    const cancelled = lowerUrl.includes('/cancel') || lowerUrl.includes('status=cancelled');
    const failed = lowerUrl.includes('/error') || lowerUrl.includes('status=error');
    if (cancelled || failed) {
      setPaymentUrl(null);
      setProblem('The payment was cancelled or did not go through.');
    }
  };

  const spinner = (
    <View style={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, alignItems: 'center', justifyContent: 'center', backgroundColor: ui.canvas }}>
      <ActivityIndicator size="large" color={ui.link} />
    </View>
  );

  return (
    <Screen title="Instant EFT" subtitle={amount > 0 ? `${money(amount)} with Ozow` : undefined} scroll={false} contentStyle={{ maxWidth: '100%' }}>
      {problem ? (
        <EmptyState
          icon={AlertCircle}
          title="Payment not completed"
          body={problem}
          action={amount > 0 ? 'Try again' : 'Go back'}
          onAction={() => {
            if (!(amount > 0)) return navigation.goBack();
            setProblem(null);
            setAttempt(attempt + 1);
          }}
        />
      ) : paymentUrl ? (
        <WebView
          source={{ uri: paymentUrl }}
          onNavigationStateChange={handleNavigationStateChange}
          javaScriptEnabled
          domStorageEnabled
          startInLoadingState
          incognito
          renderLoading={() => spinner}
        />
      ) : spinner}
    </Screen>
  );
}
