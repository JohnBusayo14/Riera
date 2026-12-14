import React, { useMemo, useState } from 'react';
import RouteStep from '../../order/components/RouteStep';
import ReceiverStep from '../../order/components/ReceiverStep';
import MarketplaceQuoteStep from '../components/MarketplaceQuoteStep';

export default function MarketplaceInternationalRequestScreen({
  route,
  onBack,
  walletBalance,
  navigation,
  onNavigateToWallet
}) {
  const { cartData } = route.params || {};

  const [step, setStep] = useState(1);

  const [form, setForm] = useState({
    hub: 'Export Terminal A',
    destination: '',
    weight: cartData?.totalWeight?.toString() || '0',
    items: cartData?.items || [],
    isInternational: true,
    receiverName: '',
    receiverPhone: '',
    receiverEmail: '',
    receiverAddress: ''
  });

  const nextStep = () => setStep((s) => Math.min(3, s + 1));

  const prevStep = () => {
    if (step > 1) setStep(step - 1);
    else if (onBack) onBack();
    else navigation.goBack();
  };

  // The quote step reads one address. Memoised, because it re-quotes when `form` changes.
  const quoteForm = useMemo(() => ({
    ...form,
    destinationAddress: [form.receiverAddress, form.destination].filter(Boolean).join(', '),
  }), [form]);

  /**
   * handleFinalSubmit
   * Updated to match C# AgroCheckoutRequest DTO requirements perfectly.
   */

  if (step === 1) return <RouteStep form={form} setForm={setForm} onNext={nextStep} onBack={prevStep} isInternational />;
  if (step === 2) return <ReceiverStep form={form} setForm={setForm} onNext={nextStep} onBack={prevStep} isInternational />;
  // The quote step places the order itself. Do not pass a second submit handler, or it is charged twice.
  return (
    <MarketplaceQuoteStep
      form={quoteForm}
      cartData={cartData}
      activeStep={step}
      navigation={navigation}
      onTopUp={(amount) => navigation.navigate('AddFunds', { amount })}
      onBack={prevStep}
      onEdit={() => setStep(1)}
    />
  );
}
