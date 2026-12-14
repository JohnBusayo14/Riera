import React, { useState } from 'react';
import { LayoutAnimation, Pressable, View } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { Mail, Lock } from 'lucide-react-native';
import { authApi } from '../api/authApi';
import { useAuth } from '../auth/AuthContext';
import { BRAND, Button, Field, Text, space } from '../components/ui';
import AuthFrame from './AuthFrame';

// Brand Colors

// --- ENHANCED FIELD COMPONENT ---

export default function SignInScreen() {
  const navigation = useNavigation();
  const { login } = useAuth();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');

  const [loading, setLoading] = useState(false);

  const [emailErrors, setEmailErrors] = useState([]);
  const [passwordErrors, setPasswordErrors] = useState([]);

  const handleSignIn = async () => {
    LayoutAnimation.configureNext(LayoutAnimation.Presets.easeInEaseOut);
    setEmailErrors([]);
    setPasswordErrors([]);

    let hasErrors = false;
    if (!email.trim()) {
      setEmailErrors(["Email address is required"]);
      hasErrors = true;
    } else if (!/\S+@\S+\.\S+/.test(email)) {
      setEmailErrors(["Please enter a valid email address"]);
      hasErrors = true;
    }
    if (!password) {
      setPasswordErrors(["Password is required"]);
      hasErrors = true;
    } else if (password.length < 6) {
      setPasswordErrors(["Password must be at least 6 characters"]);
      hasErrors = true;
    }
    if (hasErrors) return;

    setLoading(true);
    try {
      const response = await authApi.login({
        Email: email.trim().toLowerCase(),
        Password: password,
      });

      const userData = response.User || response.user;
      const token    = response.Token || response.token;
      if (!userData || !token) throw new Error("Invalid server response.");

      await login(userData, token);
    } catch (error) {
      LayoutAnimation.configureNext(LayoutAnimation.Presets.easeInEaseOut);
      const message = error.response?.data?.Message ||
                      error.response?.data?.message ||
                      "Invalid email or password.";
      if (message.toLowerCase().includes("email") || message.toLowerCase().includes("user")) {
        setEmailErrors([message]);
      } else {
        setPasswordErrors([message]);
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <AuthFrame title="Welcome back" subtitle={`Sign in to ${BRAND.name} to shop, sell or deliver.`}>
      <Field
        label="Email address"
        icon={Mail}
        error={emailErrors}
        placeholder="you@example.com"
        value={email}
        onChangeText={(text) => {
          setEmail(text);
          if (emailErrors.length > 0) setEmailErrors([]);
        }}
        autoCapitalize="none"
        keyboardType="email-address"
        autoComplete="email"
        textContentType="emailAddress"
        returnKeyType="next"
      />
      <Field
        label="Password"
        icon={Lock}
        error={passwordErrors}
        placeholder="Enter your password"
        value={password}
        onChangeText={(text) => {
          setPassword(text);
          if (passwordErrors.length > 0) setPasswordErrors([]);
        }}
        password
        autoComplete="password"
        textContentType="password"
        returnKeyType="go"
        onSubmitEditing={handleSignIn}
        style={{ marginBottom: space.sm }}
      />
      <Pressable
        onPress={() => navigation.navigate('ForgotPassword')}
        accessibilityRole="button"
        style={{ alignSelf: 'flex-end', minHeight: 44, justifyContent: 'center' }}
      >
        <Text variant="smallStrong" color="link">Forgot password?</Text>
      </Pressable>

      <Button title="Sign in" onPress={handleSignIn} loading={loading} style={{ marginTop: space.md }} />

      <View style={{ flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', alignItems: 'center', marginTop: space.lg }}>
        <Text color="inkSoft">New here? </Text>
        <Pressable onPress={() => navigation.navigate('SignUp')} accessibilityRole="button" style={{ minHeight: 44, justifyContent: 'center' }}>
          <Text variant="bodyStrong" color="link">Create an account</Text>
        </Pressable>
      </View>
      <Text variant="small" color="inkSoft" align="center" style={{ marginTop: 'auto', paddingTop: space.xl }}>
        By signing in, you agree to our Terms and Privacy Policy.
      </Text>
    </AuthFrame>
  );
}
