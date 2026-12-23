import React from 'react';
import { View } from 'react-native';
import Constants from 'expo-constants';
import { useNavigation } from '@react-navigation/native';
import { Building2, Database, ExternalLink, FileText, Lock, Smartphone, Trash2 } from 'lucide-react-native';
import { useTheme } from '../context/ThemeContext';
import { openWebsite } from './support';
import { Row, RowGroup, Screen, Section, Text, space } from '../components/ui';

export default function LegalSettingsScreen() {
  const navigation = useNavigation();
  const { ui } = useTheme();
  const opens = <ExternalLink size={18} color={ui.inkFaint} />;
  return (
    <Screen title="Legal and about">
      <RowGroup>
        <Row icon={FileText} title="Terms of use" subtitle="Orders, payments, fees and refunds" right={opens} onPress={() => openWebsite('/terms')} />
        <Row icon={Lock} title="Privacy policy" subtitle="What we collect and your rights" right={opens} onPress={() => openWebsite('/privacy')} />
        <Row icon={Database} title="Data usage policy" subtitle="The data we collect and why" right={opens} onPress={() => openWebsite('/privacy#collect')} />
        <Row icon={Trash2} title="Deleting your account" subtitle="What is deleted and what is kept" right={opens} onPress={() => openWebsite('/delete-account')} />
      </RowGroup>

      <Section title="About">
        <RowGroup>
          <Row icon={Building2} title="About the company" onPress={() => navigation.navigate('About')} />
          <Row icon={Smartphone} title="App version" value={Constants.expoConfig?.version || 'Unknown'} />
        </RowGroup>
      </Section>

      <View style={{ marginTop: space.xxl, alignItems: 'center' }}>
        <Text variant="small" color="inkSoft">© 2026 RieRa Logistics Ltd.</Text>
        <Text variant="small" color="inkSoft">Lagos, Nigeria</Text>
      </View>
    </Screen>
  );
}
