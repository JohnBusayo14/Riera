import React from 'react';
import { View } from 'react-native';
import { AlertCircle, Bell, CheckCircle2, Info, Package, Wallet } from 'lucide-react-native';
import { useTheme } from '../context/ThemeContext';
import { BRAND, IconTile, Text, radius, shadow, space } from './ui';

function Toast({ icon, tone, text1, text2 }) {
  const { ui } = useTheme();
  return (
    <View
      accessibilityRole="alert"
      style={[{
        width: '92%',
        maxWidth: 480,
        flexDirection: 'row',
        alignItems: 'center',
        gap: space.md,
        padding: space.md,
        borderRadius: radius.lg,
        backgroundColor: ui.surface,
        borderWidth: 1,
        borderColor: ui.line,
      }, shadow.raised]}
    >
      <IconTile icon={icon} tone={tone} size={42} />
      <View style={{ flex: 1 }}>
        <Text variant="bodyStrong" numberOfLines={1}>{text1 || BRAND.name}</Text>
        {text2 ? <Text variant="small" color="inkSoft" numberOfLines={2}>{text2}</Text> : null}
      </View>
    </View>
  );
}

/** Every toast type the app raises. Keys match the `type` passed to Toast.show. */
export const toastConfig = {
  whatsapp: (p) => <Toast {...p} icon={Bell} tone="field" text2={p.text2 || 'New notification'} />,
  order: (p) => <Toast {...p} icon={Package} tone="beet" />,
  finance: (p) => <Toast {...p} icon={Wallet} tone="warning" />,
  success: (p) => <Toast {...p} icon={CheckCircle2} tone="success" />,
  info: (p) => <Toast {...p} icon={Info} tone="info" />,
  error: (p) => <Toast {...p} icon={AlertCircle} tone="danger" />,
};
