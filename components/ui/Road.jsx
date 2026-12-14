import React, { useEffect, useState } from 'react';
import { View } from 'react-native';
import Animated, {
  Easing, useAnimatedStyle, useReducedMotion, useSharedValue, withTiming,
} from 'react-native-reanimated';
import { MapPin, Truck } from 'lucide-react-native';
import { useTheme } from '../../context/ThemeContext';
import { radius } from '../../theme/tokens';
import { Text } from './Text';

/**
 * Dashes are drawn as views because a one-sided `borderStyle: 'dashed'` is not
 * reliable on native.
 */
export function Dashes({ color, vertical = false, length = 8, gap = 6, thickness = 2, style }) {
  const [size, setSize] = useState(0);
  const count = size ? Math.ceil(size / (length + gap)) : 0;
  return (
    <View
      onLayout={({ nativeEvent: { layout } }) => setSize(vertical ? layout.height : layout.width)}
      style={[
        { flexDirection: vertical ? 'column' : 'row', overflow: 'hidden', gap },
        vertical ? { width: thickness } : { height: thickness },
        style,
      ]}
    >
      {Array.from({ length: count }, (_, i) => (
        <View
          key={i}
          style={{
            width: vertical ? thickness : length,
            height: vertical ? length : thickness,
            borderRadius: thickness / 2,
            backgroundColor: color,
            flexShrink: 0,
          }}
        />
      ))}
    </View>
  );
}

const TRUCK = 36;

/**
 * The signature element: a strip of road with the truck at the delivery's real
 * position. `progress` runs from 0 (farm gate) to 1 (your door).
 */
export function RoadProgress({ progress = 0, label, onField = false, style }) {
  const { ui } = useTheme();
  const reduceMotion = useReducedMotion();
  const [width, setWidth] = useState(0);
  const at = useSharedValue(0);
  const clamped = Math.max(0, Math.min(1, progress));

  useEffect(() => {
    at.value = reduceMotion
      ? clamped
      : withTiming(clamped, { duration: 900, easing: Easing.out(Easing.cubic) });
  }, [clamped, reduceMotion, at]);

  const travel = Math.max(0, width - TRUCK - 38);
  const truckStyle = useAnimatedStyle(() => ({ transform: [{ translateX: at.value * travel }] }), [travel]);
  const doneStyle = useAnimatedStyle(() => ({ width: at.value * travel + TRUCK / 2 }), [travel]);

  return (
    <View
      accessible
      accessibilityRole="progressbar"
      accessibilityLabel={label || 'Delivery progress'}
      accessibilityValue={{ min: 0, max: 100, now: Math.round(clamped * 100) }}
      onLayout={({ nativeEvent }) => setWidth(nativeEvent.layout.width)}
      style={[
        {
          height: 44,
          borderRadius: radius.full,
          justifyContent: 'center',
          backgroundColor: onField ? 'rgba(0,0,0,0.28)' : ui.road,
          paddingHorizontal: 4,
        },
        style,
      ]}
    >
      <Dashes color="rgba(255,255,255,0.34)" length={10} gap={8} thickness={3} style={{ position: 'absolute', left: 18, right: 36 }} />
      <Animated.View style={[{ position: 'absolute', left: 8, height: 3, borderRadius: 2, backgroundColor: ui.maize }, doneStyle]} />
      <View style={{ position: 'absolute', right: 12 }}>
        <MapPin size={19} color={ui.onField} strokeWidth={2} />
      </View>
      <Animated.View
        style={[
          {
            width: TRUCK,
            height: TRUCK,
            borderRadius: TRUCK / 2,
            backgroundColor: ui.maize,
            alignItems: 'center',
            justifyContent: 'center',
          },
          truckStyle,
        ]}
      >
        <Truck size={19} color={ui.onMaize} strokeWidth={2.2} />
      </Animated.View>
    </View>
  );
}

function Stop({ label, value, onField, lines }) {
  return (
    <View style={{ flex: 1 }}>
      <Text variant="label" color={onField ? 'onFieldSoft' : 'inkSoft'}>{label}</Text>
      <Text variant="bodyStrong" color={onField ? 'onField' : 'ink'} style={{ marginTop: 1 }} numberOfLines={lines}>
        {value || 'Not set'}
      </Text>
    </View>
  );
}

/** Pickup and drop-off joined by a dashed road. */
export function RouteStops({ from, to, fromLabel = 'Collect from', toLabel = 'Deliver to', onField = false, lines = 2 }) {
  const { ui } = useTheme();
  const mark = onField ? ui.maize : ui.link;
  return (
    <View>
      <View style={{ flexDirection: 'row', gap: 14 }}>
        <View style={{ width: 16, alignItems: 'center', paddingTop: 4 }}>
          <View style={{ width: 12, height: 12, borderRadius: 6, borderWidth: 3, borderColor: mark }} />
          <Dashes vertical color={onField ? ui.onFieldSoft : ui.inkFaint} length={4} gap={4} style={{ flex: 1, marginTop: 5, marginBottom: 1 }} />
        </View>
        <View style={{ flex: 1, paddingBottom: 16 }}>
          <Stop label={fromLabel} value={from} onField={onField} lines={lines} />
        </View>
      </View>
      <View style={{ flexDirection: 'row', gap: 14 }}>
        <View style={{ width: 16, alignItems: 'center', paddingTop: 3 }}>
          <MapPin size={17} color={mark} strokeWidth={2.4} />
        </View>
        <Stop label={toLabel} value={to} onField={onField} lines={lines} />
      </View>
    </View>
  );
}
