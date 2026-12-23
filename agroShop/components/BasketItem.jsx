import React from 'react';
import { View } from 'react-native';
import { Trash2 } from 'lucide-react-native';
import { useTheme } from '../../context/ThemeContext';
import { IconButton, KeyValue, Photo, Quantity, Text, space } from '../../components/ui';
import { money } from '../../utils/format';
import { getValidUri } from '../../utils/helpers';

export function BasketItem({ item, quantity, onQuantity, onRemove, divider }) {
  const { ui } = useTheme();
  const size = [item.gaugeLabel, item.weight ? `${item.weight} kg each` : null].filter(Boolean).join(', ');
  return (
    <View style={{ flexDirection: 'row', gap: space.md, paddingVertical: space.md, borderTopWidth: divider ? 1 : 0, borderTopColor: ui.line }}>
      <Photo uri={getValidUri(item.image)} style={{ width: 68, height: 68 }} />
      <View style={{ flex: 1 }}>
        <View style={{ flexDirection: 'row', gap: space.sm }}>
          <View style={{ flex: 1 }}>
            <Text variant="bodyStrong" numberOfLines={2}>{item.name}</Text>
            {size ? <Text variant="small" color="inkSoft">{size}</Text> : null}
          </View>
          <IconButton icon={<Trash2 size={19} color={ui.inkSoft} />} label={`Remove ${item.name}`} variant="ghost" size={40} onPress={onRemove} style={{ marginTop: -8, marginRight: -8 }} />
        </View>
        <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginTop: space.sm }}>
          <Quantity value={quantity} onChange={onQuantity} max={item.max ?? 999} />
          <Text variant="figure">{money(item.price * quantity)}</Text>
        </View>
      </View>
    </View>
  );
}

export function BasketSummary({ subtotal, weight }) {
  return (
    <View>
      <KeyValue label="Total weight" value={`${weight.toFixed(1)} kg`} />
      <KeyValue strong label="Subtotal" value={money(subtotal)} />
      <Text variant="small" color="inkSoft">Delivery is worked out in the next step.</Text>
    </View>
  );
}
