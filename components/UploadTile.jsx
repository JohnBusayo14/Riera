import React from 'react';
import { Pressable, View } from 'react-native';
import { Camera, CheckCircle2, X } from 'lucide-react-native';
import { useTheme } from '../context/ThemeContext';
import { IconButton, IconTile, Photo, Text, radius, space } from './ui';

/** One required photo: shows what is needed, then a preview once it is added. */
export default function UploadTile({ label, hint, icon, uri, onPress, onClear, error, disabled }) {
  const { ui } = useTheme();
  return (
    <View>
      <View
        style={{
          flexDirection: 'row',
          alignItems: 'center',
          gap: space.sm,
          paddingRight: space.sm,
          borderRadius: radius.lg,
          borderWidth: error ? 2 : 1,
          borderStyle: uri ? 'solid' : 'dashed',
          borderColor: error ? ui.danger : uri ? ui.success : ui.inkFaint,
          backgroundColor: ui.surface,
          opacity: disabled ? 0.6 : 1,
        }}
      >
        <Pressable
          onPress={onPress}
          disabled={disabled}
          accessibilityRole="button"
          accessibilityLabel={uri ? `Change photo: ${label}` : `Add photo: ${label}`}
          style={({ pressed }) => ({ flex: 1, flexDirection: 'row', alignItems: 'center', gap: space.md, padding: space.md, minHeight: 80, opacity: pressed ? 0.7 : 1 })}
        >
          {uri ? <Photo uri={uri} style={{ width: 56, height: 56 }} /> : <IconTile icon={icon || Camera} size={56} />}
          <View style={{ flex: 1 }}>
            <Text variant="bodyStrong">{label}</Text>
            {uri ? (
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 5, marginTop: 2 }}>
                <CheckCircle2 size={15} color={ui.success} />
                <Text variant="small" color="success">Added. Tap to change</Text>
              </View>
            ) : <Text variant="small" color="inkSoft">{hint || 'Tap to choose a photo'}</Text>}
          </View>
        </Pressable>
        {uri && onClear && !disabled ? (
          <IconButton icon={X} label={`Remove photo: ${label}`} variant="ghost" size={44} onPress={onClear} />
        ) : null}
      </View>
      {error ? <Text variant="small" color="danger" style={{ marginTop: 6 }} accessibilityLiveRegion="polite">{error}</Text> : null}
    </View>
  );
}
