import React from 'react';
import { Pressable, View } from 'react-native';
import { Star } from 'lucide-react-native';
import { useTheme } from '../context/ThemeContext';
import { Field, Text, space } from './ui';

const WORDS = ['Tap a star', 'Poor', 'Fair', 'Good', 'Very good', 'Excellent'];

/** Five tappable stars with a word for the score, plus an optional comment. */
export default function RatingInput({ rating, onRating, review, onReview, reviewLabel = 'Comment (optional)', placeholder }) {
  const { ui } = useTheme();
  return (
    <View>
      <View accessibilityRole="radiogroup" style={{ flexDirection: 'row', justifyContent: 'center' }}>
        {[1, 2, 3, 4, 5].map((n) => (
          <Pressable
            key={n}
            onPress={() => onRating(n)}
            accessibilityRole="radio"
            accessibilityLabel={`${n} ${n === 1 ? 'star' : 'stars'}, ${WORDS[n]}`}
            accessibilityState={{ checked: rating === n }}
            style={({ pressed }) => ({ padding: 7, transform: [{ scale: pressed ? 0.9 : 1 }] })}
          >
            <Star size={42} color={n <= rating ? ui.warning : ui.inkFaint} fill={n <= rating ? ui.maize : 'transparent'} strokeWidth={1.6} />
          </Pressable>
        ))}
      </View>
      <Text variant="bodyStrong" align="center" color={rating ? 'ink' : 'inkSoft'} style={{ marginTop: space.xs, marginBottom: space.xl }}>{WORDS[rating]}</Text>
      <Field
        label={reviewLabel}
        multiline
        maxLength={500}
        hint={`${(review || '').length} of 500`}
        placeholder={placeholder}
        value={review}
        onChangeText={onReview}
      />
    </View>
  );
}
