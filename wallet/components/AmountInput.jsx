import React from 'react';
import { View } from 'react-native';
import { useTheme } from '../../context/ThemeContext';
import { CURRENCY, moneyShort } from '../../utils/format';
import { Card, Chip, Text, TextInput, space, type, useFocus } from '../../components/ui';

const QUICK_AMOUNTS = [5000, 10000, 20000, 50000];

/** Digits with at most one decimal point and two decimals. Commas group thousands, so "5,000" is 5000. */
const clean = (text) => {
  const [whole, ...rest] = text.replace(/[^\d.]/g, '').split('.');
  const naira = whole.replace(/^0+(?=\d)/, '').slice(0, 7);
  return rest.length ? `${naira || '0'}.${rest.join('').slice(0, 2)}` : naira;
};

/** Large amount entry with shortcuts. `max` adds an "All of it" shortcut. */
export default function AmountInput({ label, value, onChange, error, hint, max, autoFocus }) {
  const { ui } = useTheme();
  const { focused, handlers } = useFocus();
  const shortcuts = QUICK_AMOUNTS.filter((n) => max == null || n <= max);
  return (
    <Card>
      <Text variant="smallStrong" color="inkSoft">{label}</Text>
      <View
        style={{
          flexDirection: 'row',
          alignItems: 'center',
          gap: space.sm,
          marginTop: space.sm,
          borderBottomWidth: 2,
          borderBottomColor: error ? ui.danger : focused ? ui.link : ui.line,
        }}
      >
        <Text variant="hero" color={value ? 'ink' : 'inkFaint'}>{CURRENCY}</Text>
        <TextInput
          {...handlers}
          value={value}
          onChangeText={(text) => onChange(clean(text))}
          placeholder="0"
          accessibilityLabel={label}
          keyboardType="decimal-pad"
          autoFocus={autoFocus}
          style={[type.hero, { flex: 1, minWidth: 0, minHeight: 64, paddingVertical: 6, lineHeight: undefined, outlineStyle: 'none' }]}
        />
      </View>
      <Text variant="small" color={error ? 'danger' : 'inkSoft'} style={{ marginTop: space.sm }} accessibilityLiveRegion="polite">
        {error || hint}
      </Text>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: space.sm, marginTop: space.lg }}>
        {shortcuts.map((n) => (
          <Chip key={n} label={moneyShort(n)} selected={parseFloat(value) === n} onPress={() => onChange(String(n))} />
        ))}
        {max > 0 ? <Chip label="All of it" selected={parseFloat(value) === max} onPress={() => onChange(String(max))} /> : null}
      </View>
    </Card>
  );
}
