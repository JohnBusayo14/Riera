import React, { useState, useEffect, useCallback } from 'react';
import { FlatList, LayoutAnimation, Platform, Pressable, RefreshControl, UIManager, Vibration, View } from 'react-native';
import * as ExpoNotifications from 'expo-notifications';
import { useNavigation } from '@react-navigation/native';
import { AlertCircle, Bell, CheckCheck, CheckCircle2, CreditCard, Package, Tag, Trash2, Truck, WifiOff } from 'lucide-react-native';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import Swipeable from 'react-native-gesture-handler/ReanimatedSwipeable';
import Toast from 'react-native-toast-message';
import { useTheme } from '../context/ThemeContext';
import apiClient from '../services/apiClient';
import { isRunningInExpoGo } from 'expo';
import { ALERT_SOUND } from '../services/pushService';
import { useAuth } from '../auth/AuthContext';
import { usePusherNotifications } from '../hooks/usePusherNotifications';
import { Button, Card, EmptyState, IconButton, IconTile, Screen, SkeletonList, Text, radius, space } from '../components/ui';
import { timeAgo } from '../utils/format';

/** Picks an icon from the notification's type and wording. */
const lookOf = (item) => {
  const msg = (item.message || '').toLowerCase();
  const type = (item.type || '').toLowerCase();
  if (msg.includes('delivered') || msg.includes('complete')) return { icon: CheckCircle2, tone: 'success' };
  if (msg.includes('cancel') || msg.includes('fail')) return { icon: AlertCircle, tone: 'danger' };
  if (type === 'finance' || msg.includes('wallet')) return { icon: CreditCard, tone: 'warning' };
  if (type === 'logistics' || msg.includes('shipped')) return { icon: Truck, tone: 'beet' };
  if (msg.includes('promo') || msg.includes('off')) return { icon: Tag, tone: 'info' };
  return { icon: Package, tone: 'neutral' };
};

if (Platform.OS === 'android' && UIManager.setLayoutAnimationEnabledExperimental) {
  UIManager.setLayoutAnimationEnabledExperimental(true);
}

