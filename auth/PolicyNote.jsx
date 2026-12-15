import React from 'react';
import { Pressable, View } from 'react-native';
import { Text } from '../components/ui';
import { openWebsite } from '../settings/support';

const Link = ({ title, path }) => (
  <Pressable
    onPress={() => openWebsite(path)}
    accessibilityRole="link"
    accessibilityHint="Opens in your browser"
    hitSlop={4}
    style={{ minHeight: 44, justifyContent: 'center', paddingHorizontal: 4 }}
  >
    <Text variant="smallStrong" color="link">{title}</Text>
  </Pressable>
);

/** "By signing in, you agree to..." with links to the terms and privacy policy on the website. */
export default function PolicyNote({ action, style }) {
  return (
    <View style={[{ alignItems: 'center' }, style]}>
      <Text variant="small" color="inkSoft" align="center">{`By ${action}, you agree to our`}</Text>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', alignItems: 'center' }}>
        <Link title="Terms of use" path="/terms" />
        <Text variant="small" color="inkSoft">and</Text>
        <Link title="Privacy policy" path="/privacy" />
      </View>
    </View>
  );
}
