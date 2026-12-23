import React from 'react';
import { KeyboardAvoidingView, Modal, Platform, Pressable, RefreshControl, ScrollView, View } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { StatusBar } from 'expo-status-bar';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { ArrowLeft, X } from 'lucide-react-native';
import { useTheme } from '../../context/ThemeContext';
import { radius, space } from '../../theme/tokens';
import { IconButton } from './Button';
import { Text } from './Text';

/** Content stops growing here so forms stay readable on tablets. */
export const MAX_WIDTH = 640;
export const column = { width: '100%', maxWidth: MAX_WIDTH, alignSelf: 'center' };
/** Same column for bars that put the gutter outside it, so edges line up with the content. */
export const barColumn = { ...column, maxWidth: MAX_WIDTH - 2 * space.gutter };

/**
 * Root tabs pass `root` for a large title with no back button. Pushed screens
 * get a back button that defaults to navigation.goBack().
 */
/** `leading` sits just before the title, such as a shop's photo. */
export function Header({ title, subtitle, root = false, onBack, right, leading, children }) {
  const navigation = useNavigation();
  const insets = useSafeAreaInsets();
  const { ui } = useTheme();
  return (
    <View style={{ paddingTop: insets.top + space.sm, paddingHorizontal: space.gutter, paddingBottom: space.md, backgroundColor: ui.canvas }}>
      <View style={barColumn}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.md, minHeight: 48 }}>
          {root ? null : (
            <IconButton icon={ArrowLeft} label="Go back" variant="secondary" size={44} onPress={onBack || (() => navigation.goBack())} />
          )}
          {leading}
          <View style={{ flex: 1 }}>
            <Text variant={root ? 'display' : 'heading'} accessibilityRole="header" numberOfLines={1}>{title}</Text>
            {subtitle ? <Text variant="small" color="inkSoft" numberOfLines={1}>{subtitle}</Text> : null}
          </View>
          {right}
        </View>
        {children}
      </View>
    </View>
  );
}

export function Footer({ children, style }) {
  const { ui } = useTheme();
  const insets = useSafeAreaInsets();
  return (
    <View
      style={[{
        backgroundColor: ui.surface,
        borderTopWidth: 1,
        borderTopColor: ui.line,
        paddingHorizontal: space.gutter,
        paddingTop: space.md,
        paddingBottom: Math.max(insets.bottom, space.md),
      }, style]}
    >
      <View style={barColumn}>{children}</View>
    </View>
  );
}

/**
 * Page frame: safe areas, header, scrolling, pull to refresh, keyboard and a
 * pinned footer. Pass `scroll={false}` when the child is its own list.
 */
export function Screen({
  title, subtitle, root, onBack, right, leading, headerContent, header,
  scroll = true, refreshing, onRefresh, footer, children, contentStyle, scrollRef, statusBar,
}) {
  const { ui, isDark } = useTheme();
  const insets = useSafeAreaInsets();
  const top = header !== undefined ? header : title ? (
    <Header title={title} subtitle={subtitle} root={root} onBack={onBack} right={right} leading={leading}>{headerContent}</Header>
  ) : null;

  return (
    <View style={{ flex: 1, backgroundColor: ui.canvas }}>
      <StatusBar style={statusBar || (isDark ? 'light' : 'dark')} />
      <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : 'height'}>
        {top}
        {scroll ? (
          <ScrollView
            ref={scrollRef}
            style={{ flex: 1 }}
            keyboardShouldPersistTaps="handled"
            showsVerticalScrollIndicator={false}
            refreshControl={onRefresh ? (
              <RefreshControl refreshing={!!refreshing} onRefresh={onRefresh} tintColor={ui.link} colors={[ui.primary]} />
            ) : undefined}
            contentContainerStyle={[
              column,
              {
                flexGrow: 1,
                paddingHorizontal: space.gutter,
                paddingTop: space.sm,
                paddingBottom: footer ? space.xl : insets.bottom + space.xxl,
              },
              contentStyle,
            ]}
          >
            {children}
          </ScrollView>
        ) : (
          <View style={[{ flex: 1 }, column, contentStyle]}>{children}</View>
        )}
        {footer ? <Footer>{footer}</Footer> : null}
      </KeyboardAvoidingView>
    </View>
  );
}

/** Bottom sheet. Tapping the scrim or the close button dismisses it. `scrollRef` reaches its scroll view. */
export function Sheet({ visible, onClose, title, subtitle, children, footer, scroll = true, dismissable = true, scrollRef }) {
  const { ui } = useTheme();
  const insets = useSafeAreaInsets();
  const padding = { paddingHorizontal: space.gutter, paddingBottom: footer ? space.lg : insets.bottom + space.xl };
  return (
    <Modal visible={!!visible} transparent animationType="slide" onRequestClose={onClose} statusBarTranslucent>
      <KeyboardAvoidingView style={{ flex: 1, justifyContent: 'flex-end' }} behavior={Platform.OS === 'ios' ? 'padding' : 'height'}>
        <Pressable
          onPress={dismissable ? onClose : undefined}
          accessibilityLabel="Close"
          style={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, backgroundColor: ui.scrim }}
        />
        <View
          accessibilityViewIsModal
          style={[column, {
            maxHeight: '90%',
            backgroundColor: ui.canvas,
            borderTopLeftRadius: radius.xl,
            borderTopRightRadius: radius.xl,
            overflow: 'hidden',
          }]}
        >
          <View
            style={{
              flexDirection: 'row',
              alignItems: 'center',
              gap: space.md,
              paddingLeft: space.gutter,
              paddingRight: space.md,
              paddingTop: space.md,
              paddingBottom: space.sm,
            }}
          >
            <View style={{ flex: 1 }}>
              {title ? <Text variant="title" accessibilityRole="header">{title}</Text> : null}
              {subtitle ? <Text variant="small" color="inkSoft">{subtitle}</Text> : null}
            </View>
            {dismissable ? <IconButton icon={X} label="Close" variant="ghost" size={44} onPress={onClose} /> : null}
          </View>
          {scroll ? (
            <ScrollView ref={scrollRef} style={{ flexShrink: 1 }} keyboardShouldPersistTaps="handled" contentContainerStyle={padding}>
              {children}
            </ScrollView>
          ) : (
            <View style={[{ flexShrink: 1 }, padding]}>{children}</View>
          )}
          {footer ? <Footer>{footer}</Footer> : null}
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
}
