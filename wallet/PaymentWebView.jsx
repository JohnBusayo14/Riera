import React, { useRef, useState } from 'react';
import { ActivityIndicator, View } from 'react-native';
import { WebView } from 'react-native-webview';
import { AlertCircle, CheckCircle2, Clock } from 'lucide-react-native';
import { useTheme } from '../context/ThemeContext';
import apiClient from '../services/apiClient';
import ProfessionalModal from '../components/ProfessionalModal';
import { money } from '../utils/format';
import { Button, EmptyState, IconTile, Screen, Text, space } from '../components/ui';

const RESULT = {
  paid: { icon: CheckCircle2, title: 'Money added', body: (amount) => `${amount ? money(amount) : 'Your payment'} is in your wallet and ready to use.` },
  failed: { icon: AlertCircle, title: 'Payment did not go through', body: () => 'Nothing was added to your wallet.' },
  pending: { icon: Clock, title: 'Payment is being confirmed', body: () => 'Your bank is still confirming it. Your balance updates on its own, so please do not pay again.' },
};

/** Paystack checkout, then confirmation with our server. */
export default function PaymentWebView({ navigation, route }) {
  const { ui } = useTheme();
  const { url, reference, amount } = route.params || {};
  const [phase, setPhase] = useState('paying'); // paying | checking | paid | pending | failed
  const [confirmLeave, setConfirmLeave] = useState(false);
  const started = useRef(false);

  const verify = async () => {
    if (!reference) return setPhase('pending');
    setPhase('checking');
    try {
      await apiClient.post('/wallet/verify', { reference });
      setPhase('paid');
    } catch (error) {
      setPhase(error.response?.data?.status === 'failed' ? 'failed' : 'pending');
    }
  };

  const handleNavigationStateChange = ({ url: current = '' }) => {
    const finished = current.includes('/paystack/return') || current.includes('checkout-success') || current.includes('status=success');
    if (!finished || started.current) return;
    started.current = true; // The page reports several URL changes; confirm the payment once.
    setPhase('checking');
    setTimeout(verify, 1000);
  };

  // Someone who topped up during checkout goes back to it, not to the wallet.
  const routes = navigation.getState?.()?.routes || [];
  const fromCheckout = /^Market/.test(routes[routes.length - 3]?.name || '');
  const toWallet = () => navigation.reset({ index: 1, routes: [{ name: 'DrawerRoot' }, { name: 'Wallet' }] });

  if (!url) {
    return (
      <Screen title="Payment">
        <EmptyState icon={AlertCircle} title="This payment link doesn't work" body="Go back and start the top-up again." action="Go back" onAction={() => navigation.goBack()} />
      </Screen>
    );
  }

  if (RESULT[phase]) {
    const { icon, title, body } = RESULT[phase];
    return (
      <Screen
        header={null}
        contentStyle={{ justifyContent: 'center', alignItems: 'center' }}
        footer={(
          <View style={{ gap: space.sm }}>
            {fromCheckout ? <Button title="Back to checkout" onPress={() => navigation.pop(2)} /> : null}
            <Button title="Go to wallet" variant={fromCheckout ? 'ghost' : 'primary'} onPress={toWallet} />
          </View>
        )}
      >
        <IconTile icon={icon} tone={phase === 'failed' ? 'danger' : 'field'} size={88} />
        <Text variant="display" align="center" accessibilityRole="header" style={{ marginTop: space.xl }}>{title}</Text>
        <Text color="inkSoft" align="center" style={{ marginTop: space.sm, maxWidth: 320 }}>{body(amount)}</Text>
      </Screen>
    );
  }

  return (
    <Screen
      title="Secure payment"
      subtitle={amount ? `${money(amount)} with Paystack` : 'Paystack'}
      onBack={() => setConfirmLeave(true)}
      scroll={false}
      contentStyle={{ maxWidth: '100%' }}
    >
      <WebView
        source={{ uri: url }}
        onNavigationStateChange={handleNavigationStateChange}
        startInLoadingState
        renderError={() => (
          <View style={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, justifyContent: 'center', backgroundColor: ui.canvas }}>
            <EmptyState icon={AlertCircle} title="The payment page didn't load" body="Check your connection. If you already paid, check the payment before trying again." action="Check my payment" onAction={verify} />
          </View>
        )}
        renderLoading={() => (
          <View style={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, alignItems: 'center', justifyContent: 'center', backgroundColor: ui.canvas }}>
            <ActivityIndicator size="large" color={ui.link} />
          </View>
        )}
      />
      {phase === 'checking' ? (
        <View style={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, alignItems: 'center', justifyContent: 'center', backgroundColor: ui.canvas, padding: space.xl }}>
          <ActivityIndicator size="large" color={ui.link} />
          <Text variant="heading" align="center" style={{ marginTop: space.lg }}>Confirming your payment</Text>
          <Text color="inkSoft" align="center" style={{ marginTop: space.xs }}>Please keep the app open.</Text>
        </View>
      ) : null}
      <ProfessionalModal
        visible={confirmLeave}
        onClose={() => setConfirmLeave(false)}
        type="warning"
        title="Leave this payment?"
        message="If you have already paid, stay here until we confirm it."
        buttons={[
          { text: 'Leave', style: 'destructive', onPress: () => navigation.goBack() },
          { text: 'Stay', style: 'default' },
        ]}
      />
    </Screen>
  );
}
