import React, { useState, useEffect } from 'react';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { createDrawerNavigator } from '@react-navigation/drawer';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { View, useWindowDimensions } from 'react-native';
import Toast from 'react-native-toast-message';
import { Bell, CircleUser, House, LayoutDashboard, Package, Settings, Store, Truck, Wallet } from 'lucide-react-native';
import { useNavigation } from '@react-navigation/native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { fontFamily } from '../theme/tokens';
import CustomDrawerContent from './CustomDrawerContent';

// Context & Services
import { useAuth } from '../auth/AuthContext';
import { useTheme } from '../context/ThemeContext';
import apiClient from '../services/apiClient';

// --- SCREEN IMPORTS ---
import DashboardScreen from '../screens/DashboardScreen';
import WalletScreen from '../wallet/WalletScreen';
import OrderHistoryScreen from '../screens/OrderHistoryScreen';
import NotificationScreen from '../screens/NotificationScreen';
import SettingsScreen from '../settings/SettingsScreen';
import AccountSettingsScreen from '../settings/AccountSettingsScreen';
import SupportSettingsScreen from '../settings/SupportSettingsScreen';
import LegalSettingsScreen from '../settings/LegalSettingsScreen';
import ShopHomeScreen from '../agroShop/screens/ShopHomeScreen';
import MarketplaceLocalRequestScreen from '../agroShop/screens/MarketplaceLocalRequestScreen';
import MarketplaceInternationalRequestScreen from '../agroShop/screens/MarketplaceInternationalRequestScreen';
import LocalRequestScreen from '../order/LocalRequestScreen';
import InternationalRequestScreen from '../order/InternationalRequestScreen';
import AddFundsScreen from '../wallet/AddFundsScreen';
import CardPaymentScreen from '../wallet/CardPaymentScreen';
import BankTransferScreen from '../wallet/BankTransferScreen';
import OrderSuccessScreen from '../order/OrderSuccessScreen';
import TrackingScreen from '../order/TrackingScreen';
import ExperienceSettingsScreen from '../settings/ExperienceSettingsScreen';
import NotificationSettingsScreen from '../settings/NotificationSettingsScreen';
import TermsScreen from '../settings/components/TermsScreen';
import PrivacyPolicyScreen from '../settings/components/PrivacyPolicyScreen';
import DataUsagePolicyScreen from '../settings/components/DataUsagePolicyScreen';
import AboutCompanyScreen from '../settings/components/AboutCompanyScreen';
import FAQScreen from '../settings/components/FAQScreen';
import FeedbackScreen from '../settings/components/FeedbackScreen';
import ReportProblemScreen from '../settings/components/ReportProblemScreen';
import PaymentWebView from '../wallet/PaymentWebView';
import SellerDashboard from '../seller/SellerDashboard';
import SellerVerificationScreen from '../seller/SellerVerificationScreen';
import AddProduct from '../seller/AddProduct';
import Inventory from '../seller/Inventory';
import ActiveOrders from '../seller/ActiveOrders';
import DisputeScreen from '../screens/DisputeScreen';
import CartScreen from '../agroShop/components/CartScreen';
import OzowPaymentScreen from '../wallet/OzowPaymentScreen';
import WithdrawFundsScreen from '../wallet/WithdrawFundsScreen';
import EditProductModal from '../seller/EditProductModal';
import SetPinScreen from '../wallet/SetPinScreen';
import LinkBankAccountScreen from '../wallet/LinkBankAccountScreen';
import DriverDashboard from '../driver/DriverDashboard';
import MarketplaceQuoteStep from '../agroShop/components/MarketplaceQuoteStep';
import AvailableDeliveriesScreen from '../driver/AvailableDeliveriesScreen';
import DriverSearchScreen from '../seller/DriverSearchScreen';
import DriverOrderDetails from '../driver/DriverOrderDetails';
import OrderDetailsScreen from '../order/OrderDetailsScreen';
import SellerOrderDetails from '../seller/SellerOrderDetails';
import DriverVerificationScreen from '../driver/DriverVerificationScreen';
import BankSelectorScreen from '../wallet/BankSelectorScreen';
import TripHistoryScreen from '../driver/TripHistoryScreen';
import ForgotPasswordScreen from '../auth/ForgotPasswordScreen';

const Tab = createBottomTabNavigator();
const Drawer = createDrawerNavigator();
const Stack = createNativeStackNavigator();

/**
 * 1. BOTTOM TABS (For Buyers/Sellers)
 */
const TAB_ICON = (TabIcon) => function TabBarIcon({ focused }) {
  const { ui } = useTheme();
  return (
    <View style={{ width: 56, height: 32, borderRadius: 16, alignItems: 'center', justifyContent: 'center', backgroundColor: focused ? ui.field : 'transparent' }}>
      <TabIcon size={21} color={focused ? ui.maize : ui.inkSoft} strokeWidth={2} />
    </View>
  );
};

