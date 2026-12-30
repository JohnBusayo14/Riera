import React, { useCallback, useMemo, useState } from 'react';
import { Pressable, View } from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import {
  ArrowDownLeft, ArrowUpRight, Eye, EyeOff, KeyRound, Landmark, Plus, ReceiptText, WifiOff,
} from 'lucide-react-native';
import { useTheme } from '../context/ThemeContext';
import { useAuth } from '../auth/AuthContext';
import { walletApi } from '../api/walletApi';
import apiClient from '../services/apiClient';
import ProfessionalModal from '../components/ProfessionalModal';
import { CURRENCY, dateTime, money, pick } from '../utils/format';
import {
  Button, Card, EmptyState, KeyValue, Notice, Pill, Row, RowGroup, Screen, Section, Segmented, Sheet,
  SkeletonList, Stat, Text, radius, space,
} from '../components/ui';

const FILTERS = [
  { id: 'ALL', label: 'All' },
  { id: 'CREDIT', label: 'Money in' },
  { id: 'DEBIT', label: 'Money out' },
];
const PAGE = 10;
const HIDDEN = `${CURRENCY} ••••••`;

const TX_STATUS = {
  SUCCESS: { label: 'Complete', tone: 'success' },
  COMPLETED: { label: 'Complete', tone: 'success' },
  PENDING: { label: 'Pending', tone: 'warning' },
  FAILED: { label: 'Failed', tone: 'danger' },
};
const txStatus = (tx) => {
  const raw = String(pick(tx, 'status') || '').toUpperCase();
  return TX_STATUS[raw] || { label: pick(tx, 'status') || 'Complete', tone: 'neutral' };
};
const txType = (tx) => String(pick(tx, 'type') || '').toUpperCase();
const txAmount = (tx) => Number(pick(tx, 'amount')) || 0;
// A top-up counts once it is paid. A withdrawal leaves the balance as soon as it is requested.
const moved = (tx) => {
  const { tone } = txStatus(tx);
  if (tone === 'danger') return false;
  return txType(tx) !== 'CREDIT' || tone !== 'warning';
};
const signed = (tx) => `${moved(tx) ? (txType(tx) === 'CREDIT' ? '+' : '-') : ''}${money(txAmount(tx))}`;

/** Asks the server how waiting top-ups ended. True when one of them changed. */
const settleTopUps = async (list) => {
  const waiting = list
    .filter((tx) => txType(tx) === 'CREDIT' && txStatus(tx).tone === 'warning' && pick(tx, 'reference'))
    .slice(0, 3);
  const changed = await Promise.all(waiting.map((tx) => apiClient
    .post('/wallet/verify', { reference: pick(tx, 'reference') }, { _silent: true })
    .then(() => true)
    .catch((error) => error.response?.data?.status === 'failed')));
  return changed.some(Boolean);
};

