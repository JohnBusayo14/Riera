import React, { useEffect, useState } from 'react';
import { View } from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { useTheme } from '../context/ThemeContext';
import { BRAND, RoadProgress, Text, space } from '../components/ui';

/** One drive from the farm gate to the door, then the app opens. */
const SplashScreen = ({ onFinish }) => {
  const { ui } = useTheme();
  const [progress, setProgress] = useState(0);

  useEffect(() => {
    const start = setTimeout(() => setProgress(1), 250);
    const done = setTimeout(() => onFinish?.(), 1500);
    return () => {
      clearTimeout(start);
      clearTimeout(done);
    };
  }, []);

  return (
    <View style={{ flex: 1, backgroundColor: ui.field, justifyContent: 'center', padding: space.xxxl }}>
      <StatusBar style="light" />
      <Text variant="hero" color="onField" style={{ fontSize: 60, lineHeight: 62 }} maxFontSizeMultiplier={1}>{BRAND.name}</Text>
      <Text color="onFieldSoft" style={{ fontSize: 18, lineHeight: 25, marginTop: space.xs }}>{BRAND.tagline}</Text>
      <RoadProgress progress={progress} onField label="Starting the app" style={{ marginTop: space.xxxl }} />
    </View>
  );
};

export default SplashScreen;
