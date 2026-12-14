import React, { useState } from 'react';
import { ActivityIndicator, LayoutAnimation, Pressable, View } from 'react-native';
import Toast from 'react-native-toast-message';
import { useNavigation } from '@react-navigation/native';
import * as Location from 'expo-location';
import { LocateFixed, Lock, Mail, MapPin, Phone, ShoppingBasket, Sprout, Truck, User } from 'lucide-react-native';
import { useTheme } from '../context/ThemeContext';
import { authApi } from '../api/authApi';
import { BRAND, Button, Choice, Field, SelectField, Text, space } from '../components/ui';
import { PHONE_ERROR, PHONE_EXAMPLE, isNigerianPhone } from '../utils/phone';
import AuthFrame from './AuthFrame';

// Brand Colors

// Role configuration
const ROLES = {
  BUYER: { id: 'BUYER', label: 'Buyer', icon: ShoppingBasket, title: 'Buy produce', description: 'Order fresh from farms near you' },
  SELLER: { id: 'SELLER', label: 'Seller', icon: Sprout, title: 'Sell produce', description: 'List your harvest and manage orders' },
  DRIVER: { id: 'DRIVER', label: 'Driver', icon: Truck, title: 'Deliver orders', description: 'Pick up trips that suit your route' },
};

// --- ENHANCED FIELD COMPONENT ---

