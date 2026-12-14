import React, { useState } from 'react';
import { Pressable, View } from 'react-native';
import { Minus, Plus } from 'lucide-react-native';
import { useTheme } from '../../context/ThemeContext';
import { BRAND, Card, Notice, Screen, Text, space } from '../../components/ui';
import { openWhatsApp } from '../support';

const QUESTIONS = [
  {
    question: 'When does the seller get my money?',
    answer: `${BRAND.name} holds your payment when you buy. The seller is paid when you confirm that the goods arrived in the condition they promised. If you do not confirm or report a problem within 7 days of arrival, we pay the seller.`,
  },
  {
    question: 'How do I check the quality of produce?',
    answer: "Each product shows its grade and where it comes from. Look for the seller's Verified badge and read what other buyers said.",
  },
  {
    question: 'What if produce arrives spoiled?',
    answer: 'Report it within 24 hours of delivery. Open the order, choose to report a problem and describe the damage. Our team looks at it and refunds you if the seller is at fault.',
  },
  {
    question: 'Can I set up repeat orders for a season?',
    answer: 'Not in the app yet. Message our team on WhatsApp if you want to plan large or seasonal orders.',
  },
  {
    question: 'How is delivery priced?',
    answer: 'The farmer sets the delivery price when they accept your order. We suggest a fair price to them from the weight and the distance by road.',
  },
  {
    question: 'When do I pay for my order?',
    answer: 'After the farmer accepts it and sets the delivery price. You see the full total first, and you can cancel without paying. We hold your money until you tell us the goods were delivered.',
  },
];

export default function FAQScreen() {
  const { ui } = useTheme();
  const [openIndex, setOpenIndex] = useState(null);

  return (
    <Screen title="Common questions">
      <Card style={{ paddingVertical: space.xs }}>
        {QUESTIONS.map((item, i) => {
          const isOpen = openIndex === i;
          const Mark = isOpen ? Minus : Plus;
          return (
            <View key={item.question} style={{ borderTopWidth: i ? 1 : 0, borderTopColor: ui.line }}>
              <Pressable
                onPress={() => setOpenIndex(isOpen ? null : i)}
                accessibilityRole="button"
                accessibilityState={{ expanded: isOpen }}
                style={({ pressed }) => ({ flexDirection: 'row', alignItems: 'center', gap: space.md, minHeight: 60, paddingVertical: space.md, opacity: pressed ? 0.6 : 1 })}
              >
                <Text variant="bodyStrong" style={{ flex: 1 }}>{item.question}</Text>
                <Mark size={20} color={ui.link} />
              </Pressable>
              {isOpen ? <Text color="inkSoft" style={{ paddingBottom: space.lg, paddingRight: space.xxl }}>{item.answer}</Text> : null}
            </View>
          );
        })}
      </Card>
      <Notice tone="neutral" title="Did not find your answer?" action="Chat on WhatsApp" onAction={openWhatsApp} style={{ marginTop: space.xl }}>
        Our support team can help.
      </Notice>
    </Screen>
  );
}
