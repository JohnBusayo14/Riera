import React, { createContext, useState, useContext, useEffect, useMemo } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { palettes, radius, shadow, space, type } from '../theme/tokens';

const ThemeContext = createContext();

export const ThemeProvider = ({ children }) => {
  const [isDark, setIsDark] = useState(false);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    const loadTheme = async () => {
      try {
        const saved = await AsyncStorage.getItem('theme');
        if (saved !== null) setIsDark(saved === 'dark');
      } catch (error) {
        console.log('Theme load error:', error);
      } finally {
        setIsLoading(false);
      }
    };
    loadTheme();
  }, []);

  const value = useMemo(() => {
    const ui = isDark ? palettes.dark : palettes.light;

    const toggleTheme = async () => {
      const next = !isDark;
      setIsDark(next);
      try {
        await AsyncStorage.setItem('theme', next ? 'dark' : 'light');
      } catch (error) {
        console.log('Theme save error:', error);
      }
    };

    return {
      isDark,
      toggleTheme,
      isLoading,
      /** Design tokens for the active theme. */
      ui,
      space,
      type,
      radius,
      shadow,
      /** PascalCase aliases kept for code that predates `ui`. */
      colors: {
        Primary: ui.primary,
        Background: ui.canvas,
        Surface: ui.surface,
        Border: ui.line,
        TextPrimary: ui.ink,
        TextSecondary: ui.inkSoft,
      },
    };
  }, [isDark, isLoading]);

  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>;
};

export const useTheme = () => {
  const context = useContext(ThemeContext);
  if (!context) throw new Error('useTheme must be used within ThemeProvider');
  return context;
};

export default ThemeContext;