export default function WalletScreen({ navigation }) {
  const { ui } = useTheme();
  const { currentUser } = useAuth();
  // Buyers can only add money and spend it on orders. Sellers and drivers also withdraw.
  const isBuyer = String(pick(currentUser, 'role') || '').toUpperCase() === 'BUYER';
  const [balance, setBalance] = useState(0);
  const [held, setHeld] = useState(0);
  const [transactions, setTransactions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [failed, setFailed] = useState(false);
  const [showBalance, setShowBalance] = useState(true);
  const [hasPin, setHasPin] = useState(true);
  const [askForPin, setAskForPin] = useState(false);
  const [filter, setFilter] = useState('ALL');
  const [limit, setLimit] = useState(PAGE);
  const [openTx, setOpenTx] = useState(null);

  // The same screen is a bottom tab and a page reached from the seller and driver homes.
  const isTab = navigation.getState?.()?.type === 'tab';

  const fetchWalletData = useCallback(async (settling = false) => {
    // Only decides whether to offer "Set a PIN"; the withdrawal itself checks the PIN on the server.
    apiClient.get('/wallet/status', { _silent: true })
      .then(({ data }) => setHasPin(pick(data, 'hasPin') !== false))
      .catch(() => {});
    try {
      const data = await walletApi.getWallet();
      setBalance(pick(data, 'balance') ?? 0);
      setHeld(Number(pick(data, 'escrowBalance')) || 0);
      const list = pick(data, 'transactions');
      setTransactions(Array.isArray(list) ? list : []);
      setFailed(false);
      if (!settling && Array.isArray(list) && await settleTopUps(list)) await fetchWalletData(true);
    } catch (error) {
      console.error('Wallet fetch error:', error);
      setFailed(true);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useFocusEffect(useCallback(() => { fetchWalletData(); }, [fetchWalletData]));

  const onRefresh = useCallback(() => {
    setRefreshing(true);
    fetchWalletData();
  }, [fetchWalletData]);

  const month = useMemo(() => {
    const now = new Date();
    const total = (type) => transactions
      .filter((tx) => {
        const date = new Date(pick(tx, 'timestamp'));
        return txType(tx) === type && moved(tx) && date.getMonth() === now.getMonth() && date.getFullYear() === now.getFullYear();
      })
      .reduce((sum, tx) => sum + txAmount(tx), 0);
    return { income: total('CREDIT'), expenses: total('DEBIT') };
  }, [transactions]);

  const shown = useMemo(
    () => (filter === 'ALL' ? transactions : transactions.filter((tx) => txType(tx) === filter)),
    [transactions, filter],
  );

  const onWithdraw = () => (hasPin ? navigation.navigate('WithdrawFunds') : setAskForPin(true));

  const eye = (
    <Pressable
      onPress={() => setShowBalance(!showBalance)}
      accessibilityRole="button"
      accessibilityLabel={showBalance ? 'Hide balance' : 'Show balance'}
      hitSlop={14}
    >
      {showBalance ? <EyeOff size={20} color={ui.onFieldSoft} /> : <Eye size={20} color={ui.onFieldSoft} />}
    </Pressable>
  );

  if (loading && !refreshing) {
    return <Screen title="Wallet" root={isTab}><SkeletonList count={4} height={120} /></Screen>;
  }

  if (failed && !transactions.length && !balance) {
    return (
      <Screen title="Wallet" root={isTab} refreshing={refreshing} onRefresh={onRefresh}>
        <EmptyState
          icon={WifiOff}
          title="We couldn't load your wallet"
          body="Your money is safe. Check your connection and try again."
          action="Try again"
          onAction={() => { setLoading(true); fetchWalletData(); }}
        />
      </Screen>
    );
  }

  return (
    <Screen title="Wallet" root={isTab} refreshing={refreshing} onRefresh={onRefresh}>
      {failed ? (
        <Notice tone="warning" icon={WifiOff} title="This may be out of date" action="Refresh" onAction={onRefresh} style={{ marginBottom: space.md }}>
          We couldn't reach your wallet just now.
        </Notice>
      ) : null}

      <Card tone="field" style={{ borderRadius: radius.xl, padding: space.xl }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
          <Text variant="smallStrong" color="onFieldSoft">Available balance</Text>
          {eye}
        </View>
        <Text variant="hero" color="onField" numberOfLines={1} adjustsFontSizeToFit style={{ marginTop: space.xs }}>
          {showBalance ? money(balance) : HIDDEN}
        </Text>
        {held > 0 ? (
          <Text variant="small" color="onFieldSoft" style={{ marginTop: 2 }}>
            {showBalance ? `${money(held)} more is held for orders on the way` : 'Some money is held for orders on the way'}
          </Text>
        ) : null}
        <View style={{ flexDirection: 'row', gap: space.md, marginTop: space.xl }}>
          <Button title="Add money" icon={Plus} variant="accent" grow onPress={() => navigation.navigate('AddFunds')} />
          {isBuyer ? null : <Button title="Withdraw" icon={ArrowUpRight} variant="onField" grow onPress={onWithdraw} />}
        </View>
      </Card>

      <Card style={{ marginTop: space.md, flexDirection: 'row', gap: space.lg }}>
        <Stat label="In this month" value={showBalance ? money(month.income) : HIDDEN} tone="success" />
        <View style={{ width: 1, backgroundColor: ui.line }} />
        <Stat label="Out this month" value={showBalance ? money(month.expenses) : HIDDEN} />
      </Card>

      {isBuyer ? null : (
        <RowGroup style={{ marginTop: space.md }}>
          <Row
            icon={Landmark}
            title="Link a bank account"
            subtitle="Where your withdrawals are paid"
            onPress={() => navigation.navigate('LinkBankAccount')}
          />
          <Row
            icon={KeyRound}
            title={hasPin ? 'Change wallet PIN' : 'Set a wallet PIN'}
            subtitle="Protects your withdrawals"
            onPress={() => navigation.navigate('SetPin')}
          />
        </RowGroup>
      )}

      <Section title="Transactions">
        <Segmented options={FILTERS} value={filter} onChange={(id) => { setFilter(id); setLimit(PAGE); }} style={{ marginBottom: space.md }} />
        {shown.length === 0 ? (
          <EmptyState
            icon={ReceiptText}
            title={transactions.length ? 'Nothing here yet' : 'No transactions yet'}
            body={transactions.length ? 'Choose another filter to see the rest.' : `Top-ups${isBuyer ? ' and orders' : ', orders and withdrawals'} will show here.`}
          />
        ) : (
          <RowGroup>
            {shown.slice(0, limit).map((tx, i) => {
              const credit = txType(tx) === 'CREDIT';
              const status = txStatus(tx);
              const note = status.tone === 'success' ? '' : ` · ${status.label}`;
              return (
                <Row
                  key={pick(tx, 'id') || i}
                  icon={credit ? ArrowDownLeft : ArrowUpRight}
                  tone={credit && moved(tx) ? 'success' : 'neutral'}
                  title={pick(tx, 'description') || (credit ? 'Money in' : 'Money out')}
                  subtitle={`${dateTime(pick(tx, 'timestamp'))}${note}`}
                  value={showBalance ? signed(tx) : '••••'}
                  valueColor={!moved(tx) ? 'inkSoft' : credit ? 'success' : 'ink'}
                  chevron={false}
                  onPress={() => setOpenTx(tx)}
                />
              );
            })}
          </RowGroup>
        )}
        {shown.length > limit ? (
          <Button title="Show more" variant="soft" onPress={() => setLimit(limit + PAGE)} style={{ marginTop: space.md }} />
        ) : null}
      </Section>

      <Sheet visible={!!openTx} onClose={() => setOpenTx(null)} title={openTx ? signed(openTx) : ''} subtitle={openTx ? pick(openTx, 'description') : undefined}>
        {openTx ? (
          <Card style={{ marginTop: space.sm }}>
            <Pill label={txStatus(openTx).label} tone={txStatus(openTx).tone} style={{ marginBottom: space.sm }} />
            <KeyValue label="Type" value={txType(openTx) === 'CREDIT' ? 'Money in' : 'Money out'} />
            <KeyValue label="Date" value={dateTime(pick(openTx, 'timestamp'))} />
            {pick(openTx, 'reference') ? <KeyValue label="Reference" value={pick(openTx, 'reference')} /> : null}
          </Card>
        ) : null}
      </Sheet>

      <ProfessionalModal
        visible={askForPin}
        onClose={() => setAskForPin(false)}
        type="info"
        title="Set a wallet PIN first"
        message="You need a 4-digit PIN to approve withdrawals. It takes a few seconds."
        buttons={[
          { text: 'Not now', style: 'cancel' },
          { text: 'Set a PIN', onPress: () => navigation.navigate('SetPin') },
        ]}
      />
    </Screen>
  );
}
