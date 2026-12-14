import 'react-native-reanimated';
import React, { useState, useEffect } from 'react';
import { LogBox, Platform, PermissionsAndroid, Vibration, View } from 'react-native';
import { NavigationContainer, DefaultTheme, DarkTheme } from '@react-navigation/native';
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
import { toastConfig } from './components/AppToast';
import { BRAND, fontAssets, fontFamily } from './theme/tokens';

import AuthNavigator from './navigation/AuthStack';
import MainNavigator from './navigation/MainStack';
import LoadingScreen from './screens/LoadingScreen';
import SplashScreen from './screens/SplashScreen';

// 1. CONFIGURE EXPO NOTIFICATIONS BEHAVIOR
Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowBanner: true,
    shouldShowList: true,
    shouldPlaySound: true,
    shouldSetBadge: true,
  }),
});

LogBox.ignoreLogs(['Sending `onAnimatedValueUpdate`']);

const RootNavigation = () => {
  const { currentUser: User, isLoading: IsLoading } = useAuth();
  const { isDark: IsDark, ui } = useTheme();
  const [ShowSplash, setShowSplash] = useState(true);

  useEffect(() => {
    const setupNotifications = async () => {
      // 1. Android Channel Setup
      if (Platform.OS === 'android') {
        await Notifications.setNotificationChannelAsync('orders_channel', {
          name: 'Order Updates',
          importance: Notifications.AndroidImportance.MAX,
          vibrationPattern: [0, 250, 250, 250],
          lightColor: ui.primary,
        });
      }

      // 2. Request Permissions
      if (Platform.OS === 'android' && Platform.Version >= 33) {
        await PermissionsAndroid.request(PermissionsAndroid.PERMISSIONS.POST_NOTIFICATIONS);
      }

      const { status } = await Notifications.requestPermissionsAsync();
      if (status !== 'granted') {
        console.log('Notification permissions not granted');
      }
    };

    setupNotifications();

    const notificationClickSubscription = Notifications.addNotificationResponseReceivedListener(response => {
      console.log('User tapped notification:', response.notification.request.content.data);
    });

    return () => {
      notificationClickSubscription.remove();
    };
  }, []);

  // ✅ Keep Pusher working for Real-time updates without Firebase
  usePusherNotifications(User?.id, (NotificationData) => {
    Vibration.vibrate([0, 100, 50, 100]);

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
    <NavigationContainer theme={CustomAppTheme}>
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
