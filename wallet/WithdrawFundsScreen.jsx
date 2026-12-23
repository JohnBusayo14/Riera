import React, { useCallback, useState } from 'react';
import { View } from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import { CheckCircle2, Landmark, Plus, Trash2, WifiOff } from 'lucide-react-native';
import { useTheme } from '../context/ThemeContext';
import apiClient from '../services/apiClient';
import ProfessionalModal from '../components/ProfessionalModal';
import { money } from '../utils/format';
import {
  Button, Card, Choice, EmptyState, IconButton, IconTile, KeyValue, Notice, Screen, Section, Sheet, SkeletonList, Text, space,
} from '../components/ui';
import AmountInput from './components/AmountInput';
import PinPad, { PIN_LENGTH } from './components/PinPad';

const MIN_AMOUNT = 1000;
// The whole number and the name on the account, so the person can check it before the money goes
const accountLine = (bank) => [bank?.accountNumber, bank?.accountName].filter(Boolean).join(', ');

export default function WithdrawFundsScreen({ navigation }) {
  const { ui } = useTheme();
  const [amount, setAmount] = useState('');
  const [amountError, setAmountError] = useState('');
  const [balance, setBalance] = useState(0);
  const [bankAccounts, setBankAccounts] = useState([]);
  const [selectedBank, setSelectedBank] = useState(null);
  const [loading, setLoading] = useState(true);
  const [failed, setFailed] = useState(false);
  const [showPinModal, setShowPinModal] = useState(false);
  const [pin, setPin] = useState('');
  const [pinError, setPinError] = useState('');
  const [withdrawing, setWithdrawing] = useState(false);
  const [bankToRemove, setBankToRemove] = useState(null);
  const [removing, setRemoving] = useState(false);
  const [problem, setProblem] = useState('');
  const [done, setDone] = useState(false);

  const fetchData = useCallback(async () => {
    try {
      const [balanceRes, banksRes] = await Promise.all([
        apiClient.get('/wallet/balance'),
        apiClient.get('/wallet/bank-accounts'),
      ]);
      setBalance(Number(balanceRes.data?.balance) || 0);
      const accounts = Array.isArray(banksRes.data) ? banksRes.data : [];
      setBankAccounts(accounts);
      setSelectedBank(accounts.find((b) => b.isPrimary) || accounts[0] || null);
      setFailed(false);
    } catch (error) {
      console.error('Fetch error:', error);
      setFailed(true);
    } finally {
      setLoading(false);
    }
  }, []);

  useFocusEffect(useCallback(() => { fetchData(); }, [fetchData]));

  const linkBank = () => navigation.navigate('LinkBankAccount', { fromWithdrawal: true });

  const handleDeleteBank = async () => {
    const bank = bankToRemove;
    setRemoving(true);
    setProblem('');
    try {
      await apiClient.delete(`/wallet/bank-accounts/${bank.id}`);
      const updated = bankAccounts.filter((b) => b.id !== bank.id);
      setBankAccounts(updated);
      if (selectedBank?.id === bank.id) setSelectedBank(updated.find((b) => b.isPrimary) || updated[0] || null);
    } catch (error) {
      setProblem(error.response?.data?.message || "We couldn't remove that bank account.");
    } finally {
      setRemoving(false);
      setBankToRemove(null);
    }
  };

  const handleInitiateWithdraw = () => {
    const numAmount = parseFloat(amount);
    if (!numAmount || numAmount <= 0) return setAmountError('Enter how much you want to withdraw.');
    if (numAmount < MIN_AMOUNT) return setAmountError(`The smallest withdrawal is ${money(MIN_AMOUNT)}.`);
    if (numAmount > balance) return setAmountError(`You have ${money(balance)} available.`);
    if (!selectedBank) return setProblem('Link a bank account first so we know where to pay you.');
    setPin('');
    setPinError('');
    setShowPinModal(true);
  };

  const handleConfirmWithdraw = async () => {
    setWithdrawing(true);
    setPinError('');
    try {
      await apiClient.post('/wallet/withdraw', {
        amount: parseFloat(amount),
        pin,
        bankAccountId: selectedBank.id,
      });
      setShowPinModal(false);
      setDone(true);
    } catch (error) {
      const message = error.response?.data?.message || "The withdrawal didn't go through. Please try again.";
      setPin('');
      // A wrong PIN is fixed in the sheet. Anything else needs the form behind it.
      if (message.includes('PIN') || message.includes('Incorrect')) {
        setPinError(message);
      } else {
        setShowPinModal(false);
        setProblem(message);
      }
    } finally {
      setWithdrawing(false);
    }
  };

  if (done) {
    return (
      <Screen
        header={null}
        contentStyle={{ justifyContent: 'center', alignItems: 'center' }}
        footer={<Button title="Back to wallet" onPress={() => navigation.goBack()} />}
      >
        <IconTile icon={CheckCircle2} tone="field" size={88} />
        <Text variant="display" align="center" accessibilityRole="header" style={{ marginTop: space.xl }}>Withdrawal on its way</Text>
        <Text color="inkSoft" align="center" style={{ marginTop: space.sm, maxWidth: 320 }}>
          {`${money(parseFloat(amount))} should reach your ${selectedBank?.bankName} account within 24 to 48 hours.`}
        </Text>
      </Screen>
    );
  }

  if (loading || failed) {
    return (
      <Screen title="Withdraw">
        {loading ? <SkeletonList count={3} height={110} /> : (
          <EmptyState icon={WifiOff} title="We couldn't load your accounts" body="Check your connection and try again." action="Try again" onAction={() => { setLoading(true); fetchData(); }} />
        )}
      </Screen>
    );
  }

  return (
    <Screen title="Withdraw" footer={<Button title="Continue" onPress={handleInitiateWithdraw} />}>
      {problem ? <Notice tone="danger" title="Something needs your attention" style={{ marginBottom: space.lg }}>{problem}</Notice> : null}
      <AmountInput
        label="How much do you want to withdraw?"
        value={amount}
        onChange={(v) => { setAmount(v); setAmountError(''); setProblem(''); }}
        error={amountError}
        hint={`${money(balance)} available`}
        max={balance}
      />

      <Section title="Pay it to">
        {bankAccounts.length === 0 ? (
          <Card>
            <Text variant="bodyStrong">No bank account linked</Text>
            <Text variant="small" color="inkSoft" style={{ marginTop: 2 }}>Link one so we know where to send your money.</Text>
            <Button title="Link a bank account" icon={Plus} variant="accent" onPress={linkBank} style={{ marginTop: space.lg }} />
          </Card>
        ) : (
          <View style={{ gap: space.md }}>
            {bankAccounts.map((bank) => (
              <View key={bank.id} style={{ flexDirection: 'row', alignItems: 'center', gap: space.xs }}>
                <Choice
                  icon={Landmark}
                  title={bank.bankName}
                  subtitle={accountLine(bank)}
                  selected={selectedBank?.id === bank.id}
                  onPress={() => setSelectedBank(bank)}
                  style={{ flex: 1 }}
                />
                <IconButton icon={<Trash2 size={19} color={ui.inkSoft} />} label={`Remove ${bank.bankName}`} variant="ghost" size={44} onPress={() => setBankToRemove(bank)} />
              </View>
            ))}
            <Button title="Link another account" icon={Plus} variant="ghost" onPress={linkBank} />
          </View>
        )}
      </Section>

      <Sheet
        visible={showPinModal}
        onClose={() => setShowPinModal(false)}
        dismissable={!withdrawing}
        title="Enter your PIN"
        footer={(
          <Button
            title={`Withdraw ${money(parseFloat(amount))}`}
            loading={withdrawing}
            disabled={pin.length < PIN_LENGTH}
            onPress={handleConfirmWithdraw}
          />
        )}
      >
        <KeyValue label="To" value={selectedBank?.bankName} />
        <KeyValue label="Account number" value={selectedBank?.accountNumber} />
        {selectedBank?.accountName ? <KeyValue label="Account name" value={selectedBank.accountName} /> : null}
        <PinPad
          value={pin}
          onChange={(v) => { setPin(v); setPinError(''); }}
          error={pinError}
          disabled={withdrawing}
          style={{ marginTop: space.lg }}
        />
      </Sheet>

      <ProfessionalModal
        visible={!!bankToRemove}
        onClose={() => setBankToRemove(null)}
        type="warning"
        title="Remove this bank account?"
        message={bankToRemove ? `${bankToRemove.bankName}, ${bankToRemove.accountNumber}. You can link it again later.` : ''}
        buttons={[
          { text: 'Keep it', style: 'cancel', disabled: removing },
          { text: 'Remove', style: 'destructive', loading: removing, autoClose: false, onPress: handleDeleteBank },
        ]}
      />
    </Screen>
  );
}
