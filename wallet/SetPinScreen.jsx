import React, { useState } from 'react';
import { View } from 'react-native';
import { ShieldCheck } from 'lucide-react-native';
import apiClient from '../services/apiClient';
import { Button, IconTile, Screen, Text, space } from '../components/ui';
import PinPad, { PIN_LENGTH } from './components/PinPad';

export default function SetPinScreen({ navigation }) {
  const [pin, setPin] = useState('');
  const [confirmPin, setConfirmPin] = useState('');
  const [confirming, setConfirming] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [done, setDone] = useState(false);

  const value = confirming ? confirmPin : pin;
  const onChange = (next) => {
    setError('');
    if (confirming) setConfirmPin(next);
    else setPin(next);
  };

  const startAgain = () => {
    setPin('');
    setConfirmPin('');
    setConfirming(false);
    setError('');
  };

  const handleFinalizePin = async () => {
    if (!confirming) {
      setConfirming(true);
      return;
    }
    if (pin !== confirmPin) {
      setError("The two PINs don't match. Enter it again.");
      setConfirmPin('');
      return;
    }
    setLoading(true);
    try {
      await apiClient.post('/wallet/set-pin', { pin });
      setDone(true);
    } catch (e) {
      console.error('Set PIN Error:', e);
      setError(e.response?.data?.message || "We couldn't save your PIN. Check your connection and try again.");
      setConfirmPin('');
    } finally {
      setLoading(false);
    }
  };

  if (done) {
    return (
      <Screen
        header={null}
        contentStyle={{ justifyContent: 'center', alignItems: 'center' }}
        footer={<Button title="Done" onPress={() => navigation.goBack()} />}
      >
        <IconTile icon={ShieldCheck} tone="field" size={88} />
        <Text variant="display" align="center" accessibilityRole="header" style={{ marginTop: space.xl }}>Your PIN is set</Text>
        <Text color="inkSoft" align="center" style={{ marginTop: space.sm, maxWidth: 300 }}>You will need it each time you withdraw money.</Text>
      </Screen>
    );
  }

  return (
    <Screen
      title="Wallet PIN"
      onBack={confirming ? startAgain : undefined}
      footer={(
        <Button
          title={confirming ? 'Save PIN' : 'Continue'}
          loading={loading}
          disabled={value.length < PIN_LENGTH}
          onPress={handleFinalizePin}
        />
      )}
      contentStyle={{ justifyContent: 'center' }}
    >
      <View style={{ alignItems: 'center', marginBottom: space.xl }}>
        <Text variant="title" align="center" accessibilityRole="header">{confirming ? 'Enter it again' : 'Choose a 4-digit PIN'}</Text>
        <Text color="inkSoft" align="center" style={{ marginTop: space.xs, maxWidth: 300 }}>
          {confirming ? 'So we know you typed it correctly.' : 'Pick something only you know. Avoid birthdays and 1234.'}
        </Text>
      </View>
      <PinPad value={value} onChange={onChange} error={error} disabled={loading} />
    </Screen>
  );
}
