import React, { useRef, useState } from 'react';
import { Pressable, ScrollView, Switch, View } from 'react-native';
import { AlertCircle, Check, Eye, EyeOff, Minus, Plus, Search, X } from 'lucide-react-native';
import { useTheme } from '../../context/ThemeContext';
import { radius, space, TOUCH } from '../../theme/tokens';
import { renderIcon } from './Button';
import { Text, TextInput, useFocus } from './Text';

const firstError = (error) => (Array.isArray(error) ? error[0] : error);

/** Label, hint and error around any control. */
export function FieldShell({ label, hint, error, children, style }) {
  const { ui } = useTheme();
  const message = firstError(error);
  return (
    <View style={[{ marginBottom: space.lg }, style]}>
      {label ? <Text variant="smallStrong" style={{ marginBottom: 6 }}>{label}</Text> : null}
      {children}
      {message ? (
        <View style={{ flexDirection: 'row', gap: 6, marginTop: 6, alignItems: 'flex-start' }} accessibilityLiveRegion="polite">
          <AlertCircle size={16} color={ui.danger} style={{ marginTop: 2 }} />
          <Text variant="small" color="danger" style={{ flex: 1 }}>{message}</Text>
        </View>
      ) : hint ? (
        <Text variant="small" color="inkSoft" style={{ marginTop: 6 }}>{hint}</Text>
      ) : null}
    </View>
  );
}

/** Shared box for every input-like control. The margin keeps layout still when the border thickens. */
export const inputBox = (ui, { focused, error, multiline } = {}) => ({
  minHeight: multiline ? 104 : 54,
  flexDirection: 'row',
  alignItems: multiline ? 'flex-start' : 'center',
  gap: 10,
  paddingHorizontal: 14,
  backgroundColor: ui.surface,
  borderRadius: radius.md,
  borderWidth: focused || error ? 2 : 1,
  margin: focused || error ? 0 : 1,
  borderColor: error ? ui.danger : focused ? ui.link : ui.line,
});

export const Field = React.forwardRef(function Field(
  {
    label, hint, error, icon, prefix, right, password = false, multiline = false,
    style, inputStyle, onFocus, onBlur, secureTextEntry, ...props
  },
  ref,
) {
  const { ui } = useTheme();
  const { focused, handlers } = useFocus({ onFocus, onBlur });
  const [revealed, setRevealed] = useState(false);
  const message = firstError(error);
  return (
    <FieldShell label={label} hint={hint} error={error} style={style}>
      <View style={inputBox(ui, { focused, error: message, multiline })}>
        {icon ? <View style={multiline && { paddingTop: 15 }}>{renderIcon(icon, 19, focused ? ui.link : ui.inkFaint)}</View> : null}
        {prefix ? <Text variant="bodyStrong" color="inkSoft">{prefix}</Text> : null}
        <TextInput
          ref={ref}
          accessibilityLabel={label}
          multiline={multiline}
          {...props}
          {...handlers}
          secureTextEntry={password ? !revealed : secureTextEntry}
          style={[
            { flex: 1, minWidth: 0, paddingVertical: multiline ? 14 : 12, outlineStyle: 'none' },
            multiline && { minHeight: 100, textAlignVertical: 'top' },
            inputStyle,
          ]}
        />
        {password ? (
          <Pressable
            onPress={() => setRevealed(!revealed)}
            accessibilityRole="button"
            accessibilityLabel={revealed ? 'Hide password' : 'Show password'}
            hitSlop={14}
          >
            {renderIcon(revealed ? EyeOff : Eye, 20, ui.inkSoft)}
          </Pressable>
        ) : right}
      </View>
    </FieldShell>
  );
});

/** `right` sits at the end of the box, after the clear button, for one more action such as "near me". */
export function SearchField({ value, onChangeText, placeholder, style, right, ...props }) {
  const { ui } = useTheme();
  const { focused, handlers } = useFocus(props);
  return (
    <View style={[inputBox(ui, { focused }), { minHeight: 50 }, style]}>
      <Search size={19} color={focused ? ui.link : ui.inkFaint} />
      <TextInput
        {...props}
        {...handlers}
        value={value}
        onChangeText={onChangeText}
        placeholder={placeholder}
        accessibilityLabel={placeholder}
        returnKeyType="search"
        style={{ flex: 1, minWidth: 0, paddingVertical: 10, outlineStyle: 'none' }}
      />
      {value ? (
        <Pressable onPress={() => onChangeText('')} accessibilityRole="button" accessibilityLabel="Clear search" hitSlop={14}>
          <X size={18} color={ui.inkSoft} />
        </Pressable>
      ) : null}
      {right}
    </View>
  );
}

