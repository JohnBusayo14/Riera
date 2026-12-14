import React from 'react';
import { useNavigation } from '@react-navigation/native';
import { CheckCircle2 } from 'lucide-react-native';
import { Button, IconTile, Screen, Text, space } from '../../components/ui';

/** Full-page thank you after feedback or a fault report. */
export default function MessageSent({ title, body }) {
  const navigation = useNavigation();
  return (
    <Screen
      header={null}
      contentStyle={{ justifyContent: 'center', alignItems: 'center' }}
      footer={<Button title="Done" onPress={() => navigation.goBack()} />}
    >
      <IconTile icon={CheckCircle2} tone="field" size={88} />
      <Text variant="display" align="center" accessibilityRole="header" style={{ marginTop: space.xl }}>{title}</Text>
      <Text color="inkSoft" align="center" style={{ marginTop: space.sm, maxWidth: 320 }}>{body}</Text>
    </Screen>
  );
}
