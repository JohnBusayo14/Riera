import React, { createContext, useContext, useState } from 'react';
import { StyleSheet, Text as RNText, TextInput as RNTextInput } from 'react-native';
import { useTheme } from '../../context/ThemeContext';
import { fontFamily, type } from '../../theme/tokens';

const Nested = createContext(false);

const familyFor = (weight) => {
  const w = weight === 'bold' ? 700 : Number(weight) || 400;
  if (w >= 700) return fontFamily[700];
  if (w >= 600) return fontFamily[600];
  if (w >= 500) return fontFamily[500];
  return fontFamily[400];
};

/** Swaps `fontWeight` for the matching font file; Android ignores it otherwise. */
const withFamily = (style, inherit) => {
  const { fontWeight, ...rest } = StyleSheet.flatten(style) || {};
  if (inherit && !fontWeight) return rest;
  if (rest.fontFamily && !fontWeight) return rest;
  return { ...rest, fontFamily: familyFor(fontWeight) };
};

/**
 * `variant` picks a type style from theme/tokens, `color` a token name.
 * A Text inside a Text inherits from its parent unless told otherwise.
 */
export function Text({ variant, color, align, style, children, ...props }) {
  const { ui } = useTheme();
  const nested = useContext(Nested);
  const base = {};
  if (color) base.color = ui[color] || color;
  else if (!nested) base.color = ui.ink;
  if (align) base.textAlign = align;
  return (
    <RNText
      maxFontSizeMultiplier={1.4}
      {...props}
      style={withFamily([!nested && !variant && type.body, variant && type[variant], base, style], nested && !variant)}
    >
      <Nested.Provider value>{children}</Nested.Provider>
    </RNText>
  );
}

export const TextInput = React.forwardRef(function TextInput({ style, ...props }, ref) {
  const { ui } = useTheme();
  return (
    <RNTextInput
      ref={ref}
      maxFontSizeMultiplier={1.3}
      placeholderTextColor={ui.inkFaint}
      selectionColor={ui.link}
      {...props}
      style={withFamily([{ color: ui.ink, fontSize: 16 }, style])}
    />
  );
});

/** Tracks focus for inputs that change their border when active. */
export const useFocus = ({ onFocus, onBlur } = {}) => {
  const [focused, setFocused] = useState(false);
  return {
    focused,
    handlers: {
      onFocus: (e) => { setFocused(true); onFocus?.(e); },
      onBlur: (e) => { setFocused(false); onBlur?.(e); },
    },
  };
};
