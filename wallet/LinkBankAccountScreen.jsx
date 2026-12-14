import React, { useEffect, useState } from 'react';
import { View } from 'react-native';
import { BadgeCheck, ChevronRight, Landmark, Lock } from 'lucide-react-native';
import { useTheme } from '../context/ThemeContext';
import apiClient from '../services/apiClient';
import {
  Button, Card, Field, IconTile, KeyValue, Notice, Screen, SelectField, Steps, Text, space,
} from '../components/ui';

const ACCOUNT_DIGITS = 10; // Every Nigerian bank account number (NUBAN)

export default function LinkBankAccountScreen({ navigation, route }) {
  const { ui } = useTheme();
  const [selectedBank, setSelectedBank] = useState(null);
  const [accountNumber, setAccountNumber] = useState('');
  const [accountName, setAccountName] = useState('');
  const [pin, setPin] = useState('');
  const [errors, setErrors] = useState({});
  const [problem, setProblem] = useState('');
  const [verifying, setVerifying] = useState(false);
  const [verified, setVerified] = useState(false);
  const [linking, setLinking] = useState(false);
  const [done, setDone] = useState(false);

  const clearError = (key) => {
    setProblem('');
    setErrors((prev) => ({ ...prev, [key]: undefined }));
  };

  useEffect(() => {
    if (!route.params?.selectedBank) return;
    setSelectedBank(route.params.selectedBank);
    clearError('bank');
    navigation.setParams({ selectedBank: null });
  }, [route.params?.selectedBank]);

  const handleVerifyAccount = async () => {
    const found = {};
    if (!selectedBank) found.bank = 'Choose your bank.';
    if (accountNumber.length !== ACCOUNT_DIGITS) found.number = `Enter all ${ACCOUNT_DIGITS} digits of your account number.`;
    setErrors(found);
    if (Object.keys(found).length) return;

    setVerifying(true);
    setProblem('');
    try {
      const response = await apiClient.post('/wallet/verify-bank', {
        accountNumber,
        bankCode: selectedBank.code,
        accountType: 'personal',
      });
      if (response.data.isValid ?? response.data.IsValid) {
        setAccountName(response.data.accountName ?? response.data.AccountName ?? '');
        setVerified(true);
      } else setProblem(response.data.message || "These details don't match the bank's records.");
    } catch (error) {
      console.error('Verification Error:', error.response?.data);
      setProblem(error.response?.data?.message || "We couldn't check the account. Make sure the bank and account number are right.");
    } finally {
      setVerifying(false);
    }
  };

  const handleLinkAccount = async () => {
    setLinking(true);
    setProblem('');
    try {
      await apiClient.post('/wallet/link-bank', {
        accountNumber,
        bankCode: selectedBank.code,
        bankName: selectedBank.name,
        accountName,
        accountType: 'personal',
        pin,
        setAsPrimary: true,
      });
      setDone(true);
    } catch (error) {
      console.error('Linking Error:', error.response?.data);
      setProblem(error.response?.data?.message || "We couldn't link the account. Check your PIN and try again.");
    } finally {
      setLinking(false);
    }
  };

  if (done) {
    return (
      <Screen
        header={null}
        contentStyle={{ justifyContent: 'center', alignItems: 'center' }}
        footer={<Button title="Done" onPress={() => navigation.goBack()} />}
      >
        <IconTile icon={BadgeCheck} tone="field" size={88} />
        <Text variant="display" align="center" accessibilityRole="header" style={{ marginTop: space.xl }}>Bank account linked</Text>
        <Text color="inkSoft" align="center" style={{ marginTop: space.sm, maxWidth: 320 }}>
          {`Withdrawals will be paid to your ${selectedBank?.name} account.`}
        </Text>
      </Screen>
    );
  }

  return (
    <Screen
      title="Link a bank account"
      onBack={verified ? () => setVerified(false) : undefined}
      headerContent={<Steps current={verified ? 2 : 1} total={2} label={verified ? 'Approve' : 'Account details'} style={{ marginTop: space.md }} />}
      footer={verified ? (
        <Button title="Link this account" loading={linking} disabled={pin.length !== 4} onPress={handleLinkAccount} />
      ) : (
        <Button title="Check these details" loading={verifying} onPress={handleVerifyAccount} />
      )}
    >
      {problem ? <Notice tone="danger" title={verified ? 'Not linked yet' : "We couldn't confirm this account"} style={{ marginBottom: space.lg }}>{problem}</Notice> : null}

      {verified ? (
        <>
          <Card>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.sm, marginBottom: space.sm }}>
              <BadgeCheck size={20} color={ui.success} />
              <Text variant="bodyStrong" color="success">Is this your account?</Text>
            </View>
            <KeyValue label="Bank" value={selectedBank?.name} />
            <KeyValue label="Account name" value={accountName} />
            <KeyValue label="Account number" value={accountNumber} />
            <Button title="Change details" variant="soft" size="sm" onPress={() => setVerified(false)} style={{ marginTop: space.md, alignSelf: 'flex-start' }} />
          </Card>
          <Field
            label="Wallet PIN"
            icon={Lock}
            placeholder="4 digits"
            keyboardType="number-pad"
            secureTextEntry
            maxLength={4}
            value={pin}
            onChangeText={(v) => { setPin(v.replace(/\D/g, '')); setProblem(''); }}
            style={{ marginTop: space.xl }}
          />
          <Button title="I don't have a PIN or forgot it" variant="ghost" size="sm" onPress={() => navigation.navigate('SetPin')} style={{ alignSelf: 'flex-start', marginTop: -space.sm, paddingHorizontal: 0 }} />
        </>
      ) : (
        <>
          <SelectField
            label="Bank"
            icon={Landmark}
            value={selectedBank?.name}
            placeholder="Choose your bank"
            error={errors.bank}
            onPress={() => navigation.navigate('BankSelector')}
            right={<ChevronRight size={19} color={ui.inkFaint} />}
          />
          <Field
            label="Account number"
            placeholder={`${ACCOUNT_DIGITS} digits`}
            keyboardType="number-pad"
            maxLength={ACCOUNT_DIGITS}
            value={accountNumber}
            error={errors.number}
            hint="We'll show you the name on the account before you link it."
            onChangeText={(v) => { setAccountNumber(v.replace(/\D/g, '')); clearError('number'); }}
          />
        </>
      )}
    </Screen>
  );
}