/** A tappable box that looks like a field and opens a picker or sheet. */
export function SelectField({ label, hint, error, icon, value, placeholder, onPress, right, disabled, style }) {
  const { ui } = useTheme();
  return (
    <FieldShell label={label} hint={hint} error={error} style={style}>
      <Pressable
        onPress={onPress}
        disabled={disabled}
        accessibilityRole="button"
        accessibilityLabel={`${label || placeholder}${value ? `, ${value}` : ''}`}
        style={({ pressed }) => [inputBox(ui, { error: firstError(error) }), { opacity: pressed ? 0.7 : 1 }]}
      >
        {renderIcon(icon, 19, ui.inkFaint)}
        <Text style={{ flex: 1, paddingVertical: 12, color: value ? ui.ink : ui.inkFaint }} numberOfLines={2}>
          {value || placeholder}
        </Text>
        {right}
      </Pressable>
    </FieldShell>
  );
}

export function Chip({ label, selected, onPress, icon, count }) {
  const { ui } = useTheme();
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityState={{ selected: !!selected }}
      hitSlop={4}
      style={({ pressed }) => ({
        minHeight: 40,
        paddingHorizontal: 16,
        borderRadius: radius.full,
        flexDirection: 'row',
        alignItems: 'center',
        gap: 7,
        backgroundColor: selected ? ui.field : ui.surface,
        borderWidth: 1,
        borderColor: selected ? ui.field : ui.line,
        opacity: pressed ? 0.75 : 1,
      })}
    >
      {renderIcon(icon, 16, selected ? ui.maize : ui.inkSoft)}
      <Text variant="smallStrong" color={selected ? 'onField' : 'ink'}>{label}</Text>
      {count != null ? <Text variant="small" color={selected ? 'onFieldSoft' : 'inkSoft'}>{count}</Text> : null}
    </Pressable>
  );
}

/** Horizontal filter row that bleeds to the screen edges. `options`: strings or { id, label, icon, count }. */
export function ChipRow({ options, value, onChange, style }) {
  const scroller = useRef(null);
  // Keeps the chosen chip in view when the choice came from another screen.
  const reveal = ({ nativeEvent: { layout } }) => scroller.current?.scrollTo({ x: Math.max(0, layout.x - 80), animated: false });
  return (
    <ScrollView
      ref={scroller}
      horizontal
      showsHorizontalScrollIndicator={false}
      keyboardShouldPersistTaps="handled"
      style={[{ marginHorizontal: -space.gutter, flexGrow: 0 }, style]}
      contentContainerStyle={{ paddingHorizontal: space.gutter, gap: space.sm, paddingVertical: 2 }}
    >
      {options.map((o) => {
        const item = typeof o === 'string' ? { id: o, label: o } : o;
        const selected = value === item.id;
        return (
          <View key={`${item.id}-${selected}`} onLayout={selected ? reveal : undefined}>
            <Chip {...item} selected={selected} onPress={() => onChange(item.id)} />
          </View>
        );
      })}
    </ScrollView>
  );
}

export function Segmented({ options, value, onChange, style }) {
  const { ui, isDark } = useTheme();
  return (
    <View
      accessibilityRole="tablist"
      style={[{ flexDirection: 'row', backgroundColor: ui.sunken, borderRadius: radius.md, padding: 4 }, style]}
    >
      {options.map((o) => {
        const active = value === o.id;
        return (
          <Pressable
            key={String(o.id)}
            onPress={() => onChange(o.id)}
            accessibilityRole="tab"
            accessibilityState={{ selected: active }}
            style={{
              flex: 1,
              minHeight: 42,
              borderRadius: radius.sm,
              flexDirection: 'row',
              gap: 7,
              alignItems: 'center',
              justifyContent: 'center',
              paddingHorizontal: 6,
              backgroundColor: active ? (isDark ? ui.field : ui.surface) : 'transparent',
            }}
          >
            {renderIcon(o.icon, 17, active ? ui.link : ui.inkSoft)}
            <Text variant="smallStrong" color={active ? 'ink' : 'inkSoft'} numberOfLines={1}>{o.label}</Text>
          </Pressable>
        );
      })}
    </View>
  );
}

