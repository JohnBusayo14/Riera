import React, { useState } from 'react';
import Toast from 'react-native-toast-message';
import { useNavigation } from '@react-navigation/native';
import { useAuth } from '../auth/AuthContext';
import { orderApi } from '../api/orderApi';
import apiClient from '../services/apiClient';
import RouteStep from './components/RouteStep';
import ReceiverStep from './components/ReceiverStep';
import CargoStep from './components/CargoStep';
import QuoteStep from './components/QuoteStep';

/**
 * LocalRequestScreen
 * Multi-step wizard for local logistics.
 * Progress bar and back arrow removed per request.
 */
export default function LocalRequestScreen({ route, onBack }) {
  const navigation = useNavigation();

  const { currentUser, walletBalance, setWalletBalance, setOrders } = useAuth();

  // Extract cartData if user came from Agro Shop (Marketplace)
  const cartData = route?.params?.cartData || null;

  // 1. STATE DEFINITIONS
  const [step, setStep] = useState(1);
  const [loading, setLoading] = useState(false);

  const [form, setForm] = useState({
    produce: cartData ? 'Commercial' : 'Vegetables',
    boxSize: 'M',
    details: cartData ? ['Marketplace Order'] : ['Breakable Item'],
    qty: cartData ? String(cartData.items.length) : '',
    weight: '',
    pickup: currentUser?.location || '',
    dropoff: '',
    receiverName: '',
    receiverPhone: '',
    cargoImage: null,
    cargoImageBase64: null,
  });

  // 2. RESET LOGIC

  // 3. FETCH QUOTE (Backend Authority)

  // 4. NAVIGATION LOGIC
  const nextStep = () => setStep((s) => Math.min(4, s + 1));

  const prevStep = () => {
    if (step > 1) setStep(step - 1);
    else if (onBack) onBack();
    else navigation.goBack();
  };

  // 5. FINAL ORDER SUBMISSION
  const handlePost = async (rec) => {
    if (loading || !rec?.totalAmount) {
      Toast.show({ type: 'error', text1: 'One moment', text2: 'We are still working out the price.' });
      return;
    }

    setLoading(true);

    try {
      const orderPayload = {
        pickupLocation: form.pickup,
        dropoffLocation: form.dropoff,
        produceType: form.produce,
        weight: String(form.weight || "0"),
        receiverName: form.receiverName,
        receiverPhone: form.receiverPhone,
        estimatedCost: rec.totalAmount,
        items: cartData?.items || [],
        cargoImageBase64: form.cargoImageBase64 || null,
      };

      const endpoint = cartData ? '/orders/agro/checkout' : '/orders/local';
      const response = await apiClient.post(endpoint, orderPayload);

      if (response && response.data) {
        if (setWalletBalance && response.data.newBalance !== undefined) {
          setWalletBalance(response.data.newBalance);
        }

        try {
            const updatedOrders = await orderApi.getMyOrders();
            if (setOrders) setOrders(updatedOrders);
        } catch (e) {
          console.warn("Silent refresh failed");
        }

        const successData = {
          order: {
            id: response.data.id || response.data.orderId || 'PENDING',
            estimatedCost: rec.totalAmount,
            produceType: form.produce,
            weight: form.weight,
            pickupLocation: form.pickup,
            destination: form.dropoff,
            type: 'Local'
          }
        };

        if (navigation && typeof navigation.replace === 'function') {
          navigation.replace('OrderSuccessScreen', successData);
        } else {
          navigation.navigate('OrderSuccessScreen', successData);
        }
      }
    } catch (error) {
      const serverMsg = error.response?.data?.message || 'Check your connection and try again.';
      Toast.show({ type: 'error', text1: "We couldn't book this delivery", text2: serverMsg });
    } finally {
      setLoading(false);
    }
  };

  // Only the current step is mounted, so the quote is requested once, when it is needed.
  const stepProps = { form, setForm, onNext: nextStep, onBack: prevStep, isInternational: false, current: step, total: 4 };

  if (step === 1) return <RouteStep {...stepProps} />;
  if (step === 2) return <ReceiverStep {...stepProps} />;
  if (step === 3) return <CargoStep {...stepProps} cartData={cartData} />;
  return (
    <QuoteStep
      {...stepProps}
      onConfirm={handlePost}
      onEdit={prevStep}
      walletBalance={walletBalance}
      onTopUp={(amount) => navigation.navigate('AddFunds', { amount })}
      cartData={cartData}
    />
  );
}
