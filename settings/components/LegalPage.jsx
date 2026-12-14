import React from 'react';
import { View } from 'react-native';
import { Card, IconTile, Screen, Text, space } from '../../components/ui';

/** Shared layout for the policies. `sections`: [{ title, body }]. */
export default function LegalPage({ title, icon, updated, intro, sections, closing }) {
  return (
    <Screen title={title}>
      <View style={{ flexDirection: 'row', gap: space.md, alignItems: 'center', marginBottom: space.lg }}>
        <IconTile icon={icon} tone="field" size={48} />
        <Text variant="small" color="inkSoft" style={{ flex: 1 }}>{updated}</Text>
      </View>
      <Text>{intro}</Text>
      <Card style={{ marginTop: space.xl, gap: space.xl }}>
        {sections.map((s) => (
          <View key={s.title}>
            <Text variant="heading" accessibilityRole="header">{s.title}</Text>
            <Text color="inkSoft" style={{ marginTop: space.xs }}>{s.body}</Text>
          </View>
        ))}
      </Card>
      {closing ? <Text variant="small" color="inkSoft" style={{ marginTop: space.xl }}>{closing}</Text> : null}
    </Screen>
  );
}
