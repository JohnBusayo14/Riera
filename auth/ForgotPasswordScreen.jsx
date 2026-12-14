import React, { useState } from 'react';
import { Pressable, View } from 'react-native';
import Toast from 'react-native-toast-message';
import { useNavigation } from '@react-navigation/native';
import { CheckCircle2, KeyRound, Lock, Mail } from 'lucide-react-native';
import { authApi } from '../api/authApi';
import { Button, EmptyState, Field, Text, space } from '../components/ui';
import AuthFrame from './AuthFrame';

export default function ForgotPasswordScreen() {
  const navigation = useNavigation();

  const [email, setEmail] = useState('');
  const [token, setToken] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [step, setStep] = useState('request');
  const [errors, setErrors] = useState({});

  const handleBack = () => {
    if (step === 'reset') setStep('request');
    else navigation.navigate('SignIn');
  };

  const handleRequestCode = async () => {
    if (!email || !email.includes('@')) {
      setErrors({ email: 'Enter a full email address, like name@example.com.' });
      return;
    }
    setLoading(true);
    try {
      await authApi.forgotPassword(email.trim().toLowerCase());
      setStep('reset');
      setErrors({});
      Toast.show({ type: 'success', text1: 'Code sent', text2: `Check the inbox of ${email.trim()}.` });
    } catch (error) {
      setErrors({ email: error.response?.data?.message || "We couldn't send the code. Check your connection and try again." });
    } finally {
      setLoading(false);
    }
  };

  const handleResetPassword = async () => {
    if (token.length < 6) {
      setErrors({ token: 'Enter all 6 digits of the code.' });
      return;
    }
    if (newPassword.length < 8) {
      setErrors({ password: 'Use at least 8 characters.' });
      return;
    }
    setLoading(true);
    try {
      await authApi.resetPassword({
        email: email.trim().toLowerCase(),
        token: token.trim(),
        newPassword
      });
      setStep('success');
    } catch (error) {
      setErrors({ token: error.response?.data?.message || 'This code is wrong or out of date. Ask for a new one.' });
    } finally {
      setLoading(false);
    }
  };

  if (step === 'success') {
    return (
      <AuthFrame title="Password updated" onBack={() => navigation.navigate('SignIn')}>
        <EmptyState
          icon={CheckCircle2}
          title="You're all set"
          body="Your password has been changed. Sign in with the new one."
          action="Go to sign in"
          onAction={() => navigation.navigate('SignIn')}
        />
      </AuthFrame>
    );
  }

  if (step === 'reset') {
    return (
      <AuthFrame title="Enter your code" subtitle={`We sent a 6-digit code to ${email}.`} onBack={handleBack}>
        <Field
          label="6-digit code"
          icon={KeyRound}
          placeholder="123456"
          value={token}
          error={errors.token}
          onChangeText={(v) => { setToken(v); setErrors({}); }}
          keyboardType="number-pad"
          maxLength={6}
          autoComplete="one-time-code"
          textContentType="oneTimeCode"
        />
        <Field
          label="New password"
          icon={Lock}
          hint="At least 8 characters"
          placeholder="Create a password"
          value={newPassword}
          error={errors.password}
          onChangeText={(v) => { setNewPassword(v); setErrors({}); }}
          password
          textContentType="newPassword"
        />
        <Button title="Update password" onPress={handleResetPassword} loading={loading} style={{ marginTop: space.sm }} />
        <View style={{ flexDirection: 'row', justifyContent: 'center', alignItems: 'center', marginTop: space.md }}>
          <Text color="inkSoft">No code yet? </Text>
          <Pressable onPress={() => setStep('request')} accessibilityRole="button" style={{ minHeight: 44, justifyContent: 'center' }}>
            <Text variant="bodyStrong" color="link">Send it again</Text>
          </Pressable>
        </View>
      </AuthFrame>
    );
  }

  return (
    <AuthFrame title="Reset your password" subtitle="Enter your email and we'll send you a 6-digit code." onBack={handleBack}>
      <Field
        label="Email address"
        icon={Mail}
        placeholder="you@example.com"
        value={email}
        error={errors.email}
        onChangeText={(v) => { setEmail(v); setErrors({}); }}
        keyboardType="email-address"
        autoCapitalize="none"
        autoComplete="email"
      />
      <Button title="Send code" onPress={handleRequestCode} loading={loading} style={{ marginTop: space.sm }} />
    </AuthFrame>
  );
}
