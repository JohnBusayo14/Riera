import React, { useEffect, useState } from 'react';
import { Image, Pressable, View } from 'react-native';
import Animated, {
  useAnimatedStyle, useReducedMotion, useSharedValue, withRepeat, withTiming,
} from 'react-native-reanimated';
import { ChevronRight } from 'lucide-react-native';
import { useTheme } from '../../context/ThemeContext';
import { radius, shadow, space, TOUCH } from '../../theme/tokens';
import { getStatus } from '../../utils/orderStatus';
import { Button, renderIcon } from './Button';
import { Dashes } from './Road';
import { Text } from './Text';

/** `tone` is "surface" by default, or "field" for the dark brand panel. */
export function Card({ children, onPress, tone = 'surface', padded = true, selected = false, style, accessibilityLabel }) {
  const { ui, isDark } = useTheme();
  const base = [
    { backgroundColor: ui[tone] || ui.surface, borderRadius: radius.lg, padding: padded ? space.lg : 0 },
    tone === 'surface' && !isDark && shadow.card,
    selected && { borderWidth: 2, borderColor: ui.link, padding: padded ? space.lg - 2 : 0 },
    style,
  ];
  if (!onPress) return <View style={base}>{children}</View>;
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel}
      accessibilityState={{ selected }}
      style={({ pressed }) => [base, { opacity: pressed ? 0.85 : 1 }]}
    >
      {children}
    </Pressable>
  );
}

/** A waybill tear line. Use inside a padded Card to split summary from actions. */
export function TearLine({ inset = space.lg, notch, style }) {
  const { ui } = useTheme();
  const hole = { position: 'absolute', top: 0, width: 18, height: 18, borderRadius: 9, backgroundColor: notch || ui.canvas };
  return (
    <View style={[{ height: 18, marginHorizontal: -inset, justifyContent: 'center', marginVertical: space.sm }, style]}>
      <Dashes color={ui.line} length={6} gap={5} style={{ marginHorizontal: 18 }} />
      <View style={[hole, { left: -9 }]} />
      <View style={[hole, { right: -9 }]} />
    </View>
  );
}

export function Section({ title, action, onAction, children, style }) {
  return (
    <View style={[{ marginTop: space.xxl }, style]}>
      {title ? (
        <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', minHeight: 32, marginBottom: space.md }}>
          <Text variant="heading" accessibilityRole="header" style={{ flex: 1 }}>{title}</Text>
          {action ? (
            <Pressable onPress={onAction} accessibilityRole="button" hitSlop={12}>
              <Text variant="smallStrong" color="link">{action}</Text>
            </Pressable>
          ) : null}
        </View>
      ) : null}
      {children}
    </View>
  );
}

const toneColors = (tone, ui) => (tone === 'neutral' || !ui[`${tone}Soft`]
  ? { fg: ui.inkSoft, bg: ui.sunken }
  : { fg: ui[tone], bg: ui[`${tone}Soft`] });

export function Pill({ label, tone = 'neutral', icon, style }) {
  const { ui } = useTheme();
  const { fg, bg } = toneColors(tone, ui);
  return (
    <View
      style={[{
        flexDirection: 'row',
        alignItems: 'center',
        alignSelf: 'flex-start',
        gap: 5,
        backgroundColor: bg,
        borderRadius: radius.full,
        paddingHorizontal: 10,
        paddingVertical: 4,
      }, style]}
    >
      {renderIcon(icon, 13, fg, 2.4)}
      <Text style={{ fontSize: 13, lineHeight: 16, fontWeight: '600', color: fg }} numberOfLines={1}>{label}</Text>
    </View>
  );
}

export function StatusPill({ status, style }) {
  const s = getStatus(status);
  return <Pill label={s.label} tone={s.tone} icon={s.icon} style={style} />;
}

