import React, { useState } from 'react';
import { CURRENCY } from '../../utils/format';
import { ActivityIndicator, View } from 'react-native';
import * as Location from 'expo-location';
import { LocateFixed, MapPin } from 'lucide-react-native';
import { useTheme } from '../../context/ThemeContext';
import { Button, Chip, Field, IconButton, Sheet, Text, space } from '../../components/ui';

export default function FilterModal({
  visible,
  onClose,
  criteria,
  setCriteria,
  categories = [],
  resultCount,
}) {

  const [isLocating, setIsLocating] = useState(false);

  // Auto-location when modal opens (only if location is empty)

  const getAutoLocation = async () => {
    setIsLocating(true);
    try {
      let { status } = await Location.requestForegroundPermissionsAsync();
      if (status !== 'granted') {
        setIsLocating(false);
        return;
      }

      let position = await Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.Balanced });
      let geocode = await Location.reverseGeocodeAsync({
        latitude: position.coords.latitude,
        longitude: position.coords.longitude
      });

      if (geocode.length > 0) {
        const place = geocode[0];
        const locationString = place.city || place.region || place.country || '';
        updateField('Location', locationString);
      }
    } catch (err) {
      console.log('Location detection failed:', err);
    } finally {
      setIsLocating(false);
    }
  };

  const updateField = (field, value) => {
    setCriteria(prev => ({ ...prev, [field]: value }));
  };

  const handleReset = () => {
    setCriteria({
      Location: '',
      Category: 'All',
      MinPrice: '',
      MaxPrice: ''
    });
  };

  const handleApply = () => {
    onClose(); // Changes are live (client-side filtering), just close the modal
  };

  const { ui } = useTheme();

  return (
    <Sheet
      visible={visible}
      onClose={onClose}
      title="Filter produce"
      footer={(
        <View style={{ flexDirection: 'row', gap: space.md }}>
          <Button title="Reset" variant="soft" onPress={handleReset} />
          <Button grow title={resultCount == null ? 'Show results' : `Show ${resultCount} ${resultCount === 1 ? 'product' : 'products'}`} onPress={handleApply} />
        </View>
      )}
    >
      <Text variant="smallStrong" style={{ marginBottom: space.sm }}>Category</Text>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: space.sm, marginBottom: space.xl }}>
        {categories.map((cat) => (
          <Chip key={cat} label={cat} selected={criteria.Category === cat} onPress={() => updateField('Category', cat)} />
        ))}
      </View>

      <Field
        label="Farm location"
        icon={MapPin}
        placeholder={isLocating ? 'Finding you' : 'State, town or farm name'}
        value={criteria.Location}
        onChangeText={(val) => updateField('Location', val)}
        editable={!isLocating}
        right={isLocating ? <ActivityIndicator color={ui.link} /> : (
          <IconButton icon={LocateFixed} label="Use my location" variant="ghost" size={40} onPress={getAutoLocation} style={{ marginRight: -8 }} />
        )}
      />

      <View style={{ flexDirection: 'row', gap: space.md }}>
        <Field label="Lowest price" prefix={CURRENCY} placeholder="0" keyboardType="numeric" value={criteria.MinPrice || ''} onChangeText={(val) => updateField('MinPrice', val)} style={{ flex: 1 }} />
        <Field label="Highest price" prefix={CURRENCY} placeholder="Any" keyboardType="numeric" value={criteria.MaxPrice || ''} onChangeText={(val) => updateField('MaxPrice', val)} style={{ flex: 1 }} />
      </View>
    </Sheet>
  );
}
