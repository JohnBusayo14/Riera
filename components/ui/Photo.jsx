import React, { useEffect, useState } from 'react';
import { Image, View } from 'react-native';
import { Image as ImageIcon } from 'lucide-react-native';
import { useTheme } from '../../context/ThemeContext';
import { radius } from '../../theme/tokens';
import { renderIcon } from './Button';

/** Remote image that shows an icon instead of an empty box when it is missing or fails. */
export function Photo({ uri, icon = ImageIcon, style, round = radius.md, iconSize = 26, label }) {
  const { ui } = useTheme();
  const [failed, setFailed] = useState(false);
  useEffect(() => setFailed(false), [uri]);
  return (
    <View style={[{ backgroundColor: ui.sunken, borderRadius: round, overflow: 'hidden', alignItems: 'center', justifyContent: 'center' }, style]}>
      {uri && !failed ? (
        <Image
          source={{ uri }}
          onError={() => setFailed(true)}
          resizeMode="cover"
          accessibilityLabel={label}
          style={{ width: '100%', height: '100%' }}
        />
      ) : renderIcon(icon, iconSize, ui.inkFaint)}
    </View>
  );
}