export function IconTile({ icon, tone = 'neutral', size = 44, style }) {
  const { ui } = useTheme();
  const { fg, bg } = tone === 'field' ? { fg: ui.maize, bg: ui.field } : toneColors(tone, ui);
  return (
    <View style={[{ width: size, height: size, borderRadius: radius.md, backgroundColor: bg, alignItems: 'center', justifyContent: 'center' }, style]}>
      {renderIcon(icon, Math.round(size * 0.46), fg)}
    </View>
  );
}

export function Row({
  icon, tone = 'neutral', leading, title, subtitle, value, valueColor, right, onPress,
  danger = false, divider = false, chevron = true, lines = 2, disabled = false,
}) {
  const { ui } = useTheme();
  const body = (
    <>
      {leading || (icon ? <IconTile icon={icon} tone={danger ? 'danger' : tone} size={42} /> : null)}
      <View style={{ flex: 1 }}>
        <Text variant="bodyStrong" color={danger ? 'danger' : 'ink'} numberOfLines={2}>{title}</Text>
        {subtitle ? <Text variant="small" color="inkSoft" numberOfLines={lines} style={{ marginTop: 1 }}>{subtitle}</Text> : null}
      </View>
      {value != null ? <Text variant="bodyStrong" color={valueColor || 'ink'}>{value}</Text> : null}
      {right}
      {onPress && chevron && !right ? <ChevronRight size={19} color={ui.inkFaint} /> : null}
    </>
  );
  const base = {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.md,
    minHeight: TOUCH + 12,
    paddingVertical: space.md,
    borderTopWidth: divider ? 1 : 0,
    borderTopColor: ui.line,
  };
  if (disabled) {
    return (
      <View style={[base, { opacity: 0.45 }]} accessible accessibilityState={{ disabled: true }} accessibilityLabel={subtitle ? `${title}. ${subtitle}` : title}>
        {body}
      </View>
    );
  }
  if (!onPress) return <View style={base}>{body}</View>;
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={subtitle ? `${title}. ${subtitle}` : title}
      style={({ pressed }) => [base, { opacity: pressed ? 0.6 : 1 }]}
    >
      {body}
    </Pressable>
  );
}

/**
 * The one large amount on a dark panel, with a button or status beside it.
 * `right` drops to its own line on phones too narrow to fit both.
 */
export function BigFigure({ label, value, right, onPress, accessibilityLabel, align = 'flex-end' }) {
  const Holder = onPress ? Pressable : View;
  return (
    <View style={{ flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: align, columnGap: space.md, rowGap: space.md }}>
      <Holder
        style={{ flexGrow: 1, flexShrink: 1, flexBasis: 150 }}
        {...(onPress ? { onPress, accessibilityRole: 'button', accessibilityLabel: accessibilityLabel || `${label} ${value}` } : null)}
      >
        <Text variant="small" color="onFieldSoft">{label}</Text>
        <Text variant="hero" color="onField" numberOfLines={1} adjustsFontSizeToFit>{value}</Text>
      </Holder>
      {right}
    </View>
  );
}

/** Several rows in one card, separated by hairlines. */
export function RowGroup({ children, style }) {
  const rows = React.Children.toArray(children).filter(Boolean);
  return (
    <Card style={[{ paddingVertical: space.xs }, style]}>
      {rows.map((row, i) => React.cloneElement(row, { divider: i > 0 }))}
    </Card>
  );
}

export function KeyValue({ label, value, strong = false, color }) {
  return (
    <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'baseline', gap: space.lg, paddingVertical: 6 }}>
      <Text variant={strong ? 'bodyStrong' : 'body'} color={strong ? 'ink' : 'inkSoft'}>{label}</Text>
      <Text variant={strong ? 'figure' : 'bodyStrong'} color={color || 'ink'} align="right" style={{ flexShrink: 1 }}>{value}</Text>
    </View>
  );
}

