import React from 'react';
import { ActivityIndicator, Modal, View } from 'react-native';
import { X, AlertCircle, CheckCircle2, AlertTriangle, Info } from 'lucide-react-native';
import { useTheme } from '../context/ThemeContext';
import { Button, IconButton, IconTile, Text, radius, space } from './ui';

const TYPES = {
  success: { icon: CheckCircle2, tone: 'success' },
  error: { icon: AlertCircle, tone: 'danger' },
  warning: { icon: AlertTriangle, tone: 'warning' },
  info: { icon: Info, tone: 'info' },
};

/** App dialog. Buttons close it unless they set `autoClose: false`. */
export default function ProfessionalModal({
  visible,
  onClose,
  type = 'info', // 'success', 'error', 'warning', 'info'
  title,
  message,
  buttons = [],
  showCloseButton = true,
  loading = false,
}) {
  const { ui } = useTheme();
  const { icon, tone } = TYPES[type] || TYPES.info;
  // Long labels are cut off side by side, so they stack instead.
  const stacked = buttons.length > 2 || buttons.some((b) => (b.text || '').length > 13);

  return (
    <Modal visible={!!visible} transparent animationType="fade" onRequestClose={onClose} statusBarTranslucent>
      <View style={{ flex: 1, backgroundColor: ui.scrim, justifyContent: 'center', alignItems: 'center', padding: space.xl }}>
        <View
          accessibilityViewIsModal
          style={{ backgroundColor: ui.surface, borderRadius: radius.xl, padding: space.xl, width: '100%', maxWidth: 400 }}
        >
          <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start' }}>
            <IconTile icon={icon} tone={tone} size={52} />
            {showCloseButton && !loading ? (
              <IconButton icon={X} label="Close" variant="ghost" size={44} onPress={onClose} style={{ marginTop: -8, marginRight: -8 }} />
            ) : null}
          </View>
          {title ? <Text variant="title" style={{ marginTop: space.lg }} accessibilityRole="header">{title}</Text> : null}
          {message ? <Text color="inkSoft" style={{ marginTop: space.sm }}>{message}</Text> : null}
          {loading ? <ActivityIndicator size="large" color={ui.link} style={{ marginVertical: space.xxl }} /> : null}
          {!loading && buttons.length > 0 ? (
            <View style={{ flexDirection: stacked ? 'column-reverse' : 'row', gap: space.md, marginTop: space.xl }}>
              {buttons.map((button, index) => (
                <Button
                  key={index}
                  title={button.text}
                  variant={button.style === 'destructive' ? 'danger' : button.style === 'cancel' ? 'soft' : 'primary'}
                  loading={button.loading}
                  disabled={button.disabled}
                  grow={!stacked}
                  onPress={() => {
                    button.onPress?.();
                    if (button.autoClose !== false) onClose();
                  }}
                />
              ))}
            </View>
          ) : null}
        </View>
      </View>
    </Modal>
  );
}
