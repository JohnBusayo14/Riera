import React from 'react';
import { ActivityIndicator, Pressable, View, useWindowDimensions } from 'react-native';
import { useTheme } from '../../context/ThemeContext';
import { radius, TOUCH } from '../../theme/tokens';
import { Text } from './Text';

/** Accepts an icon component or an element that is already rendered. */
export const renderIcon = (icon, size, color, strokeWidth = 2) => {
  if (!icon) return null;
  if (React.isValidElement(icon)) return icon;
  return React.createElement(icon, { size, color, strokeWidth });
};

const palette = (variant, ui) => ({
  primary: { bg: ui.primary, fg: ui.onPrimary },
  accent: { bg: ui.maize, fg: ui.onMaize },
  secondary: { bg: ui.surface, fg: ui.ink, border: ui.line },
  soft: { bg: ui.sunken, fg: ui.ink },
  ghost: { bg: 'transparent', fg: ui.link },
  danger: { bg: ui.dangerSoft, fg: ui.danger },
  onField: { bg: ui.fieldTint, fg: ui.onField, border: ui.fieldLine },
}[variant] || { bg: ui.primary, fg: ui.onPrimary });

export function Button({
  title, onPress, variant = 'primary', size = 'lg', icon, iconRight, loading = false, disabled = false,
  grow = false, style, accessibilityLabel,
}) {
  const { ui } = useTheme();
  const { width } = useWindowDimensions();
  const { bg, fg, border } = palette(variant, ui);
  const small = size === 'sm';
  // Side by side on a narrow phone, the words matter more than the icon.
  const tight = grow && width < 360;
  const off = disabled || loading;
  const faded = disabled && !loading;
  const color = faded ? ui.inkFaint : fg;
  return (
    <Pressable
      onPress={onPress}
      disabled={off}
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel || title}
      accessibilityState={{ disabled: off, busy: loading }}
      hitSlop={small ? 4 : 0}
      style={({ pressed }) => [
        {
          minHeight: small ? 40 : 54,
          paddingHorizontal: tight ? 10 : small ? 14 : 20,
          paddingVertical: small ? 8 : 12,
          borderRadius: radius.md,
          backgroundColor: faded ? ui.sunken : bg,
          borderWidth: border ? 1 : 0,
          borderColor: border || 'transparent',
          flexDirection: 'row',
          alignItems: 'center',
          justifyContent: 'center',
          gap: 8,
          opacity: pressed ? 0.82 : 1,
          transform: [{ scale: pressed ? 0.985 : 1 }],
        },
        grow && { flex: 1 },
        style,
      ]}
    >
      {loading ? (
        <ActivityIndicator color={fg} />
      ) : (
        <>
          {tight && title ? null : renderIcon(icon, small ? 16 : 19, color)}
          {title ? (
            <Text variant={small ? 'smallStrong' : 'button'} style={{ color, flexShrink: 1 }} numberOfLines={1}>
              {title}
            </Text>
          ) : null}
          {tight ? null : renderIcon(iconRight, small ? 16 : 19, color)}
        </>
      )}
    </Pressable>
  );
}

export function IconButton({ icon, onPress, label, variant = 'soft', size = TOUCH, badge, disabled, style }) {
  const { ui } = useTheme();
  const { bg, fg, border } = palette(variant, ui);
  return (
    <Pressable
      onPress={onPress}
      disabled={disabled}
      accessibilityRole="button"
      accessibilityLabel={label}
      hitSlop={size < TOUCH ? (TOUCH - size) / 2 : 0}
      style={({ pressed }) => [
        {
          width: size,
          height: size,
          borderRadius: radius.md,
          backgroundColor: bg,
          borderWidth: border ? 1 : 0,
          borderColor: border || 'transparent',
          alignItems: 'center',
          justifyContent: 'center',
          opacity: disabled ? 0.4 : pressed ? 0.7 : 1,
        },
        style,
      ]}
    >
      {renderIcon(icon, size > 40 ? 21 : 18, fg)}
      {badge ? (
        <View
          style={{
            position: 'absolute',
            top: -4,
            right: -4,
            minWidth: 20,
            height: 20,
            paddingHorizontal: 5,
            borderRadius: 10,
            backgroundColor: ui.maize,
            alignItems: 'center',
            justifyContent: 'center',
          }}
        >
          <Text style={{ fontSize: 12, lineHeight: 15, fontWeight: '700', color: ui.onMaize }} maxFontSizeMultiplier={1}>
            {badge > 9 ? '9+' : badge}
          </Text>
        </View>
      ) : null}
    </Pressable>
  );
}
