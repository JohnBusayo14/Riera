import React from 'react';
import { View } from 'react-native';
import Constants from 'expo-constants';
import { useNavigation } from '@react-navigation/native';
import { Database, FileText, Lock, Smartphone, Sprout } from 'lucide-react-native';
import { Row, RowGroup, Screen, Section, Text, space } from '../components/ui';

export default function LegalSettingsScreen() {
  const navigation = useNavigation();
  return (
    <Screen title="Legal and about">
      <RowGroup>
        <Row icon={FileText} title="Terms and conditions" onPress={() => navigation.navigate('Terms')} />
        <Row icon={Lock} title="Privacy policy" onPress={() => navigation.navigate('Privacy')} />
        <Row icon={Database} title="Data usage policy" onPress={() => navigation.navigate('DataUsage')} />
      </RowGroup>

      <Section title="About">
        <RowGroup>
          <Row icon={Sprout} title="About the company" onPress={() => navigation.navigate('About')} />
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
