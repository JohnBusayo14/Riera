import React, { useState } from 'react';
import { Phone } from 'lucide-react-native';
import AuthFrame from '../auth/AuthFrame';
import { Button, Field, space } from '../components/ui';
import { PHONE_EXAMPLE, isNigerianPhone } from '../utils/phone';

/** Phone check. Nothing opens this yet, and the codes are simulated until the API can send them. */
export default function OTPScreen({ onVerify, onBack, navigation }) {
  const [phoneNumber, setPhoneNumber] = useState('');
  const [otp, setOtp] = useState('');
  const [step, setStep] = useState(1); // 1: phone number, 2: code
  const [loading, setLoading] = useState(false);
  const numberReady = isNigerianPhone(`0${phoneNumber.replace(/^0/, '')}`);
  const leave = onBack || (() => navigation?.goBack());

  const handleRequestOTP = () => {
    if (!numberReady) return;
    setLoading(true);
    setTimeout(() => {
      setStep(2);
      setLoading(false);
    }, 1500);
  };

  const handleVerifyOTP = () => {
    if (otp.length < 4) return;
    setLoading(true);
    setTimeout(() => {
      setLoading(false);
      onVerify?.();
    }, 1500);
  };

  return step === 1 ? (
    <AuthFrame title="Check your phone number" subtitle="We'll send a 4-digit code to this number." onBack={leave}>
      <Field label="Phone number" icon={Phone} prefix="+234" placeholder={PHONE_EXAMPLE.slice(1)} keyboardType="phone-pad" maxLength={13} value={phoneNumber} onChangeText={setPhoneNumber} />
      <Button title="Send code" loading={loading} disabled={!numberReady} onPress={handleRequestOTP} />
    </AuthFrame>
  ) : (
    <AuthFrame title="Enter the code" subtitle={`We sent it to the number ending in ${phoneNumber.slice(-4)}.`} onBack={() => setStep(1)}>
      <Field label="4-digit code" keyboardType="number-pad" autoComplete="sms-otp" maxLength={4} value={otp} onChangeText={setOtp} inputStyle={{ fontSize: 24, letterSpacing: 10 }} />
      <Button title="Check code" loading={loading} disabled={otp.length < 4} onPress={handleVerifyOTP} />
      <Button title="Use another number or resend" variant="ghost" onPress={() => setStep(1)} style={{ marginTop: space.sm }} />
    </AuthFrame>
  );
}