export default function SignUpScreen() {
  const navigation = useNavigation();
  const { ui } = useTheme();

  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');
  const [role, setRole] = useState(ROLES.BUYER.id);

  const [address, setAddress] = useState('');
  const [addressDetails, setAddressDetails] = useState({
    street: '',
    town: '',
    state: '',
    postalCode: '',
    latitude: null,
    longitude: null
  });

  const [loading, setLoading] = useState(false);
  const [locationLoading, setLocationLoading] = useState(false);

  const [nameErrors, setNameErrors] = useState([]);
  const [passwordErrors, setPasswordErrors] = useState([]);
  const [emailErrors, setEmailErrors] = useState([]);
  const [phoneErrors, setPhoneErrors] = useState([]);
  const [addressErrors, setAddressErrors] = useState([]);

  const requestLocation = async () => {
    setAddressErrors([]);
    setLocationLoading(true);
    try {
      let { status } = await Location.requestForegroundPermissionsAsync();
      if (status !== 'granted') {
        setAddressErrors(["Location permission denied. Please enable in settings."]);
        return;
      }
      let loc = await Location.getCurrentPositionAsync({});
      let res = await Location.reverseGeocodeAsync(loc.coords);
      if (res.length > 0) {
        const addr = res[0];
        const displayAddr = `${addr.name || addr.streetNumber || ''} ${addr.street || ''}, ${addr.city || addr.subregion || ''}`;
        setAddress(displayAddr);
        setAddressDetails({
          street: `${addr.name || addr.streetNumber || ''} ${addr.street || ''}`.trim(),
          town: addr.city || addr.subregion || '',
          state: addr.region || '',
          postalCode: addr.postalCode || '',
          latitude: loc.coords.latitude,
          longitude: loc.coords.longitude
        });
      }
    } catch (e) {
      setAddressErrors(["Unable to fetch location. Please try again."]);
    } finally {
      setLocationLoading(false);
    }
  };

  const clearErrors = () => {
    setNameErrors([]);
    setEmailErrors([]);
    setPhoneErrors([]);
    setPasswordErrors([]);
    setAddressErrors([]);
  };

  const handleSubmit = async () => {
    LayoutAnimation.configureNext(LayoutAnimation.Presets.easeInEaseOut);
    clearErrors();
    let hasFrontErrors = false;

    if (!name.trim()) {
      setNameErrors(["Full name is required"]);
      hasFrontErrors = true;
    } else if (name.trim().length < 3) {
      setNameErrors(["Name must be at least 3 characters"]);
      hasFrontErrors = true;
    }
    if (!email.trim()) {
      setEmailErrors(["Email address is required"]);
      hasFrontErrors = true;
    } else if (!/\S+@\S+\.\S+/.test(email)) {
      setEmailErrors(["Please enter a valid email address"]);
      hasFrontErrors = true;
    }
    if (!phone.trim()) {
      setPhoneErrors(["Phone number is required"]);
      hasFrontErrors = true;
    } else if (!isNigerianPhone(phone)) {
      setPhoneErrors([PHONE_ERROR]);
      hasFrontErrors = true;
    }
    if (!password) {
      setPasswordErrors(["Password is required"]);
      hasFrontErrors = true;
    } else if (password.length < 8) {
      setPasswordErrors(["Password must be at least 8 characters"]);
      hasFrontErrors = true;
    }
    if ((role === ROLES.SELLER.id || role === ROLES.DRIVER.id) && !address) {
      setAddressErrors([`Location is required for ${ROLES[role].label.toLowerCase()}s`]);
      hasFrontErrors = true;
    }
    if (hasFrontErrors) return;

    setLoading(true);
    try {
      await authApi.register({
        Name: name.trim(),
        Email: email.trim().toLowerCase(),
        Phone: phone.trim(),
        Password: password,
        Role: role,
        Location: address,
        Street: addressDetails.street,
        Town: addressDetails.town,
        State: addressDetails.state,
        PostalCode: addressDetails.postalCode,
        Latitude: addressDetails.latitude,
        Longitude: addressDetails.longitude
      });
      navigation.navigate('SignIn');
      Toast.show({ type: 'success', text1: 'Account created', text2: `Welcome to ${BRAND.name}. You can now sign in.` });
    } catch (error) {
      LayoutAnimation.configureNext(LayoutAnimation.Presets.easeInEaseOut);
      const data = error.response?.data;
      if (data?.errors) {
        setPasswordErrors(Array.isArray(data.errors) ? data.errors : [data.errors]);
      } else if (data?.message?.toLowerCase().includes("email")) {
        setEmailErrors([data.message]);
      } else {
        Toast.show({ type: 'error', text1: "We couldn't create your account", text2: data?.message || 'Check your connection and try again.' });
      }
    } finally {
      setLoading(false);
    }
  };

  const needsLocation = role === ROLES.SELLER.id || role === ROLES.DRIVER.id;

  return (
    <AuthFrame title="Create your account" subtitle={`What would you like to do on ${BRAND.name}?`} onBack={() => navigation.navigate('SignIn')}>
      <View accessibilityRole="radiogroup" style={{ gap: space.sm, marginBottom: space.xl }}>
        {Object.values(ROLES).map((r) => (
          <Choice
            key={r.id}
            icon={r.icon}
            title={r.title}
            subtitle={r.description}
            selected={role === r.id}
            onPress={() => {
              LayoutAnimation.configureNext(LayoutAnimation.Presets.easeInEaseOut);
              setRole(r.id);
              clearErrors();
            }}
          />
        ))}
      </View>

      <Field
        label="Full name"
        icon={User}
        error={nameErrors}
        placeholder="Naledi Khumalo"
        value={name}
        onChangeText={(text) => { setName(text); if (nameErrors.length > 0) setNameErrors([]); }}
        autoComplete="name"
        textContentType="name"
      />
      <Field
        label="Email address"
        icon={Mail}
        error={emailErrors}
        placeholder="you@example.com"
        value={email}
        onChangeText={(text) => { setEmail(text); if (emailErrors.length > 0) setEmailErrors([]); }}
        autoCapitalize="none"
        keyboardType="email-address"
        autoComplete="email"
        textContentType="emailAddress"
      />
      <Field
        label="Phone number"
        icon={Phone}
        error={phoneErrors}
        placeholder={PHONE_EXAMPLE}
        value={phone}
        onChangeText={(text) => {
          setPhone(text.replace(/[^0-9+]/g, ''));
          if (phoneErrors.length > 0) setPhoneErrors([]);
        }}
        keyboardType="phone-pad"
        autoComplete="tel"
        textContentType="telephoneNumber"
      />
      {needsLocation ? (
        <SelectField
          label={role === ROLES.DRIVER.id ? 'Where you start from' : 'Where you sell from'}
          hint="We use your phone's location to work out delivery distances."
          icon={MapPin}
          error={addressErrors}
          value={address}
          placeholder="Use my current location"
          onPress={requestLocation}
          disabled={locationLoading}
          right={locationLoading ? <ActivityIndicator color={ui.link} /> : <LocateFixed size={20} color={ui.link} />}
        />
      ) : null}
      <Field
        label="Password"
        icon={Lock}
        hint="At least 8 characters"
        error={passwordErrors}
        placeholder="Create a password"
        value={password}
        onChangeText={(text) => { setPassword(text); if (passwordErrors.length > 0) setPasswordErrors([]); }}
        password
        autoComplete="password-new"
        textContentType="newPassword"
      />

      <Button title="Create account" onPress={handleSubmit} loading={loading} style={{ marginTop: space.sm }} />

      <View style={{ flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', alignItems: 'center', marginTop: space.md }}>
        <Text color="inkSoft">Already have an account? </Text>
        <Pressable onPress={() => navigation.navigate('SignIn')} accessibilityRole="button" style={{ minHeight: 44, justifyContent: 'center' }}>
          <Text variant="bodyStrong" color="link">Sign in</Text>
        </Pressable>
      </View>
      <Text variant="small" color="inkSoft" align="center" style={{ marginTop: space.sm }}>
        By creating an account, you agree to our Terms of Service and Privacy Policy.
      </Text>
    </AuthFrame>
  );
}
