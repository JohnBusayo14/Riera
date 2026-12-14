import React, { useState } from 'react';
import { useNavigation, useRoute } from '@react-navigation/native';
import { ArrowRight, ShieldCheck } from 'lucide-react-native';
import { walletApi } from '../api/walletApi';
import { money } from '../utils/format';
import { Button, Card, KeyValue, Notice, Screen, Text, space } from '../components/ui';

/**
 * Hands a card payment over to Paystack. Card details are entered on Paystack's
 * page, so this screen only confirms the amount.
 */
export default function CardPaymentScreen() {
  const navigation = useNavigation();
  const route = useRoute();
  const rawAmount = route.params?.amount || 0;
  const amount = typeof rawAmount === 'string' ? parseFloat(rawAmount.replace(/,/g, '')) : Number(rawAmount);

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handlePay = async () => {
    setLoading(true);
    setError('');
    try {
      const response = await walletApi.initializePaystackPayment({ Amount: amount, Method: 'CARD' });
      const url = response?.AuthorizationUrl || response?.authorizationUrl;
      const reference = response?.Reference || response?.reference;
      if (!url) throw new Error('Secure payment URL missing.');
      navigation.navigate('PaymentWebView', { url, reference, amount });
    } catch (err) {
      setError(err.response?.data?.Message || err.response?.data?.message || "We couldn't start the payment. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <Screen
      title="Pay by card"
      footer={<Button title={`Pay ${money(amount)}`} iconRight={ArrowRight} loading={loading} disabled={!(amount > 0)} onPress={handlePay} />}
    >
      <Card>
        <Text variant="smallStrong" color="inkSoft">You are paying</Text>
        <Text variant="hero" numberOfLines={1} adjustsFontSizeToFit style={{ marginVertical: space.xs }}>{money(amount)}</Text>
        <KeyValue label="To" value="Your wallet" />
        <KeyValue label="Paid with" value="Debit or credit card" />
      </Card>
      {error ? <Notice tone="danger" title="Payment not started" style={{ marginTop: space.lg }}>{error}</Notice> : null}
      <Notice tone="success" icon={ShieldCheck} title="Card details stay with Paystack" style={{ marginTop: space.lg }}>
        You enter your card on their secure page. We never see or store the number.
      </Notice>
    </Screen>
  );
}