/** Selectable card with a radio mark, for choosing one of a few options. */
export function Choice({ title, subtitle, icon, selected, onPress, right, disabled, style }) {
  const { ui } = useTheme();
  return (
    <Pressable
      onPress={onPress}
      disabled={disabled}
      accessibilityRole="radio"
      accessibilityLabel={subtitle ? `${title}. ${subtitle}` : title}
      accessibilityState={{ checked: !!selected, disabled: !!disabled }}
      style={({ pressed }) => [{
        flexDirection: 'row',
        alignItems: 'center',
        gap: space.md,
        minHeight: TOUCH + 16,
        padding: space.md + (selected ? 0 : 1),
        borderRadius: radius.md,
        backgroundColor: ui.surface,
        borderWidth: selected ? 2 : 1,
        borderColor: selected ? ui.link : ui.line,
        opacity: disabled ? 0.5 : pressed ? 0.8 : 1,
      }, style]}
    >
      {icon ? (
        <View
          style={{
            width: 42,
            height: 42,
            borderRadius: radius.md,
            alignItems: 'center',
            justifyContent: 'center',
            backgroundColor: selected ? ui.field : ui.sunken,
          }}
        >
          {renderIcon(icon, 20, selected ? ui.maize : ui.inkSoft)}
        </View>
      ) : null}
      <View style={{ flex: 1 }}>
        <Text variant="bodyStrong">{title}</Text>
        {subtitle ? <Text variant="small" color="inkSoft">{subtitle}</Text> : null}
      </View>
      {right}
      <View
        style={{
          width: 22,
          height: 22,
          borderRadius: 11,
          borderWidth: selected ? 0 : 2,
          borderColor: ui.line,
          backgroundColor: selected ? ui.link : 'transparent',
          alignItems: 'center',
          justifyContent: 'center',
        }}
      >
        {selected ? <Check size={14} color={ui.surface} strokeWidth={3.2} /> : null}
      </View>
    </Pressable>
  );
}

function QuantityStep({ icon, label, onPress, off }) {
  const { ui } = useTheme();
  return (
    <Pressable
      onPress={onPress}
      disabled={off}
      accessibilityRole="button"
      accessibilityLabel={label}
      hitSlop={4}
      style={({ pressed }) => ({
        width: 44, height: 44, alignItems: 'center', justifyContent: 'center', opacity: off ? 0.3 : pressed ? 0.5 : 1,
      })}
    >
      {renderIcon(icon, 18, ui.ink, 2.4)}
    </Pressable>
  );
}

export function Quantity({ value, onChange, min = 1, max = 999 }) {
  const { ui } = useTheme();
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', backgroundColor: ui.sunken, borderRadius: radius.md }}>
      <QuantityStep icon={Minus} label="Decrease quantity" onPress={() => onChange(value - 1)} off={value <= min} />
      <Text variant="bodyStrong" align="center" style={{ minWidth: 26 }} accessibilityLabel={`Quantity ${value}`}>{value}</Text>
      <QuantityStep icon={Plus} label="Increase quantity" onPress={() => onChange(value + 1)} off={value >= max} />
    </View>
  );
}

export function Toggle({ value, onValueChange, label, disabled }) {
  const { ui } = useTheme();
  return (
    <Switch
      value={!!value}
      onValueChange={onValueChange}
      disabled={disabled}
      accessibilityLabel={label}
      trackColor={{ false: ui.line, true: ui.primary }}
      thumbColor={value ? ui.maize : '#FFFFFF'}
      ios_backgroundColor={ui.line}
    />
  );
}

/** "Step 2 of 4" with a segmented bar, for multi-step forms. */
export function Steps({ current, total, label, style }) {
  const { ui } = useTheme();
  return (
    <View accessible accessibilityLabel={`Step ${current} of ${total}${label ? `, ${label}` : ''}`} style={style}>
      <View style={{ flexDirection: 'row', gap: 6 }}>
        {Array.from({ length: total }, (_, i) => (
          <View key={i} style={{ flex: 1, height: 5, borderRadius: 3, backgroundColor: i < current ? ui.maize : ui.line }} />
        ))}
      </View>
      <Text variant="label" color="inkSoft" style={{ marginTop: 8 }}>
        {`Step ${current} of ${total}${label ? `: ${label}` : ''}`}
      </Text>
    </View>
  );
}
