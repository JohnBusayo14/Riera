import React, { useCallback, useEffect, useState } from 'react';
import { AppState, Linking } from 'react-native';
import * as Notifications from 'expo-notifications';
import { useFocusEffect, useNavigation } from '@react-navigation/native';
import { registerPhone } from '../services/pushService';
import { Bell, BellOff, BellRing, Package, Wallet } from 'lucide-react-native';
import { Button, Card, EmptyState, Row, RowGroup, Screen, Section, SkeletonList, Text, space } from '../components/ui';

/**
 * The server has no per-topic switches, so this page shows the one setting that
 * really decides whether alerts arrive: the phone's own permission.
 */
export default function NotificationSettingsScreen() {
  const navigation = useNavigation();
  const [permission, setPermission] = useState(null);

  const check = useCallback(async () => {
    try {
      setPermission(await Notifications.getPermissionsAsync());
    } catch (error) {
      console.log('Notification permission check failed:', error?.message);
      setPermission({ granted: false, canAskAgain: false });
    }
  }, []);

  useFocusEffect(useCallback(() => { check(); }, [check]));
  // The person may have just come back from the phone's settings.
  useEffect(() => {
    const listener = AppState.addEventListener('change', (state) => { if (state === 'active') check(); });
    return () => listener.remove();
  }, [check]);

  const turnOn = async () => {
    if (!permission?.canAskAgain) { Linking.openSettings(); return; }
    const next = await Notifications.requestPermissionsAsync();
    setPermission(next);
    if (next.granted) registerPhone();
  };

  const on = !!permission?.granted;
  return (
    <Screen title="Notifications">
      {!permission ? <SkeletonList count={1} height={220} /> : (
        <Card>
          <EmptyState
            icon={on ? BellRing : BellOff}
            title={on ? 'Notifications are on' : 'Notifications are off'}
            body={on ? 'We only send alerts about your account and orders.' : 'You may miss order updates and payments.'}
            action={on ? undefined : permission.canAskAgain ? 'Turn on' : 'Open phone settings'}
            onAction={turnOn}
            style={{ paddingVertical: space.lg, paddingHorizontal: 0 }}
          />
          {on ? <Button title="Change in phone settings" variant="soft" onPress={() => Linking.openSettings()} /> : null}
        </Card>
      )}

      <Section title="What we tell you about">
        <RowGroup>
          <Row icon={Package} title="Orders" subtitle="New orders, deliveries and arrivals" />
          <Row icon={Wallet} title="Money" subtitle="Payments in and out of your wallet" />
        </RowGroup>
      </Section>

      <RowGroup style={{ marginTop: space.md }}>
        <Row icon={Bell} title="See your notifications" onPress={() => navigation.popTo('DrawerRoot', { screen: 'Notifications' })} />
      </RowGroup>
      <Text variant="small" color="inkSoft" style={{ marginTop: space.md }}>Everything we send is also saved in the app.</Text>
    </Screen>
  );
}
