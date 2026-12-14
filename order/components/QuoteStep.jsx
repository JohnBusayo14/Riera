import React, { useEffect, useState, useCallback } from 'react';
import { AppState, View } from 'react-native';
import Toast from 'react-native-toast-message';
import { CheckCircle2, Plus, RefreshCw, ShieldCheck, WifiOff } from 'lucide-react-native';
import apiClient from '../../services/apiClient';
import StepScreen from './StepScreen';
import PriceSummary from './PriceSummary';
import { Button, EmptyState, IconButton, Notice, RouteStops, Card, SkeletonList, space } from '../../components/ui';
import { money } from '../../utils/format';

/**
 * QuoteStep Component
 * Final stage of the booking flow.
 * All calculations are done in the backend.
 */
export default function QuoteStep({
  form,
  onConfirm,
  onEdit,
  isInternational,
  walletBalance: initialBalance = 0,
  onTopUp,
  cartData = null,
  current = 4,
  total = 4,
}) {
  const [quoteError, setQuoteError] = useState(null);
  const [currentBalance, setCurrentBalance] = useState(Number(initialBalance));
  const [refreshing, setRefreshing] = useState(false);
  const [isProcessing, setIsProcessing] = useState(false);

  // BACKEND QUOTE STATES
  const [serverQuote, setServerQuote] = useState(null);
  const [loadingQuote, setLoadingQuote] = useState(true);

  /**
   * 1. FETCH UNIFIED QUOTE FROM BACKEND
   */
  const fetchQuote = useCallback(async () => {
    try {
      setLoadingQuote(true);

      const payload = {
        items: cartData?.items?.map(item => ({
          productId: item.productId,
          price: item.price,
          qty: item.quantity || 1,
          weight: item.weight || "0"
        })) || [],

        isInternational: isInternational,
        origin: form.hub || form.pickup,
        deliveryAddress: form.receiverAddress || form.destination || form.dropoff,
        weight: String(form.weight || "0"),
        produceType: form.produce === 'Others' ? form.otherSpecify : (form.produce || ""),
        incoterms: form.incoterm || 'DDP'
      };

      const response = await apiClient.post('/orders/quote', payload);
      setServerQuote(response.data);
      setQuoteError(null);
    } catch (err) {
      console.error("Quote Error:", err);
      setServerQuote(null);
      setQuoteError(err.response?.data?.Message || err.response?.data?.message || 'Check your connection and try again.');
    } finally {
      setLoadingQuote(false);
    }
  }, [form, cartData, isInternational]);

  /**
   * 2. REAL-TIME WALLET SYNC
   */
  const syncBalance = useCallback(async () => {
    try {
      setRefreshing(true);
      const res = await apiClient.get('/wallet/balance');
      const newBalance = res.data?.balance ?? res.data;
      if (newBalance !== undefined) {
        setCurrentBalance(Number(newBalance));
      }
    } catch (err) {
      console.log("Wallet sync failed:", err);
    } finally {
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    fetchQuote();
    syncBalance();

    const subscription = AppState.addEventListener('change', (state) => {
      if (state === 'active') {
        syncBalance();
        fetchQuote();
      }
    });
    return () => subscription.remove();
  }, [syncBalance, fetchQuote]);

  const grandTotal = serverQuote?.totalAmount || 0;
  const hasEnoughFunds = currentBalance >= grandTotal;
  const deficit = grandTotal - currentBalance;

  /**
   * 3. FINAL PAYMENT HANDLER
   */
  const handlePayment = async () => {
    if (!serverQuote) {
      Toast.show({ type: 'error', text1: 'One moment', text2: 'We are still working out the price.' });
      return;
    }

    if (!hasEnoughFunds) {
      onTopUp(grandTotal);
      return;
    }

    setIsProcessing(true);
    try {
      await onConfirm({
        ...serverQuote,
        isInternational: isInternational
      });
    } catch (error) {
      console.error("Payment Error:", error);
      Toast.show({ type: 'error', text1: "We couldn't place your order", text2: 'Please try again.' });
    } finally {
      setIsProcessing(false);
    }
  };

  const refresh = () => { syncBalance(); fetchQuote(); };

  return (
    <StepScreen
      title="Check and pay"
      current={current}
      total={total}
      label="Payment"
      onBack={onEdit}
      right={<IconButton icon={RefreshCw} label="Refresh quote" variant="secondary" size={44} onPress={refresh} />}
      refreshing={refreshing && !loadingQuote}
      onRefresh={refresh}
      footer={serverQuote ? (
        <Button
          title={hasEnoughFunds ? `Pay ${money(grandTotal)}` : `Add ${money(deficit)} to your wallet`}
          icon={hasEnoughFunds ? CheckCircle2 : Plus}
          variant={hasEnoughFunds ? 'primary' : 'accent'}
          loading={isProcessing}
          onPress={hasEnoughFunds ? handlePayment : () => onTopUp(deficit)}
        />
      ) : null}
    >
      {loadingQuote ? (
        <SkeletonList count={2} height={180} />
      ) : quoteError ? (
        <EmptyState icon={WifiOff} title="We could not price this trip" body={quoteError} action="Try again" onAction={refresh} />
      ) : (
        <View style={{ gap: space.md }}>
          <Card>
            <RouteStops from={form.hub || form.pickup} to={form.receiverAddress || form.destination || form.dropoff} />
          </Card>
          <PriceSummary
            lines={[
              serverQuote?.itemSubtotal > 0 && ['Market items', money(serverQuote.itemSubtotal)],
              [isInternational ? 'Freight' : 'Delivery', money(serverQuote?.shippingCost)],
              isInternational && ['Customs and clearing', money(serverQuote?.customsCost)],
              isInternational && ['Incoterm', form.incoterm || 'DDP'],
              ['Weight', `${serverQuote?.totalWeight || form.weight || 0} kg`],
            ]}
            total={grandTotal}
            balance={currentBalance}
          />
          <Notice tone="success" icon={ShieldCheck}>We hold your money safely until the delivery is confirmed.</Notice>
        </View>
      )}
    </StepScreen>
  );
}