export function Notice({ tone = 'info', icon, title, children, action, onAction, style }) {
  const { ui } = useTheme();
  const { fg, bg } = toneColors(tone, ui);
  return (
    <View
      accessibilityRole={tone === 'danger' ? 'alert' : undefined}
      style={[{ flexDirection: 'row', gap: space.md, backgroundColor: bg, borderRadius: radius.md, padding: space.lg }, style]}
    >
      {icon ? <View style={{ paddingTop: 1 }}>{renderIcon(icon, 20, fg, 2.2)}</View> : null}
      <View style={{ flex: 1 }}>
        {title ? <Text variant="bodyStrong" style={{ color: fg }}>{title}</Text> : null}
        {children ? <Text variant="small" color="ink" style={{ marginTop: title ? 2 : 0 }}>{children}</Text> : null}
        {action ? (
          <Pressable onPress={onAction} accessibilityRole="button" hitSlop={10} style={{ marginTop: space.sm, alignSelf: 'flex-start' }}>
            <Text variant="smallStrong" style={{ color: fg, textDecorationLine: 'underline' }}>{action}</Text>
          </Pressable>
        ) : null}
      </View>
    </View>
  );
}

export function EmptyState({ icon, title, body, action, onAction, style }) {
  return (
    <View style={[{ alignItems: 'center', paddingVertical: space.xxxl, paddingHorizontal: space.xl }, style]}>
      {icon ? <IconTile icon={icon} tone="field" size={64} style={{ marginBottom: space.lg }} /> : null}
      <Text variant="heading" align="center">{title}</Text>
      {body ? <Text color="inkSoft" align="center" style={{ marginTop: space.xs, maxWidth: 300 }}>{body}</Text> : null}
      {action ? <Button title={action} onPress={onAction} style={{ marginTop: space.xl, minWidth: 180 }} /> : null}
    </View>
  );
}

export function Skeleton({ height = 16, width = '100%', round = radius.md, style }) {
  const { ui } = useTheme();
  const reduceMotion = useReducedMotion();
  const opacity = useSharedValue(1);
  useEffect(() => {
    if (!reduceMotion) opacity.value = withRepeat(withTiming(0.45, { duration: 800 }), -1, true);
  }, [reduceMotion, opacity]);
  const animated = useAnimatedStyle(() => ({ opacity: opacity.value }), []);
  return <Animated.View style={[{ height, width, borderRadius: round, backgroundColor: ui.sunken }, animated, style]} />;
}

export function SkeletonList({ count = 4, height = 92 }) {
  return (
    <View accessibilityLabel="Loading" style={{ gap: space.md }}>
      {Array.from({ length: count }, (_, i) => <Skeleton key={i} height={height} round={radius.lg} />)}
    </View>
  );
}

/** A round initial, or the person's photo when `uri` is given and loads. */
export function Avatar({ name, size = 48, tone = 'field', uri, children }) {
  const { ui } = useTheme();
  const onField = tone === 'field';
  const [failed, setFailed] = useState(false);
  useEffect(() => setFailed(false), [uri]);
  return (
    <View
      style={{
        width: size,
        height: size,
        borderRadius: size / 2,
        overflow: 'hidden',
        backgroundColor: onField ? ui.field : ui.maize,
        alignItems: 'center',
        justifyContent: 'center',
      }}
    >
      <Text
        variant="figure"
        maxFontSizeMultiplier={1}
        style={{ color: onField ? ui.maize : ui.onMaize, fontSize: size * 0.44, lineHeight: size * 0.54 }}
      >
        {(name || 'A').trim().charAt(0).toUpperCase()}
      </Text>
      {uri && !failed ? (
        <Image
          source={{ uri }}
          onError={() => setFailed(true)}
          resizeMode="cover"
          accessibilityIgnoresInvertColors
          style={{ position: 'absolute', top: 0, left: 0, width: size, height: size }}
        />
      ) : null}
      {children}
    </View>
  );
}

export function Stat({ label, value, tone }) {
  return (
    <View style={{ flex: 1 }}>
      <Text variant="figure" color={tone || 'ink'} numberOfLines={1} adjustsFontSizeToFit>{value}</Text>
      <Text variant="label" color="inkSoft" style={{ marginTop: 2 }} numberOfLines={2}>{label}</Text>
    </View>
  );
}
