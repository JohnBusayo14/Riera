import React from 'react';
import { View } from 'react-native';
import { ArrowLeft } from 'lucide-react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useTheme } from '../context/ThemeContext';
import { BRAND, IconButton, RoadProgress, Screen, Text, radius, space } from '../components/ui';

/** Shared frame for sign in, sign up and password reset: brand panel, then a form. */
export default function AuthFrame({ title, subtitle, onBack, children }) {
  const { ui } = useTheme();
  const insets = useSafeAreaInsets();
  return (
    <Screen
      statusBar="light"
      header={null}
      contentStyle={{ paddingHorizontal: 0, paddingTop: 0, maxWidth: '100%' }}
    >
      <View
        style={{
          backgroundColor: ui.field,
          paddingTop: insets.top + space.lg,
          paddingHorizontal: space.xl,
          paddingBottom: space.xxl,
          borderBottomLeftRadius: radius.xl,
          borderBottomRightRadius: radius.xl,
        }}
      >
        <View style={{ width: '100%', maxWidth: 480, alignSelf: 'center' }}>
          {onBack ? (
            <IconButton icon={ArrowLeft} label="Go back" variant="onField" size={44} onPress={onBack} style={{ marginBottom: space.lg }} />
          ) : (
            <>
              <Text variant="heading" color="onField" maxFontSizeMultiplier={1.1}>{BRAND.name}</Text>
              <RoadProgress progress={0.55} onField label={BRAND.tagline} style={{ marginTop: space.lg, marginBottom: space.xl }} />
            </>
          )}
          <Text variant="display" color="onField" accessibilityRole="header">{title}</Text>
          {subtitle ? <Text color="onFieldSoft" style={{ marginTop: space.xs }}>{subtitle}</Text> : null}
        </View>
      </View>
      <View style={{ flexGrow: 1, width: '100%', maxWidth: 520, alignSelf: 'center', paddingHorizontal: space.xl, paddingTop: space.xl }}>
        {children}
      </View>
    </Screen>
  );
}