export default function NotificationScreen() {
  const Navigation = useNavigation();
  const { currentUser: CurrentUser } = useAuth();
  const { ui } = useTheme();
  const [LoadFailed, SetLoadFailed] = useState(false);

  const [Notifications, SetNotifications] = useState([]);
  const [Loading, SetLoading] = useState(true);
  const [Refreshing, SetRefreshing] = useState(false);
  const [ExpandedId, SetExpandedId] = useState(null);

  const FetchNotifications = useCallback(async () => {
    try {
      const Response = await apiClient.get('/notifications');
      const data = Array.isArray(Response.data) ? Response.data : [];
      SetNotifications(data);
      SetLoadFailed(false);
    } catch (Err) {
      console.error("Fetch Error:", Err);
      SetLoadFailed(true);
    } finally {
      SetLoading(false);
      SetRefreshing(false);
    }
  }, []);

  useEffect(() => {
    FetchNotifications();
  }, [FetchNotifications]);

usePusherNotifications(CurrentUser?.id, async (NewNoti) => {
  LayoutAnimation.configureNext(LayoutAnimation.Presets.easeInEaseOut);

  const FormattedNoti = {
    id: NewNoti.Id || NewNoti.id,
    title: NewNoti.Title || NewNoti.title,
    message: NewNoti.Message || NewNoti.message,
    type: NewNoti.Type || NewNoti.type,
    isRead: false,
    relatedOrderId: NewNoti.OrderId || NewNoti.RelatedOrderId || NewNoti.orderId,
    createdAt: new Date().toISOString()
  };

  // Update State: Remove duplicate if exists and add new one to the top
  SetNotifications(Prev => {
      const filtered = Prev.filter(n => n.id !== FormattedNoti.id);
      return [FormattedNoti, ...filtered];
  });

  // ✅ WhatsApp double buzz
  Vibration.vibrate([0, 100, 50, 100]);

  // ✅ Use ExpoNotifications (renamed import) to play sound and show banner
  // On Android the server's push does this already.
  if (Platform.OS !== 'android') try {
    await ExpoNotifications.scheduleNotificationAsync({
      content: {
        title: FormattedNoti.title,
        body: FormattedNoti.message,
        sound: isRunningInExpoGo() ? false : ALERT_SOUND, // Expo Go: App.js plays it
        data: { orderId: FormattedNoti.relatedOrderId },
      },
      trigger: null,
    });
  } catch (error) {
    console.error("Local notification error:", error);
  }

  // Determine Toast Type
  const notificationType = FormattedNoti.type?.toLowerCase() || 'info';
  const toastType = ['order', 'finance', 'success', 'whatsapp'].includes(notificationType)
    ? notificationType
    : 'info';

  Toast.show({
    type: toastType,
    text1: FormattedNoti.title,
    text2: FormattedNoti.message,
    position: 'top',
    topOffset: Platform.OS === 'ios' ? 60 : 40,
    visibilityTime: 4000,
    autoHide: true,
  });
});

  const MarkAllAsRead = async () => {
    try {
      LayoutAnimation.configureNext(LayoutAnimation.Presets.easeInEaseOut);
      SetNotifications(Prev => Prev.map(n => ({ ...n, isRead: true })));
      await apiClient.post('/notifications/mark-all-read');
    } catch (Err) {
      console.error("Mark All Read Error:", Err);
    }
  };

  const ToggleAccordion = async (Item) => {
    LayoutAnimation.configureNext(LayoutAnimation.Presets.easeInEaseOut);
    SetExpandedId(ExpandedId === Item.id ? null : Item.id);

    if (!Item.isRead) {
      try {
        SetNotifications(Prev =>
          Prev.map(N => N.id === Item.id ? { ...N, isRead: true } : N)
        );
        await apiClient.post(`/notifications/mark-read/${Item.id}`);
      } catch (Err) {
        console.error("Mark Read Error:", Err);
      }
    }
  };

  const HandleDelete = async (Id) => {
    try {
      LayoutAnimation.configureNext(LayoutAnimation.Presets.easeInEaseOut);
      SetNotifications(Prev => Prev.filter(N => N.id !== Id));
      await apiClient.delete(`/notifications/${Id}`);
    } catch (Err) {
      console.error("Delete Error:", Err);
      FetchNotifications();
    }
  };

  const renderRightActions = (itemId) => (
    <Pressable
      onPress={() => HandleDelete(itemId)}
      accessibilityRole="button"
      accessibilityLabel="Delete notification"
      style={{ width: 92, marginLeft: space.sm, borderRadius: radius.lg, backgroundColor: ui.dangerSoft, alignItems: 'center', justifyContent: 'center', gap: 4 }}
    >
      <Trash2 size={21} color={ui.danger} />
      <Text variant="smallStrong" color="danger">Delete</Text>
    </Pressable>
  );

  const RenderItem = ({ item: Item }) => {
    const IsExpanded = ExpandedId === Item.id;
    const Role = (CurrentUser?.role || CurrentUser?.Role || '').toUpperCase();
    const IsSeller = Role === 'SELLER';
    const CanTrack = Item.relatedOrderId && Role !== 'DRIVER';
    return (
      <Swipeable renderRightActions={() => renderRightActions(Item.id)} friction={2}>
        <Card>
          <Pressable
            onPress={() => ToggleAccordion(Item)}
            accessibilityRole="button"
            accessibilityLabel={`${Item.isRead ? '' : 'Unread. '}${Item.title}. ${Item.message}`}
            accessibilityState={{ expanded: IsExpanded }}
            style={{ flexDirection: 'row', gap: space.md }}
          >
            <IconTile {...lookOf(Item)} size={42} />
            <View style={{ flex: 1 }}>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.sm }}>
                <Text variant="bodyStrong" style={{ flex: 1 }} numberOfLines={IsExpanded ? undefined : 1}>{Item.title}</Text>
                {Item.isRead ? null : <View style={{ width: 10, height: 10, borderRadius: 5, backgroundColor: ui.maize, borderWidth: 1, borderColor: ui.onMaize }} />}
              </View>
              <Text color="inkSoft" variant="small" numberOfLines={IsExpanded ? undefined : 2} style={{ marginTop: 2 }}>{Item.message}</Text>
              <Text variant="label" color="inkFaint" style={{ marginTop: space.xs }}>{timeAgo(Item.createdAt)}</Text>
            </View>
          </Pressable>
          {IsExpanded ? (
            <View style={{ flexDirection: 'row', gap: space.sm, marginTop: space.md, marginLeft: 54 }}>
              {CanTrack ? (
                <Button size="sm" title={IsSeller ? 'Open order' : 'Track order'} icon={Truck} onPress={() => Navigation.navigate(IsSeller ? 'SellerOrderDetails' : 'TrackingScreen', { orderId: Item.relatedOrderId })} />
              ) : null}
              <Button size="sm" variant="danger" title="Delete" icon={Trash2} onPress={() => HandleDelete(Item.id)} />
            </View>
          ) : null}
        </Card>
      </Swipeable>
    );
  };

  const Unread = Notifications.filter((n) => !n.isRead).length;

  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      <Screen
        title="Notifications"
        subtitle={Loading ? undefined : Unread ? `${Unread} unread` : 'All caught up'}
        right={Unread ? <IconButton icon={CheckCheck} label="Mark all as read" variant="secondary" size={44} onPress={MarkAllAsRead} /> : null}
        scroll={false}
      >
        {Loading && !Refreshing ? (
          <View style={{ padding: space.gutter }}><SkeletonList count={5} height={88} /></View>
        ) : (
          <FlatList
            data={Notifications}
            keyExtractor={(item) => String(item.id)}
            renderItem={RenderItem}
            contentContainerStyle={{ paddingHorizontal: space.gutter, paddingTop: space.sm, paddingBottom: space.xxxl, gap: space.md, flexGrow: 1 }}
            refreshControl={(
              <RefreshControl
                refreshing={Refreshing}
                onRefresh={() => { SetRefreshing(true); FetchNotifications(); }}
                tintColor={ui.link}
                colors={[ui.primary]}
              />
            )}
            ListEmptyComponent={LoadFailed ? (
              <EmptyState icon={WifiOff} title="Could not load notifications" body="Check your connection and try again." action="Try again" onAction={() => { SetLoading(true); FetchNotifications(); }} />
            ) : (
              <EmptyState icon={Bell} title="Nothing new" body="Order updates, payments and delivery news will show here." />
            )}
          />
        )}
      </Screen>
    </GestureHandlerRootView>
  );
}