const BottomTabs = () => {
  const { ui } = useTheme();
  const insets = useSafeAreaInsets();
  return (
    <Tab.Navigator
      screenOptions={{
        headerShown: false,
        tabBarStyle: {
          height: 74 + insets.bottom,
          paddingTop: 5,
          paddingBottom: insets.bottom + 5,
          backgroundColor: ui.surface,
          borderTopColor: ui.line,
          borderTopWidth: 1,
          elevation: 0,
        },
        tabBarIconStyle: { width: 56, height: 32 },
        tabBarActiveTintColor: ui.ink,
        tabBarInactiveTintColor: ui.inkSoft,
        tabBarLabelStyle: { fontFamily: fontFamily[600], fontSize: 12.5, lineHeight: 16, marginTop: 2 },
        tabBarLabelPosition: 'below-icon',
        tabBarHideOnKeyboard: true,
      }}
    >
      <Tab.Screen name="Dashboard" component={DashboardScreen} options={{ tabBarLabel: 'Home', tabBarIcon: TAB_ICON(House) }} />
      <Tab.Screen name="ShopHome" component={ShopHomeScreen} options={{ tabBarLabel: 'Market', tabBarIcon: TAB_ICON(Store) }} />
      <Tab.Screen name="Orders" component={OrderHistoryScreen} options={{ tabBarLabel: 'Orders', tabBarIcon: TAB_ICON(Package) }} />
      <Tab.Screen name="Wallet" component={WalletScreen} options={{ tabBarLabel: 'Wallet', tabBarIcon: TAB_ICON(Wallet) }} />
      <Tab.Screen name="SettingsTab" component={SettingsScreen} options={{ tabBarLabel: 'Account', tabBarIcon: TAB_ICON(CircleUser) }} />
    </Tab.Navigator>
  );
};

/**
 * 2. DRAWER NAVIGATOR (Handles Initial Route per Role)
 */
const AppDrawer = () => {
  const { currentUser: User } = useAuth();
  const { ui } = useTheme();
  const { width } = useWindowDimensions();
  // Normalized Role Check
  const userRole = (User?.Role || User?.role || '').toUpperCase();
  const IsSeller = userRole === 'SELLER';
  const IsDriver = userRole === 'DRIVER';

  return (
    <Drawer.Navigator
      drawerContent={(props) => <CustomDrawerContent {...props} />}
      // A driver or seller lands on their own console, not the buying tabs.
      initialRouteName={IsDriver ? "DriverConsole" : IsSeller ? "SellerHome" : "MainTabs"}
      screenOptions={{
        headerShown: false,
        drawerStyle: { width: Math.min(width * 0.82, 340), backgroundColor: ui.canvas },
        drawerActiveTintColor: ui.ink,
        drawerInactiveTintColor: ui.inkSoft,
        drawerActiveBackgroundColor: ui.sunken,
        drawerItemStyle: { borderRadius: 12, marginVertical: 2 },
        drawerLabelStyle: { fontFamily: fontFamily[600], fontSize: 16 },
        overlayColor: ui.scrim,
      }}
    >
      {IsDriver && (
        <Drawer.Screen
          name="DriverConsole"
          component={DriverDashboard}
          options={{ title: 'Driver dashboard', drawerIcon: ({ color }) => <Truck size={21} color={color} /> }}
        />
      )}

      {IsSeller && (
        <Drawer.Screen
          name="SellerHome"
          component={SellerDashboard}
          options={{ title: 'Seller console', drawerIcon: ({ color }) => <LayoutDashboard size={21} color={color} /> }}
        />
      )}

      {/* Buying tabs, shared by every role */}
      <Drawer.Screen
        name="MainTabs"
        component={BottomTabs}
        options={{
          title: IsDriver ? 'Switch to buying' : 'Home',
          drawerIcon: ({ color }) => <Store size={21} color={color} />,
          ...(IsSeller && { drawerItemStyle: { display: 'none' } }),
        }}
      />

      <Drawer.Screen name="Notifications" component={NotificationScreen} options={{ drawerIcon: ({ color }) => <Bell size={21} color={color} /> }} />
      <Drawer.Screen name="Settings" component={SettingsScreen} options={{ drawerIcon: ({ color }) => <Settings size={21} color={color} /> }} />
    </Drawer.Navigator>
  );
};

/**
 * 3. MAIN STACK (The Root of Logged-In Navigation)
 */
