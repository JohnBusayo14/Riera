import React from 'react';
import { View } from 'react-native';
import { DrawerContentScrollView, DrawerItemList } from '@react-navigation/drawer';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { LogOut } from 'lucide-react-native';
import { useAuth } from '../auth/AuthContext';
import { useTheme } from '../context/ThemeContext';
import { Avatar, Button, Text, space } from '../components/ui';

const ROLE_LABEL = { SELLER: 'Seller account', DRIVER: 'Driver account', ADMIN: 'Admin account' };

export default function CustomDrawerContent(props) {
  const { currentUser: User, logout } = useAuth();
  const { ui } = useTheme();
  const insets = useSafeAreaInsets();
  const role = (User?.Role || User?.role || '').toUpperCase();
  const name = User?.name || User?.Name;

  return (
    <View style={{ flex: 1, backgroundColor: ui.canvas }}>
      <View style={{ backgroundColor: ui.field, paddingTop: insets.top + space.xl, paddingHorizontal: space.xl, paddingBottom: space.xl }}>
        <Avatar name={name} size={56} tone="maize" />
        <Text variant="title" color="onField" numberOfLines={1} style={{ marginTop: space.md }}>{name || 'Your account'}</Text>
        <Text variant="small" color="onFieldSoft">{ROLE_LABEL[role] || 'Buyer account'}</Text>
      </View>

      <DrawerContentScrollView {...props} contentContainerStyle={{ paddingTop: space.md }} showsVerticalScrollIndicator={false}>
        <DrawerItemList {...props} />
      </DrawerContentScrollView>

      <View style={{ padding: space.lg, paddingBottom: insets.bottom + space.lg }}>
        <Button title="Sign out" icon={LogOut} variant="danger" onPress={logout} />
      </View>
    </View>
  );
}
