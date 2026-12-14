import React, { useCallback, useEffect, useState } from 'react';
import { View } from 'react-native';
import { ShieldCheck, WifiOff } from 'lucide-react-native';
import apiClient from '../services/apiClient';
import { Button, EmptyState, Field, IconTile, Screen, SkeletonList, Text, space } from '../components/ui';
import PinPad, { PIN_LENGTH } from './components/PinPad';

export default function SetPinScreen({ navigation }) {
  const [hasPin, setHasPin] = useState(null); // null while we ask the server
  const [loadFailed, setLoadFailed] = useState(false);
  const [password, setPassword] = useState('');
  const [passwordError, setPasswordError] = useState('');
  const [askingPassword, setAskingPassword] = useState(false);
  const [pin, setPin] = useState('');
  const [confirmPin, setConfirmPin] = useState('');
  const [confirming, setConfirming] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [done, setDone] = useState(false);

  const loadStatus = useCallback(async () => {
    setLoadFailed(false);
    try {
      const { data } = await apiClient.get('/wallet/status');
      setHasPin(!!data.hasPin);
      setAskingPassword(!!data.hasPin);
    } catch (e) {
      setLoadFailed(true);
    }
  }, []);
  useEffect(() => { loadStatus(); }, [loadStatus]);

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
      await apiClient.post('/wallet/set-pin', { pin, password: hasPin ? password : undefined });
      setDone(true);
    } catch (e) {
      console.error('Set PIN Error:', e);
      const message = e.response?.data?.message || "We couldn't save your PIN. Check your connection and try again.";
      if (message.includes('password')) {
        // The server checks the password together with the new PIN.
        startAgain();
        setHasPin(true);
        setPasswordError(message);
        setAskingPassword(true);
      } else {
        setError(message);
        setConfirmPin('');
      }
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

  if (hasPin === null) {
    return (
      <Screen title="Wallet PIN">
        {loadFailed ? (
          <EmptyState icon={WifiOff} title="We couldn't open this page" body="Check your connection and try again." action="Try again" onAction={loadStatus} />
        ) : <SkeletonList count={1} height={220} />}
      </Screen>
    );
  }

  if (askingPassword) {
    return (
      <Screen title="Change wallet PIN" footer={<Button title="Continue" disabled={!password} onPress={() => setAskingPassword(false)} />}>
        <Text color="inkSoft" style={{ marginBottom: space.lg }}>
          Enter the password you sign in with, so nobody else can change your PIN. You can do this even if you forgot the old PIN.
        </Text>
        <Field
          label="Your password"
          password
          autoCapitalize="none"
          autoComplete="current-password"
          value={password}
          error={passwordError}
          onChangeText={(text) => { setPassword(text); setPasswordError(''); }}
        />
      </Screen>
    );
  }

  return (
    <Screen
      title={hasPin ? 'Change wallet PIN' : 'Wallet PIN'}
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
        <Text variant="title" align="center" accessibilityRole="header">{confirming ? 'Enter it again' : hasPin ? 'Choose a new 4-digit PIN' : 'Choose a 4-digit PIN'}</Text>
        <Text color="inkSoft" align="center" style={{ marginTop: space.xs, maxWidth: 300 }}>
          {confirming ? 'So we know you typed it correctly.' : 'Pick something only you know. Avoid birthdays and 1234.'}
        </Text>
      </View>
      <PinPad value={value} onChange={onChange} error={error} disabled={loading} />
    </Screen>
  );
}
