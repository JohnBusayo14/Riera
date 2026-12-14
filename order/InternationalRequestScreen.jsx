import React, { useState, useEffect } from 'react';
import Toast from 'react-native-toast-message';
import { useNavigation, useIsFocused } from '@react-navigation/native';
import { TransportMode } from '../types';
import apiClient from '../services/apiClient';
import { useAuth } from '../auth/AuthContext';
import { orderApi } from '../api/orderApi';
import RouteStep from './components/RouteStep';
import ReceiverStep from './components/ReceiverStep';
import CargoStep from './components/CargoStep';
import QuoteStep from './components/QuoteStep';

export default function InternationalRequestScreen({
  onBack,
  cartData = null
}) {
  const navigation = useNavigation();
  const isFocused = useIsFocused();
  const { currentUser, setOrders, setWalletBalance } = useAuth();

  const [step, setStep] = useState(1);
  const [loading, setLoading] = useState(false);
  const [walletBalanceLocal, setWalletBalanceLocal] = useState(0);

  // 1. INITIAL STATE
  const [form, setForm] = useState({
    pickup: currentUser?.location || '',
    destination: '',
    produce: cartData ? 'Commercial' : 'Vegetables',
    weight: '',
    volume: '',
    boxSize: '20ft',
    hsCode: '',
    incoterm: 'FOB',
    transportMode: TransportMode.SEA,
    cargoImageBase64: null,
    receiverName: '',
    receiverEmail: '',
    receiverPhone: '',
    receiverAddress: '',
  });

  // Reset step logic when screen comes into focus

  // Fetch Wallet Balance and Sync Global Context
  useEffect(() => {
    const fetchBalance = async () => {
      try {
        const response = await apiClient.get('/wallet/balance');
        const balance = response.data?.balance ?? response.data;
        setWalletBalanceLocal(Number(balance));
        if (setWalletBalance) setWalletBalance(Number(balance));
      } catch (err) {
        console.error("Balance fetch error", err);
      }
    };
    if (isFocused) fetchBalance();
  }, [isFocused]);

  const nextStep = () => setStep((s) => Math.min(4, s + 1));

  const prevStep = () => {
    if (step > 1) setStep(step - 1);
    else if (onBack) onBack();
    else navigation.goBack();
  };

/**
   * HANDLE POST
   * All calculations are done in the backend.
   * This sends the validated quote back to the server for debiting and order creation.
   */
  const handlePost = async (serverQuote) => {
    // 1. Validate that we have a valid quote from the backend before proceeding
    if (loading || !serverQuote || !serverQuote.totalAmount || serverQuote.totalAmount <= 0) {
      Toast.show({ type: 'error', text1: 'One moment', text2: 'We are still working out the price.' });
      return;
    }

    setLoading(true);

    try {
      // Structure matches the CreateInternationalOrderRequest DTO in your C# backend
      const payload = {
        pickupLocation: form.pickup,
        destinationCountry: form.destination, // Matches the backend property name
        produceType: form.produce,
        weight: String(form.weight || "0"),
        receiverName: form.receiverName,
        receiverPhone: form.receiverPhone,

        // CRITICAL: Send the totalAmount calculated by the backend.
        // The backend uses this to verify the wallet debit amount.
        estimatedCost: serverQuote.totalAmount,

        // Metadata for the order model
        items: cartData?.items || [],
        cargoImageBase64: form.cargoImageBase64 || null,
        isInternational: true
      };

      // Determine endpoint: Use marketplace checkout if cartData exists, otherwise standalone export
      const endpoint = cartData ? '/orders/agro/checkout' : '/orders/international';

      const response = await apiClient.post(endpoint, payload);

      // 2. DEFENSIVE CHECK: Ensure response and response.data exist to avoid "undefined" crash
      if (response && response.data) {

        // 3. Update Global Wallet Balance immediately if the backend returned the new balance
        if (setWalletBalance && response.data.newBalance !== undefined) {
          setWalletBalance(response.data.newBalance);
        }

        // 4. Background refresh of the orders list
        try {
          const updatedOrders = await orderApi.getMyOrders();
          if (setOrders) setOrders(updatedOrders);
        } catch (refreshErr) {
          console.warn("Orders list refresh failed, but order was successfully placed.");
        }

        // 5. SUCCESS NAVIGATION
        // Use .replace to remove the form from the navigation stack (prevents double-billing)
        navigation.replace('OrderSuccessScreen', {
          order: {
            id: response.data.id || response.data.orderId || 'PENDING',
            estimatedCost: serverQuote.totalAmount,
            produceType: form.produce,
            weight: form.weight,
            pickupLocation: form.pickup,
            destination: form.destination,
            type: 'International' // Correctly identifies the order type for the success theme
          }
        });
      }
    } catch (error) {
      // 6. IMPROVED ERROR HANDLING: Prevents "Submission Error: undefined"
      console.error("International Submission Error:", error.response?.data || error.message);

      let errorMessage = "An unexpected error occurred. Check your connection and try again.";

      if (error.response) {
        // Handle specific backend validation/balance errors
        errorMessage = error.response.data?.message || error.response.data?.title || errorMessage;
      } else if (error.message) {
        errorMessage = error.message;
      }

      Toast.show({ type: 'error', text1: "We couldn't book this shipment", text2: errorMessage });
    } finally {
      setLoading(false);
    }
  };

  const stepProps = { form, setForm, onNext: nextStep, onBack: prevStep, isInternational: true, current: step, total: 4 };

  if (step === 1) return <RouteStep {...stepProps} />;
  if (step === 2) return <ReceiverStep {...stepProps} />;
  if (step === 3) return <CargoStep {...stepProps} cartData={cartData} />;
  return (
    <QuoteStep
      {...stepProps}
      onConfirm={handlePost}
      onEdit={prevStep}
      walletBalance={walletBalanceLocal}
      onTopUp={(amount) => navigation.navigate('AddFunds', { amount })}
      cartData={cartData}
    />
  );
}
