import React from 'react';
import { ActivityIndicator, View } from 'react-native';
import { useTheme } from '../context/ThemeContext';

const LoadingScreen = () => {
  const { ui } = useTheme();
  return (
    <View accessibilityLabel="Loading" style={{ flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: ui.canvas }}>
      <ActivityIndicator size="large" color={ui.link} />
    </View>
  );
};

export default LoadingScreen;
