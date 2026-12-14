import React from 'react';
import Animated, { FadeInRight } from 'react-native-reanimated';
import { Screen, Steps, space } from '../../components/ui';

/** One page of a multi-step form: back button, progress bar, content, pinned action. */
export default function StepScreen({ title, current, total, label, children, ...screen }) {
  return (
    <Screen
      title={title}
      headerContent={<Steps current={current} total={total} label={label} style={{ marginTop: space.md }} />}
      {...screen}
    >
      <Animated.View entering={FadeInRight.duration(220).withInitialValues({ opacity: 0, transform: [{ translateX: 24 }] })}>
        {children}
      </Animated.View>
    </Screen>
  );
}
