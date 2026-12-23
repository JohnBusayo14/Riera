import React, { useState } from 'react';
import { View } from 'react-native';
import Constants from 'expo-constants';
import { useNavigation } from '@react-navigation/native';
import { Bell, ChevronRight, FileText, Headphones, LogOut, Moon, Sun, UserCog } from 'lucide-react-native';
import { useAuth } from '../auth/AuthContext';
import { useTheme } from '../context/ThemeContext';
import { pick } from '../utils/format';
import ProfessionalModal from '../components/ProfessionalModal';
import ShopPhotoRow from '../seller/components/ShopPhotoRow';
import { Avatar, BRAND, Button, Card, Row, RowGroup, Screen, Section, Text, space } from '../components/ui';

export default function SettingsScreen({ route }) {
  const navigation = useNavigation();
  const { ui, isDark } = useTheme();
  const { logout, currentUser } = useAuth();
  const [confirming, setConfirming] = useState(false);
  const [leaving, setLeaving] = useState(false);

  // Shown both as the Account tab and as a page in the drawer.
  const isTab = route?.name === 'SettingsTab';
  const isDriver = (pick(currentUser, 'role') || '').toUpperCase() === 'DRIVER';
  const isSeller = (pick(currentUser, 'role') || '').toUpperCase() === 'SELLER';
  const name = pick(currentUser, 'name') || 'Your account';

  const signOut = async () => {
    setLeaving(true);
    await logout(); // Also marks a driver as offline.
  };

  return (
    <Screen title={isTab ? 'Account' : 'Settings'} root={isTab}>
      <Card
        tone="field"
        onPress={() => navigation.navigate('AccountSettings')}
        accessibilityLabel={`${name}. Your details and password`}
        style={{ flexDirection: 'row', alignItems: 'center', gap: space.md }}
      >
        <Avatar name={name} size={56} tone="maize" />
        <View style={{ flex: 1 }}>
          <Text variant="heading" color="onField" numberOfLines={1}>{name}</Text>
          <Text variant="small" color="onFieldSoft" numberOfLines={1}>{pick(currentUser, 'email') || pick(currentUser, 'phone') || 'See your details'}</Text>
        </View>
        <ChevronRight size={20} color={ui.onFieldSoft} />
      </Card>

      {isSeller ? (
        <Section title="Your shop">
          <RowGroup>
            <ShopPhotoRow name={pick(currentUser, 'businessName') || name} />
          </RowGroup>
        </Section>
      ) : null}

      <Section title="Your app">
        <RowGroup>
          <Row icon={UserCog} title="Details and password" onPress={() => navigation.navigate('AccountSettings')} />
          <Row icon={Bell} title="Notifications" onPress={() => navigation.navigate('NotificationSettings')} />
          <Row icon={isDark ? Moon : Sun} title="Appearance" subtitle={isDark ? 'Dark' : 'Light'} onPress={() => navigation.navigate('ExperienceSettings')} />
        </RowGroup>
      </Section>

      <Section title="Help and information">
        <RowGroup>
          <Row icon={Headphones} title="Get help" subtitle="Chat, call or read common questions" onPress={() => navigation.navigate('SupportSettings')} />
          <Row icon={FileText} title="Legal and about" onPress={() => navigation.navigate('LegalSettings')} />
        </RowGroup>
      </Section>

      <Button title="Sign out" icon={LogOut} variant="danger" onPress={() => setConfirming(true)} style={{ marginTop: space.xxl }} />
      <Text variant="small" color="inkSoft" align="center" style={{ marginTop: space.lg }}>
        {`${BRAND.name} ${Constants.expoConfig?.version || ''}`.trim()}
      </Text>

      <ProfessionalModal
        visible={confirming}
        onClose={() => setConfirming(false)}
        type="warning"
        title="Sign out?"
        message={isDriver ? 'You will go offline and stop getting offers.' : 'You will need your password to sign in again.'}
        buttons={[
          { text: 'Stay', style: 'cancel', disabled: leaving },
          { text: 'Sign out', style: 'destructive', loading: leaving, autoClose: false, onPress: signOut },
        ]}
      />
    </Screen>
  );
}
