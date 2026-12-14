import React from 'react';
import { View } from 'react-native';
import { BRAND, Card, RoadProgress, Screen, Section, Text, space } from '../../components/ui';

const STORY = [
  `${BRAND.name} was born from a simple vision: an Africa where no crop goes to waste and no farmer is left behind.`,
  'From the bustling markets of Lagos to the fertile fields of the Free State, we realized that technology could bridge the gap between supply and demand. What started as a logistics tool has evolved into a complete ecosystem of trade, trust, and transparency.',
  'Today, we are proud to support thousands of farmers, providing the tools they need to scale their businesses and feed the continent.',
];

export default function AboutCompanyScreen() {
  return (
    <Screen title="About us">
      <Card tone="field">
        <Text variant="hero" color="onField">{BRAND.name}</Text>
        <Text color="onFieldSoft">{BRAND.tagline}</Text>
        <RoadProgress onField progress={1} style={{ marginTop: space.xl }} />
      </Card>

      <Section title="Our mission">
        <Text color="inkSoft">
          To digitize the African agricultural value chain by providing a secure marketplace where farmers can trade directly with buyers. We are building the infrastructure to eliminate waste, stabilize food prices, and empower the next generation of agro-entrepreneurs.
        </Text>
      </Section>

      <Section title="Our story">
        <View style={{ gap: space.lg }}>
          {STORY.map((paragraph) => <Text key={paragraph} color="inkSoft">{paragraph}</Text>)}
        </View>
      </Section>
    </Screen>
  );
}
