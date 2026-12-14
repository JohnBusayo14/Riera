import React, { useEffect } from 'react';
import { Pressable, View } from 'react-native';
import Animated, { useAnimatedStyle, useReducedMotion, useSharedValue, withSequence, withTiming } from 'react-native-reanimated';
import { Delete } from 'lucide-react-native';
import { useTheme } from '../../context/ThemeContext';
import { Text, radius, space } from '../../components/ui';

export const PIN_LENGTH = 4;
const ROWS = [['1', '2', '3'], ['4', '5', '6'], ['7', '8', '9'], ['', '0', 'delete']];

/** Four dots and a keypad. Shakes when `error` appears. */
export default function PinPad({ value, onChange, error, disabled, style }) {
  const { ui } = useTheme();
  const reduceMotion = useReducedMotion();
  const offset = useSharedValue(0);

  useEffect(() => {
    if (!error || reduceMotion) return;
    const step = (x) => withTiming(x, { duration: 50 });
    offset.value = withSequence(step(-10), step(10), step(-8), step(8), step(0));
  }, [error, reduceMotion, offset]);
  const shake = useAnimatedStyle(() => ({ transform: [{ translateX: offset.value }] }), []);

  const press = (key) => {
    if (key === 'delete') onChange(value.slice(0, -1));
    else if (value.length < PIN_LENGTH) onChange(value + key);
  };

  return (
    <View style={style}>
      <Animated.View
        accessible
        accessibilityLabel={`${value.length} of ${PIN_LENGTH} digits entered`}
        style={[{ flexDirection: 'row', justifyContent: 'center', gap: space.lg }, shake]}
      >
        {Array.from({ length: PIN_LENGTH }, (_, i) => {
          const filled = value.length > i;
          return (
            <View
              key={i}
              style={{
                width: 18,
                height: 18,
                borderRadius: 9,
                borderWidth: 2,
                borderColor: error ? ui.danger : filled ? ui.link : ui.inkFaint,
                backgroundColor: filled ? ui.link : 'transparent',
              }}
            />
          );
        })}
      </Animated.View>
      <Text variant="small" color="danger" align="center" accessibilityLiveRegion="polite" style={{ minHeight: 20, marginVertical: space.md }}>
        {error || ''}
      </Text>
      <View style={{ width: '100%', maxWidth: 320, alignSelf: 'center', gap: space.sm }}>
        {ROWS.map((row) => (
          <View key={row.join()} style={{ flexDirection: 'row', gap: space.sm }}>
            {row.map((key) => (key ? (
              <Pressable
                key={key}
                onPress={() => press(key)}
                disabled={disabled}
                accessibilityRole="button"
                accessibilityLabel={key === 'delete' ? 'Delete last digit' : key}
                style={({ pressed }) => ({
                  flex: 1,
                  height: 58,
                  borderRadius: radius.md,
                  alignItems: 'center',
                  justifyContent: 'center',
                  backgroundColor: key === 'delete' ? 'transparent' : pressed ? ui.sunken : ui.surface,
                  opacity: disabled ? 0.5 : pressed && key === 'delete' ? 0.5 : 1,
                })}
              >
                {key === 'delete' ? <Delete size={24} color={ui.ink} /> : <Text variant="title">{key}</Text>}
              </Pressable>
            ) : <View key="blank" style={{ flex: 1 }} />))}
          </View>
        ))}
      </View>
    </View>
  );
}
