import React from 'react';
import { View } from 'react-native';
import { DrawerActions, useNavigation } from '@react-navigation/native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Bell, Menu } from 'lucide-react-native';
import { useTheme } from '../context/ThemeContext';
import { useUnreadCount } from '../hooks/useUnreadCount';
import { IconButton, Screen, Text, barColumn, column, space } from './ui';

const greeting = () => {
  const hour = new Date().getHours();
  return hour < 12 ? 'Good morning' : hour < 17 ? 'Good afternoon' : 'Good evening';
};

/**
 * Home screen frame shared by the buyer, seller and driver: green bar with the
 * menu and notifications, a green panel for the main figure, then the content.
 */
export default function ConsoleScreen({ name, subtitle, panel, refreshing, onRefresh, children }) {
  const navigation = useNavigation();
  const insets = useSafeAreaInsets();
  const { ui } = useTheme();
  const unread = useUnreadCount();

  const header = (
    <View style={{ backgroundColor: ui.field, paddingTop: insets.top + space.sm, paddingHorizontal: space.gutter, paddingBottom: space.sm }}>
      <View style={[barColumn, { flexDirection: 'row', alignItems: 'center', gap: space.md }]}>
        <IconButton icon={Menu} label="Open menu" variant="onField" size={46} onPress={() => navigation.dispatch(DrawerActions.openDrawer())} />
        <View style={{ flex: 1 }}>
          <Text variant="label" color="onFieldSoft" numberOfLines={1}>{subtitle || greeting()}</Text>
          <Text variant="heading" color="onField" accessibilityRole="header" numberOfLines={1}>{name}</Text>
        </View>
        <IconButton
          icon={Bell}
          label={unread ? `Notifications, ${unread} unread` : 'Notifications'}
          variant="onField"
          size={46}
          badge={unread}
          onPress={() => navigation.navigate('Notifications')}
        />
      </View>
    </View>
  );

  return (
    <Screen
      header={header}
      statusBar="light"
      refreshing={refreshing}
      onRefresh={onRefresh}
      contentStyle={{ maxWidth: '100%', paddingHorizontal: 0, paddingTop: 0 }}
    >
      {panel ? (
        <View style={{ backgroundColor: ui.field, paddingHorizontal: space.gutter, paddingTop: space.lg, paddingBottom: space.xl }}>
          <View style={barColumn}>{panel}</View>
        </View>
      ) : null}
      <View style={[column, { paddingHorizontal: space.gutter }]}>{children}</View>
    </Screen>
  );
}
