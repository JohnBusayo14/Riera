import React from 'react';
import { View } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { Bug, HelpCircle, Lightbulb, MessageCircle, PackageX, Phone } from 'lucide-react-native';
import { useAuth } from '../auth/AuthContext';
import { pick } from '../utils/format';
import { Button, Card, Row, RowGroup, Screen, Section, Text, space } from '../components/ui';
import { SUPPORT, callSupport, openWhatsApp } from './support';

export default function SupportSettingsScreen() {
  const navigation = useNavigation();
  const { currentUser } = useAuth();
  const role = (pick(currentUser, 'role') || '').toUpperCase();

  // Problems are reported from the order itself, so take people to their list.
  const openOrders = () => {
    if (role === 'SELLER') navigation.navigate('ActiveOrders');
    else if (role === 'DRIVER') navigation.navigate('AvailableDeliveries');
    else navigation.popTo('DrawerRoot', { screen: 'MainTabs', params: { screen: 'Orders' } });
  };

  return (
    <Screen title="Get help">
      <Card tone="field">
        <Text variant="title" color="onField">Talk to a person</Text>
        <Text variant="small" color="onFieldSoft" style={{ marginTop: space.xs }}>{`Phone lines are open ${SUPPORT.hours}`}</Text>
        <View style={{ flexDirection: 'row', gap: space.md, marginTop: space.lg }}>
          <Button title="WhatsApp" icon={MessageCircle} variant="accent" grow onPress={openWhatsApp} />
          <Button title="Call" icon={Phone} variant="onField" grow onPress={callSupport} />
        </View>
      </Card>

      <Section title="Sort it out yourself">
        <RowGroup>
          <Row icon={HelpCircle} title="Common questions" subtitle="Payments, quality, delivery and refunds" onPress={() => navigation.navigate('FAQs')} />
          <Row icon={PackageX} title="Problem with an order" subtitle={role === 'SELLER' || role === 'DRIVER' ? 'Find the order in your list' : 'Open the order and report it there'} onPress={openOrders} />
        </RowGroup>
      </Section>

      <Section title="Tell us">
        <RowGroup>
          <Row icon={Lightbulb} title="Send feedback" subtitle="What you like and what we should fix" onPress={() => navigation.navigate('Feedback')} />
          <Row icon={Bug} title="Report a fault in the app" onPress={() => navigation.navigate('ReportProblem')} />
        </RowGroup>
      </Section>
    </Screen>
  );
}
