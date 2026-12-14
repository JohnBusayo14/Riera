import React, { useState } from 'react';
import { ArrowRight, ShieldCheck } from 'lucide-react-native';
import apiClient from '../services/apiClient';
import { money } from '../utils/format';
import { Button, Notice, Screen, space } from '../components/ui';
import AmountInput from './components/AmountInput';

const MIN_AMOUNT = 500;

export default function AddFundsScreen({ navigation, route }) {
  // Checkout passes the shortfall so the buyer doesn't have to work it out.
  const suggested = Number(route.params?.amount) || 0;
  const [amount, setAmount] = useState(suggested ? String(Math.max(Math.ceil(suggested), MIN_AMOUNT)) : '');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const onChange = (value) => {
    setAmount(value);
    setError('');
  };

  const handleAddFunds = async () => {
    const numAmount = parseFloat(amount);
    if (!numAmount || numAmount <= 0) {
      setError('Enter how much you want to add.');
      return;
    }
    if (numAmount < MIN_AMOUNT) {
      setError(`The smallest top-up is ${money(MIN_AMOUNT)}.`);
      return;
    }

    setLoading(true);
    try {
      const response = await apiClient.post('/wallet/initialize', { amount: numAmount });
      const { authorizationUrl, reference } = response.data;
      navigation.navigate('PaymentWebView', { url: authorizationUrl, reference, amount: numAmount });
    } catch (err) {
      setError(err.response?.data?.message || "We couldn't start the payment. Check your connection and try again.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <Screen
      title="Add money"
      footer={(
        <Button
          title={parseFloat(amount) > 0 ? `Pay ${money(parseFloat(amount))}` : 'Continue to payment'}
          iconRight={ArrowRight}
          loading={loading}
          onPress={handleAddFunds}
        />
      )}
    >
      <AmountInput
        label="How much do you want to add?"
        value={amount}
        onChange={onChange}
        error={error}
        hint={suggested ? `Your order needs ${money(suggested)} more.` : `From ${money(MIN_AMOUNT)}`}
        autoFocus={!suggested}
      />
      <Notice tone="success" icon={ShieldCheck} title="You pay on Paystack's secure page" style={{ marginTop: space.xl }}>
        Your card details are never stored in this app. The money shows in your wallet as soon as the payment clears.
      </Notice>
    </Screen>
  );
}
