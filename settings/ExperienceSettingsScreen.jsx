import React from 'react';
import { View } from 'react-native';
import { Moon, Sun } from 'lucide-react-native';
import { useTheme } from '../context/ThemeContext';
import { Card, Choice, Photo, RoadProgress, Screen, Section, StatusPill, Text, space } from '../components/ui';

export default function ExperienceSettingsScreen() {
  const { isDark, toggleTheme } = useTheme();
  return (
    <Screen title="Appearance">
      <View accessibilityRole="radiogroup" style={{ gap: space.md }}>
        <Choice icon={Sun} title="Light" subtitle="Easier to read outside" selected={!isDark} onPress={() => isDark && toggleTheme()} />
        <Choice icon={Moon} title="Dark" subtitle="Easier on the eyes at night" selected={isDark} onPress={() => isDark || toggleTheme()} />
      </View>

      <Section title="How it looks">
        <Card>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.md }}>
            <Photo style={{ width: 52, height: 52 }} />
            <View style={{ flex: 1 }}>
              <Text variant="bodyStrong">Sample order</Text>
              <Text variant="small" color="inkSoft">2 crates of tomatoes</Text>
            </View>
            <StatusPill status="Dispatched" />
          </View>
          <RoadProgress progress={0.6} style={{ marginTop: space.lg }} />
        </Card>
      </Section>
    </Screen>
  );
}