export default function MainStack() {
  const Navigation = useNavigation();
  const { currentUser: User } = useAuth();
  const [WalletBalance, setWalletBalance] = useState(0);

  const FetchWalletBalance = async () => {
    try {
      const Response = await apiClient.get('/wallet/balance');
      setWalletBalance(Response.data.balance || 0);
    } catch (Err) { console.error("Balance Sync Error:", Err); }
  };

  useEffect(() => { FetchWalletBalance(); }, []);

  const HandleAgroCheckout = async (Payload) => {
    try {
      const FinalRequest = {
        request: {
          items: Payload.items.map(Item => ({
            productId: Item.productId,
            qty: Math.floor(Number(Item.qty || Item.quantity || 1)),
            price: parseFloat(Item.price || 0),
            weight: String(Item.weight).includes('kg') ? Item.weight : `${Item.weight}kg`
          })),
          totalAmount: parseFloat(Payload.totalAmount || 0),
          logisticsCost: parseFloat(Payload.logisticsCost || 0),
          paymentMethod: "Wallet",
          isInternational: Boolean(Payload.isInternational),
          deliveryAddress: Payload.deliveryAddress,
          receiverName: Payload.receiverName,
          receiverPhone: Payload.receiverPhone
        }
      };
      const Response = await apiClient.post('/orders/agro/checkout', FinalRequest);
      if (Response.status === 200 || Response.status === 201) {
        await FetchWalletBalance();
        Navigation.navigate('OrderSuccessScreen', { OrderId: Response.data?.orderId || 'Success', TotalAmount: Payload.totalAmount });
      }
    } catch (Err) {
      Toast.show({ type: 'error', text1: "We couldn't place your order", text2: Err.response?.data?.message || 'Check your wallet balance and try again.' });
    }
  };

  return (
    <Stack.Navigator screenOptions={{ headerShown: false, animation: 'slide_from_right' }}>
      <Stack.Screen name="DrawerRoot" component={AppDrawer} />

      {/* Order & Wallet Flow */}
      <Stack.Screen name="NewRequest" component={LocalRequestScreen} />
      <Stack.Screen name="InternationalRequest" component={InternationalRequestScreen} />
      <Stack.Screen name="BuyerOrderDetails" component={OrderDetailsScreen} />
      <Stack.Screen name="TrackingScreen" component={TrackingScreen} />
      <Stack.Screen name="OrderSuccessScreen" component={OrderSuccessScreen} />
      <Stack.Screen name="CartScreen" component={CartScreen} />
      <Stack.Screen name="MarketQuote" component={MarketplaceQuoteStep} />
      <Stack.Screen name="AddFunds" component={AddFundsScreen} />
      <Stack.Screen name="CardPayment" component={CardPaymentScreen} />
      <Stack.Screen name="BankPayment" component={BankTransferScreen} />
      <Stack.Screen name="OzowPayment" component={OzowPaymentScreen} />
      <Stack.Screen name="WithdrawFunds" component={WithdrawFundsScreen} />
      <Stack.Screen name="PaymentWebView" component={PaymentWebView} options={{ presentation: 'modal' }} />

      {/* Seller Flow */}
      <Stack.Screen name="SellerVerification" component={SellerVerificationScreen} />
      <Stack.Screen name="AddProduct" component={AddProduct} />
      <Stack.Screen name="Inventory" component={Inventory} />
      <Stack.Screen name="ActiveOrders" component={ActiveOrders} />
      <Stack.Screen name="EditProduct" component={EditProductModal} />

      {/* Settings Flow */}
      <Stack.Screen name="AccountSettings" component={AccountSettingsScreen} />
      <Stack.Screen name="ExperienceSettings" component={ExperienceSettingsScreen} />
      <Stack.Screen name="NotificationSettings" component={NotificationSettingsScreen} />
      <Stack.Screen name="SupportSettings" component={SupportSettingsScreen} />
      <Stack.Screen name="LegalSettings" component={LegalSettingsScreen} />
      <Stack.Screen name="FAQs" component={FAQScreen} />
      <Stack.Screen name="Feedback" component={FeedbackScreen} />
      <Stack.Screen name="ReportProblem" component={ReportProblemScreen} />
      <Stack.Screen name="Terms" component={TermsScreen} />
      <Stack.Screen name="Privacy" component={PrivacyPolicyScreen} />
      <Stack.Screen name="DataUsage" component={DataUsagePolicyScreen} />
      <Stack.Screen name="About" component={AboutCompanyScreen} />
      <Stack.Screen name="AvailableDeliveries" component={AvailableDeliveriesScreen} />
      <Stack.Screen name="DriverSearch" component={DriverSearchScreen} />
      <Stack.Screen name="DriverOrderDetails" component={DriverOrderDetails} />
      <Stack.Screen name="SellerOrderDetails" component={SellerOrderDetails} />
      {/* Security & Misc */}
      <Stack.Screen name="SetPin" component={SetPinScreen} />
      <Stack.Screen name="LinkBankAccount" component={LinkBankAccountScreen} />
      <Stack.Screen name="DisputeScreen" component={DisputeScreen} />
      <Stack.Screen name="Driververification" component={DriverVerificationScreen} />
      <Stack.Screen name="Wallet" component={WalletScreen} />
      <Stack.Screen name="BankSelector" component={BankSelectorScreen} />
      <Stack.Screen name="TripHistory" component={TripHistoryScreen} />
      <Stack.Screen name="ForgotPassword" component={ForgotPasswordScreen} />

      {/* Marketplace Conditional Rendering */}
      <Stack.Screen name="MarketplaceLocal">
        {(props) => <MarketplaceLocalRequestScreen {...props} onSubmit={HandleAgroCheckout} walletBalance={WalletBalance} />}
      </Stack.Screen>
      <Stack.Screen name="MarketplaceInternational">
        {(props) => <MarketplaceInternationalRequestScreen {...props} onSubmit={HandleAgroCheckout} walletBalance={WalletBalance} />}
      </Stack.Screen>
    </Stack.Navigator>
  );
}
