import React, { useState } from 'react';
import { Share } from 'react-native';
import { CommonActions, useNavigation, useRoute } from '@react-navigation/native';
import { Info, Share2 } from 'lucide-react-native';
import { walletApi } from '../api/walletApi';
import ProfessionalModal from '../components/ProfessionalModal';
import { money } from '../utils/format';
import { Button, Card, KeyValue, Notice, Screen, TearLine, Text, space } from '../components/ui';

const BANK_DETAILS = {
  bank: 'Standard Bank / Riera Virtual Account',
  accountNumber: '10192837465',
  accountName: 'RieRa Logistics',
};

export default function BankTransferScreen() {
  const navigation = useNavigation();
  const route = useRoute();
  const amount = Number(route.params?.amount) || 0;
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState(null);

  const onShare = () => Share.share({
    message: `${BANK_DETAILS.bank}\nAccount name: ${BANK_DETAILS.accountName}\nAccount number: ${BANK_DETAILS.accountNumber}\nAmount: ${money(amount)}`,
  }).catch(() => {});

  const goToWallet = () => navigation.dispatch(CommonActions.reset({
    index: 0,
    routes: [{ name: 'DrawerRoot', state: { routes: [{ name: 'MainTabs', state: { routes: [{ name: 'Wallet' }] } }] } }],
  }));

  const handleConfirmTransfer = async () => {
    setLoading(true);
    try {
      await walletApi.notifyManualTransfer({ Amount: amount, Method: 'BANK_TRANSFER' });
      setResult({
        type: 'success',
        title: 'We are checking your transfer',
        message: 'Your wallet is updated once the deposit is confirmed, usually within 5 to 10 minutes.',
        buttons: [{ text: 'Back to wallet', onPress: goToWallet }],
      });
    } catch (err) {
      console.error('Transfer notification error:', err);
      setResult({
        type: 'error',
        title: "We couldn't record your transfer",
        message: 'Check your connection and try again. If you already paid, keep your proof of payment.',
        buttons: [{ text: 'Close', style: 'cancel' }],
      });
    } finally {
      setLoading(false);
    }
  };

  return (
    <Screen
      title="Bank transfer"
      footer={<Button title="I have made the transfer" loading={loading} disabled={!(amount > 0)} onPress={handleConfirmTransfer} />}
    >
      <Card>
        <Text variant="smallStrong" color="inkSoft">Transfer exactly</Text>
        <Text variant="hero" numberOfLines={1} adjustsFontSizeToFit style={{ marginTop: space.xs }}>{money(amount)}</Text>
        <TearLine />
        <KeyValue label="Bank" value={BANK_DETAILS.bank} />
        <KeyValue label="Account name" value={BANK_DETAILS.accountName} />
        <Text color="inkSoft" style={{ marginTop: 6 }}>Account number</Text>
        <Text variant="title" selectable>{BANK_DETAILS.accountNumber}</Text>
        <Button title="Share these details" icon={Share2} variant="soft" onPress={onShare} style={{ marginTop: space.lg }} />
      </Card>
      <Notice tone="warning" icon={Info} title="Pay the exact amount" style={{ marginTop: space.lg }}>
        A different amount takes longer to match to your wallet. Keep your proof of payment.
      </Notice>
      <ProfessionalModal visible={!!result} onClose={() => setResult(null)} {...(result || {})} />
    </Screen>
  );
}
