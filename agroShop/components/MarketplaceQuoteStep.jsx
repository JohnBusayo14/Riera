import React, { useState, useCallback, useMemo } from 'react';
import { View } from 'react-native';
import Toast from 'react-native-toast-message';
import { useFocusEffect } from '@react-navigation/native';
import { CheckCircle2, Handshake, MapPinOff, Plus, ShieldCheck, Sprout, Tag, Truck, WifiOff, X } from 'lucide-react-native';
import { walletApi } from '../../api/walletApi';
import apiClient from '../../services/apiClient';
import AsyncStorage from '@react-native-async-storage/async-storage';
import StepScreen from '../../order/components/StepScreen';
import PriceSummary from '../../order/components/PriceSummary';
import { BRAND, Button, Card, Choice, EmptyState, Field, IconButton, KeyValue, Notice, Row, RowGroup, Section, SkeletonList, Text, space } from '../../components/ui';
import { money } from '../../utils/format';
import { DELIVERY } from '../../utils/delivery';

// Brand Colors

export default function MarketplaceQuoteStep({
  form, cartData, activeStep, onConfirm, onTopUp, navigation, onEdit, onBack
}) {

  const [IsLoading, SetIsLoading] = useState(true);
  const [IsSubmitting, SetIsSubmitting] = useState(false);
  const [ErrorMessage, SetErrorMessage] = useState(null);
  const [QuoteData, SetQuoteData] = useState(null);
  const [CurrentWalletBalance, SetCurrentWalletBalance] = useState(0);
  const [DeliveryMethod, SetDeliveryMethod] = useState(DELIVERY.app);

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

      const [QuoteRes, BalanceRes] = await Promise.all([
        apiClient.post('/orders/quote', Payload),
        walletApi.getBalance()
      ]);

      SetQuoteData(QuoteRes.data);
      SetErrorMessage(null);
      SetCurrentWalletBalance(BalanceRes?.Balance ?? BalanceRes?.balance ?? BalanceRes ?? 0);
    } catch (Err) {
      SetErrorMessage(Err.response?.data?.message || Err.response?.data?.Message || 'Check your connection and try again.');
    } finally {
      SetIsLoading(false);
    }
  }, [form, CartItems]);

  // Runs on focus, so the wallet balance is right after coming back from a top-up.
  useFocusEffect(useCallback(() => {
    if (activeStep === 3) FetchBackendQuote();
  }, [activeStep, FetchBackendQuote]));

  const HandleFinalSubmit = async () => {
    if (IsSubmitting || !QuoteData || NeedsChoice || IsInsufficient) {
      if (IsInsufficient) Toast.show({ type: 'error', text1: 'Not enough in your wallet', text2: 'Top up first, then place your order.' });
      return;
    }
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
        DeliveryMethod,
        QuotedTotal: Number(TotalAmount.toFixed(2)),
      };

      const Response = await apiClient.post('/orders/agro/checkout', Payload);

      if (Response.data && Response.data.orderId) {
        if (onConfirm) onConfirm(Response.data);

        navigation.navigate('OrderSuccessScreen', {
          OrderId: Response.data.orderId,
          TotalAmount: Response.data.summary?.total || TotalAmount,
          Summary: Response.data.summary || {
             total: TotalAmount,
             shipping: LogisticFee,
             discount: DiscountAmount,
             deliveryMethod: DeliveryMethod
          }
        });
      } else {
        throw new Error("Server did not return an Order ID.");
      }
    } catch (Err) {
      console.error("Checkout Error:", Err);
      const serverMsg = Err.response?.data?.message || Err.response?.data?.Message;
      if (Err.response?.status === 409) {
        // The price went up since it was shown. Nothing was paid, so show the new one.
        Toast.show({ type: 'error', text1: 'The price has changed', text2: 'You were not charged. Check the new price and pay again.' });
        await FetchBackendQuote();
        return;
      }
      Toast.show({ type: 'error', text1: "We couldn't place your order", text2: serverMsg || 'You were not charged. Please try again.' });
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
  const DriverFee = Number(QuoteData?.shippingCost) || 0;
  const DistanceKm = Number(QuoteData?.distanceKm) || 0;
  const DeliveryDays = Number(QuoteData?.estimatedDeliveryDays) || 0;
  const ItemSubtotal = Number(QuoteData?.itemSubtotal) || 0;

  // Export orders are shipped, so the farmer cannot simply drive them over.
  const CanFarmerDeliver = !form.isInternational;
  const FarmerDelivers = CanFarmerDeliver && DeliveryMethod === DELIVERY.seller;
  const DriverAvailable = QuoteData?.appDeliveryAvailable !== false;
  const NeedsChoice = !FarmerDelivers && !DriverAvailable;
  const LogisticFee = FarmerDelivers ? 0 : DriverFee;
  const DiscountAmount = useMemo(() => {
    if (!AppliedCoupon) return 0;
    return AppliedCoupon.isPercentage
      ? (ItemSubtotal * (Number(AppliedCoupon.discountValue) / 100))
      : Number(AppliedCoupon.discountValue) || 0;
  }, [AppliedCoupon, ItemSubtotal]);

  const TotalAmount = Math.max(0, ItemSubtotal + LogisticFee - DiscountAmount);
  const IsInsufficient = CurrentWalletBalance < TotalAmount;
  const Shortfall = IsInsufficient ? TotalAmount - CurrentWalletBalance : 0;

  const Address = form?.destinationAddress || form?.dropoff || form?.deliveryAddress;
  const RemoveCoupon = () => { SetAppliedCoupon(null); SetShowCouponField(false); SetCouponInput(''); };

  return (
    <StepScreen
      title="Check and pay"
      current={3}
      total={3}
      label="Payment"
      onBack={onBack || onEdit}
      refreshing={IsLoading && !!QuoteData}
      onRefresh={FetchBackendQuote}
      footer={QuoteData ? (
        NeedsChoice
          ? <Button title="Change the address" onPress={onEdit} />
          : IsInsufficient
          ? <Button title={`Add ${money(Shortfall)} to your wallet`} icon={Plus} variant="accent" onPress={() => onTopUp(Shortfall)} />
          : <Button title={`Pay ${money(TotalAmount)}`} icon={CheckCircle2} loading={IsSubmitting} onPress={HandleFinalSubmit} />
      ) : null}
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
                <Text variant="label" color="inkSoft">Deliver to</Text>
                <Text variant="bodyStrong">{Address}</Text>
                {form.receiverName ? <Text variant="small" color="inkSoft" style={{ marginTop: 2 }}>{[form.receiverName, form.receiverPhone].filter(Boolean).join(', ')}</Text> : null}
              </View>
              <Button size="sm" variant="soft" title="Change" onPress={onEdit} />
            </View>
          </Card>

          {CanFarmerDeliver ? (
            <Section title="Who should deliver it?" style={{ marginTop: space.sm }}>
              <View accessibilityRole="radiogroup" style={{ gap: space.sm }}>
                <Choice
                  icon={Truck}
                  title={`${BRAND.name} driver`}
                  subtitle={DriverAvailable
                    ? [DistanceKm ? `${DistanceKm} km by road` : null, 'Booked and paid in the app'].filter(Boolean).join(' · ')
                    : 'Not available for this address'}
                  right={DriverAvailable ? <Text variant="bodyStrong">{money(DriverFee)}</Text> : null}
                  disabled={!DriverAvailable}
                  selected={!FarmerDelivers && DriverAvailable}
                  onPress={() => SetDeliveryMethod(DELIVERY.app)}
                />
                <Choice
                  icon={Sprout}
                  title="The farmer delivers"
                  subtitle="Agree the cost with the farmer, outside the app"
                  selected={FarmerDelivers}
                  onPress={() => SetDeliveryMethod(DELIVERY.seller)}
                />
              </View>
            </Section>
          ) : null}

          {NeedsChoice ? (
            <Notice tone="warning" icon={MapPinOff} title="We can't price a driver">
              {CanFarmerDeliver
                ? 'We could not find this address on the map. Check it, or let the farmer deliver.'
                : 'We could not find this address on the map. Check it and try again.'}
            </Notice>
          ) : null}
          {FarmerDelivers ? (
            <Notice tone="info" icon={Handshake} title="Delivery is not in this price">
              You pay for the goods here. You and the farmer agree the delivery cost and day by phone, and you pay them for it directly.
            </Notice>
          ) : null}

          <PriceSummary
            total={TotalAmount}
            balance={CurrentWalletBalance}
            lines={[
              ...CartItems.map((Item) => {
                const Count = Item.qty || Item.quantity || 1;
                return [`${Count} x ${Item.name || Item.label}`, money(Item.price * Count)];
              }),
              FarmerDelivers
                ? ['Delivery', 'Agree with the farmer']
                : DriverAvailable && [['Delivery', DistanceKm ? `${DistanceKm} km` : null].filter(Boolean).join(', '), money(LogisticFee)],
              DiscountAmount > 0 && [`Promo code ${AppliedCoupon.code}`, money(-DiscountAmount), 'success'],
            ]}
          >
            {!FarmerDelivers && DeliveryDays ? <KeyValue label="Arrives in about" value={`${DeliveryDays} ${DeliveryDays === 1 ? 'day' : 'days'}`} /> : null}
          </PriceSummary>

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

          <Notice tone="success" icon={ShieldCheck}>{FarmerDelivers ? 'We hold the money for the goods until you confirm they arrived.' : 'We hold your money safely until you confirm the delivery.'}</Notice>
        </View>
      )}
    </StepScreen>
  );
}
