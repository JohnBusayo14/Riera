import 'react-native-reanimated';
import React, { useState, useEffect } from 'react';
import { LogBox, Vibration, View } from 'react-native';
import { NavigationContainer, DefaultTheme, DarkTheme, StackActions, createNavigationContainerRef } from '@react-navigation/native';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { StatusBar } from 'expo-status-bar';
import { useFonts } from 'expo-font';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import Toast from 'react-native-toast-message';
import * as Notifications from 'expo-notifications';

import { ThemeProvider, useTheme } from './context/ThemeContext';
import { AuthProvider, useAuth } from './auth/AuthContext';
import { CartProvider } from './context/CartContext';
import { usePusherNotifications } from './hooks/usePusherNotifications';
import { onPhoneTokenChange, playAlertInExpoGo, prepareAlerts, registerPhone } from './services/pushService';
import { toastConfig } from './components/AppToast';
import { BRAND, fontAssets, fontFamily } from './theme/tokens';

import AuthNavigator from './navigation/AuthStack';
import MainNavigator from './navigation/MainStack';
import LoadingScreen from './screens/LoadingScreen';
import SplashScreen from './screens/SplashScreen';

// 1. CONFIGURE EXPO NOTIFICATIONS BEHAVIOR
Notifications.setNotificationHandler({
  handleNotification: async ({ request }) => ({
    // Pushes that arrive while the app is open already show as a message inside it.
    shouldShowBanner: request.trigger?.type !== 'push',
    shouldShowList: true,
    shouldPlaySound: true,
    shouldSetBadge: true,
  }),
});

LogBox.ignoreLogs(['Sending `onAnimatedValueUpdate`']);

const navigationRef = createNavigationContainerRef();

/** Opens the right page when someone taps a notification. */
const openFromAlert = (response, user) => {
  const { content, trigger } = response.notification.request;
  const orderId = content.data?.orderId || trigger?.remoteMessage?.data?.orderId;
  const role = (user.role || user.Role || '').toUpperCase();
  if (orderId && role === 'BUYER') navigationRef.navigate('TrackingScreen', { orderId });
  else if (orderId && role === 'SELLER') navigationRef.navigate('SellerOrderDetails', { orderId });
  else navigationRef.dispatch(StackActions.popTo('DrawerRoot', { screen: 'Notifications' }));
};

const RootNavigation = () => {
  const { currentUser: User, isLoading: IsLoading } = useAuth();
  const { isDark: IsDark, ui } = useTheme();
  const [ShowSplash, setShowSplash] = useState(true);

  const [NavReady, setNavReady] = useState(false);
  const TappedAlert = Notifications.useLastNotificationResponse();
  const UserId = User?.id;

  useEffect(() => { prepareAlerts(); }, []);

  // Tells the server which phone to send this person's alerts to.
  useEffect(() => {
    if (!UserId) return undefined;
    registerPhone();
    const listener = onPhoneTokenChange();
    return () => listener.remove();
  }, [UserId]);

  // Also runs when the tap is what opened the app, once the pages are there.
  useEffect(() => {
    if (!TappedAlert || !UserId || !NavReady) return;
    Notifications.clearLastNotificationResponse();
    openFromAlert(TappedAlert, User);
  }, [TappedAlert, UserId, NavReady]);

  // ✅ Keep Pusher working for Real-time updates without Firebase
  usePusherNotifications(User?.id, (NotificationData) => {
    Vibration.vibrate([0, 100, 50, 100]);
    playAlertInExpoGo();

    const nType = NotificationData.Type?.toLowerCase() || 'whatsapp';
    const toastType = ['order', 'finance', 'success'].includes(nType) ? nType : 'whatsapp';

    Toast.show({
      type: toastType,
      text1: NotificationData.Title || BRAND.name,
      text2: NotificationData.Message,
      position: 'top',
      topOffset: 50,
      visibilityTime: 4000,
    });
  });

  if (ShowSplash) return <SplashScreen onFinish={() => setShowSplash(false)} />;
  if (IsLoading) return <LoadingScreen />;

  const CustomAppTheme = {
    ...(IsDark ? DarkTheme : DefaultTheme),
    dark: IsDark,
    colors: {
      ...(IsDark ? DarkTheme.colors : DefaultTheme.colors),
      primary: ui.link,
      background: ui.canvas,
      card: ui.surface,
      text: ui.ink,
      border: ui.line,
      notification: ui.maize,
    },
    fonts: {
      regular: { fontFamily: fontFamily[400], fontWeight: 'normal' },
      medium: { fontFamily: fontFamily[500], fontWeight: 'normal' },
      bold: { fontFamily: fontFamily[600], fontWeight: 'normal' },
      heavy: { fontFamily: fontFamily[700], fontWeight: 'normal' },
    },
  };

  return (
    <NavigationContainer ref={navigationRef} theme={CustomAppTheme} onReady={() => setNavReady(true)}>
      {User ? <MainNavigator /> : <AuthNavigator />}
    </NavigationContainer>
  );
};

const App = () => (
  <GestureHandlerRootView style={{ flex: 1 }}>
    <ThemeProvider>
      <SafeAreaProvider>
        <AuthProvider>
          <CartProvider>
            <AppContent />
          </CartProvider>
        </AuthProvider>
      </SafeAreaProvider>
    </ThemeProvider>
  </GestureHandlerRootView>
);

const AppContent = () => {
  const { isDark: IsDark, ui } = useTheme();
  // If a font fails to load the app still opens, in the system typeface.
  const [fontsLoaded, fontError] = useFonts(fontAssets);

  if (!fontsLoaded && !fontError) return <View style={{ flex: 1, backgroundColor: ui.field }} />;

  return (
    <>
      <StatusBar style={IsDark ? 'light' : 'dark'} />
      <RootNavigation />
      <Toast config={toastConfig} />
    </>
  );
};

export default App;
