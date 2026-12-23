import React, { useState, useCallback, useMemo } from 'react';
import { View } from 'react-native';
import Toast from 'react-native-toast-message';
import { useFocusEffect } from '@react-navigation/native';
import { CheckCircle2, ShieldCheck, Tag, Wallet, WifiOff, X } from 'lucide-react-native';
import apiClient from '../../services/apiClient';
import AsyncStorage from '@react-native-async-storage/async-storage';
import StepScreen from '../../order/components/StepScreen';
import PriceSummary from '../../order/components/PriceSummary';
import { Button, Card, EmptyState, Field, IconButton, Notice, Row, RowGroup, SkeletonList, Text, space } from '../../components/ui';
import { money } from '../../utils/format';

/** The last step of an order. Nothing is paid here: the farmer adds the delivery price first, then the buyer pays. */
export default function MarketplaceQuoteStep({
  form, cartData, activeStep, onConfirm, navigation, onEdit, onBack
}) {

  const [IsLoading, SetIsLoading] = useState(true);
  const [IsSubmitting, SetIsSubmitting] = useState(false);
  const [ErrorMessage, SetErrorMessage] = useState(null);
  const [QuoteData, SetQuoteData] = useState(null);
  // null until loaded. The API checks again, so a failed load never blocks the order.
  const [Balance, SetBalance] = useState(null);

  const [ShowCouponField, SetShowCouponField] = useState(false);
  const [CouponInput, SetCouponInput] = useState('');
  const [AppliedCoupon, SetAppliedCoupon] = useState(null);
  const [IsApplying, SetIsApplying] = useState(false);

  const CartItems = useMemo(() => {
    const Items = cartData?.items || form?.items || [];
    return Array.isArray(Items) ? Items : [];
  }, [cartData, form?.items]);

  const FetchBackendQuote = useCallback(async () => {
    if (CartItems.length === 0) {
      SetIsLoading(false);
      SetErrorMessage("Your cart is empty.");
      return;
    }
    try {
      SetIsLoading(true);
      const UserRaw = await AsyncStorage.getItem('agro_user');
      const CurrentUser = UserRaw ? JSON.parse(UserRaw) : null;

      const Payload = {
        BuyerId: CurrentUser?.id,
        DeliveryAddress: form.destinationAddress || form.dropoff || form.deliveryAddress || '',
        PostalCode: form.postalCode || '',
        Latitude: parseFloat(form.latitude) || 0,
        Longitude: parseFloat(form.longitude) || 0,
        Items: CartItems.map(Item => ({
          ProductId: Item.productId || Item.id,
          GaugeId: Item.gaugeId || Item.GaugeId,
          Quantity: Item.qty || Item.quantity || 1
        }))
      };

      const [QuoteRes, WalletRes] = await Promise.all([
        apiClient.post('/orders/quote', Payload),
        apiClient.get('/wallet/balance').catch(() => null),
      ]);

      SetQuoteData(QuoteRes.data);
      SetBalance(WalletRes ? Number(WalletRes.data?.balance) || 0 : null);
      SetErrorMessage(null);
    } catch (Err) {
      SetErrorMessage(Err.response?.data?.message || Err.response?.data?.Message || 'Check your connection and try again.');
    } finally {
      SetIsLoading(false);
    }
  }, [form, CartItems]);

  useFocusEffect(useCallback(() => {
    if (activeStep === 3) FetchBackendQuote();
  }, [activeStep, FetchBackendQuote]));

  const HandleFinalSubmit = async () => {
    if (IsSubmitting || !QuoteData) return;
    SetIsSubmitting(true);
    try {
      const Payload = {
        Items: CartItems.map(Item => ({
          ProductId: Item.productId || Item.id,
          GaugeId: Item.gaugeId || Item.GaugeId,
          Quantity: Item.qty || Item.quantity || 1,
        })),
        DeliveryAddress: form.destinationAddress || form.dropoff || form.deliveryAddress || '',
        PostalCode: form.postalCode || '',
        ReceiverName: form.receiverName || '',
        ReceiverPhone: form.receiverPhone || '',
        CouponCode: AppliedCoupon?.code || null,
        Latitude: parseFloat(form.latitude) || 0,
        Longitude: parseFloat(form.longitude) || 0,
        QuotedTotal: Number(TotalAmount.toFixed(2)),
      };

      const Response = await apiClient.post('/orders/agro/checkout', Payload);

      if (Response.data && Response.data.orderId) {
        if (onConfirm) onConfirm(Response.data);

        navigation.navigate('OrderSuccessScreen', {
          OrderId: Response.data.orderId,
          TotalAmount: Response.data.summary?.total ?? TotalAmount,
          Summary: Response.data.summary || { total: TotalAmount, discount: DiscountAmount },
          Unpaid: true,
        });
      } else {
        throw new Error("Server did not return an Order ID.");
      }
    } catch (Err) {
      console.error("Checkout Error:", Err);
      const serverMsg = Err.response?.data?.message || Err.response?.data?.Message;
      if ((Err.response?.data?.code || Err.response?.data?.Code) === 'OUT_OF_STOCK') {
        Toast.show({ type: 'error', text1: 'Not enough left', text2: serverMsg, visibilityTime: 6000 });
        return;
      }
      if ((Err.response?.data?.code || Err.response?.data?.Code) === 'LOW_BALANCE') {
        Toast.show({ type: 'error', text1: 'Top up your wallet first', text2: serverMsg });
        await FetchBackendQuote();
        return;
      }
      if (Err.response?.status === 409) {
        // The price went up since it was shown, so show the new one.
        Toast.show({ type: 'error', text1: 'The price has changed', text2: 'Check the new price and order again.' });
        await FetchBackendQuote();
        return;
      }
      Toast.show({ type: 'error', text1: "We couldn't place your order", text2: serverMsg || 'Check your connection and try again.' });
    } finally {
      SetIsSubmitting(false);
    }
  };

  const handleApplyCoupon = async () => {
    if (!CouponInput) return;
    try {
      SetIsApplying(true);
      const res = await apiClient.get(`/orders/validate-coupon/${encodeURIComponent(CouponInput.trim())}`);
      SetAppliedCoupon(res.data);
    } catch (err) {
      Toast.show({ type: 'error', text1: "That code doesn't work", text2: 'It may be mistyped or out of date.' });
      SetAppliedCoupon(null);
    } finally {
      SetIsApplying(false);
    }
  };

  // The API sends numbers as text, so convert before doing sums or comparing.
  const ItemSubtotal = Number(QuoteData?.itemSubtotal) || 0;

  const DiscountAmount = useMemo(() => {
    if (!AppliedCoupon) return 0;
    return AppliedCoupon.isPercentage
      ? (ItemSubtotal * (Number(AppliedCoupon.discountValue) / 100))
      : Number(AppliedCoupon.discountValue) || 0;
  }, [AppliedCoupon, ItemSubtotal]);

  const TotalAmount = Math.max(0, ItemSubtotal - DiscountAmount);

  const Address = form?.destinationAddress || form?.dropoff || form?.deliveryAddress;
  // The farmer only gets orders the buyer can pay for, so the goods total must already be in the wallet
  const ShortBy = Balance == null ? 0 : Math.max(0, Math.ceil((TotalAmount - Balance) * 100) / 100);
  const TopUp = () => navigation.navigate('AddFunds', { amount: ShortBy });
  const RemoveCoupon = () => { SetAppliedCoupon(null); SetShowCouponField(false); SetCouponInput(''); };

  return (
    <StepScreen
      title="Check your order"
      current={3}
      total={3}
      label="Your order"
      onBack={onBack || onEdit}
      refreshing={IsLoading && !!QuoteData}
      onRefresh={FetchBackendQuote}
      footer={!QuoteData ? null : ShortBy > 0
        ? <Button title={`Top up ${money(ShortBy)}`} icon={Wallet} onPress={TopUp} />
        : <Button title="Place order" icon={CheckCircle2} loading={IsSubmitting} onPress={HandleFinalSubmit} />}
    >
      {IsLoading && !QuoteData ? (
        <SkeletonList count={3} height={130} />
      ) : !QuoteData ? (
        <EmptyState icon={WifiOff} title="We could not work out the price" body={ErrorMessage} action="Try again" onAction={FetchBackendQuote} />
      ) : (
        <View style={{ gap: space.md }}>
          <Card>
            <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start', gap: space.md }}>
              <View style={{ flex: 1 }}>
                <Text variant="label" color="inkSoft">Doorstep delivery to</Text>
                <Text variant="bodyStrong">{Address}</Text>
                {form.receiverName ? <Text variant="small" color="inkSoft" style={{ marginTop: 2 }}>{[form.receiverName, form.receiverPhone].filter(Boolean).join(', ')}</Text> : null}
              </View>
              <Button size="sm" variant="soft" title="Change" onPress={onEdit} />
            </View>
          </Card>

          <PriceSummary
            total={TotalAmount}
            totalLabel="Total before delivery"
            lines={[
              ...CartItems.map((Item) => {
                const Count = Item.qty || Item.quantity || 1;
                return [`${Count} x ${Item.name || Item.label}`, money(Item.price * Count)];
              }),
              ['Delivery', 'Set by the farmer'],
              DiscountAmount > 0 && [`Promo code ${AppliedCoupon.code}`, money(-DiscountAmount), 'success'],
            ]}
          />

          {AppliedCoupon ? (
            <Card style={{ flexDirection: 'row', alignItems: 'center', gap: space.md, paddingVertical: space.sm }}>
              <Tag size={19} />
              <Text variant="bodyStrong" style={{ flex: 1 }}>{`${AppliedCoupon.code} applied`}</Text>
              <IconButton icon={X} label="Remove promo code" variant="ghost" size={44} onPress={RemoveCoupon} />
            </Card>
          ) : ShowCouponField ? (
            <View style={{ flexDirection: 'row', gap: space.sm, alignItems: 'flex-end' }}>
              <Field label="Promo code" autoFocus autoCapitalize="characters" autoCorrect={false} placeholder="HARVEST10" value={CouponInput} onChangeText={SetCouponInput} style={{ flex: 1, marginBottom: 0 }} />
              <Button title="Apply" variant="soft" loading={IsApplying} disabled={!CouponInput.trim()} onPress={handleApplyCoupon} />
            </View>
          ) : (
            <RowGroup><Row icon={Tag} title="Add a promo code" onPress={() => SetShowCouponField(true)} /></RowGroup>
          )}

          {ShortBy > 0 ? (
            <Notice tone="warning" icon={Wallet} title={`Top up ${money(ShortBy)} to send this order`}>
              {`The farmer only gets orders that can be paid, so you need ${money(TotalAmount)} in your wallet. You have ${money(Balance)}. Nothing is taken until you pay.`}
            </Notice>
          ) : (
            <Notice tone="success" icon={ShieldCheck} title="Nothing is taken from your wallet yet">
              The farmer accepts your order and sets the delivery price. Then you see the full total and decide whether to pay.
            </Notice>
          )}
        </View>
      )}
    </StepScreen>
  );
}
