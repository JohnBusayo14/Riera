import React, { useState, useEffect } from 'react';
import { View } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { ArrowRight, Globe, MapPin, Warehouse } from 'lucide-react-native';
import AutocompleteInput from './AutocompleteInput';
import StepScreen from './StepScreen';
import apiClient from '../../services/apiClient';
import { Button, Choice, Skeleton, Text, space } from '../../components/ui';
import { pick } from '../../utils/format';

export default function RouteStep({ form, setForm, onNext, onBack, isInternational = false, current = 1, total = 3 }) {
  const navigation = useNavigation();

  const [hubs, setHubs] = useState([]);
  const [loadingHubs, setLoadingHubs] = useState(false);
  const [errors, setErrors] = useState({});
  const pickupValue = form.hub ?? form.pickup ?? '';

  useEffect(() => {
    if (isInternational) {
      loadHubs();
    }
  }, [isInternational]);

  const loadHubs = async () => {
    setLoadingHubs(true);
    try {
      const response = await apiClient.get('/Hub');
      if (response.data && Array.isArray(response.data)) {
        setHubs(response.data);
      }
    } catch (error) {
      console.error("Hub Fetch Error:", error);
      // Fallback for demo/offline purposes
      setHubs([]); // The pickup point can still be typed in.
    } finally {
      setLoadingHubs(false);
    }
  };

  /**
   * Validation Logic
   * Ensures the backend receives meaningful data for distance/price calculations.
   */
  const validateAndProceed = () => {
    let newErrors = {};
    const pickup = pickupValue.trim();
    const destination = isInternational ? form.destination?.trim() : form.dropoff?.trim();

    if (!pickup || pickup.length < 3) {
      newErrors.hub = 'Enter where we collect from.';
    }

    if (!destination || destination.length < 3) {
      newErrors.destination = 'Enter where it is going.';
    }

    if (Object.keys(newErrors).length > 0) {
      setErrors(newErrors);
      return;
    }

    setErrors({});
    onNext(); // Proceed to Contacts step
  };

  // Auto-clear error when user types
  const handleInputChange = (field, value) => {
    const errorKey = field === 'dropoff' ? 'destination' : field;
    if (errors[errorKey]) {
      setErrors(prev => ({ ...prev, [errorKey]: null }));
    }
    // The order is sent with `pickup`; some callers still read `hub`. Keep both.
    setForm({ ...form, [field]: value, ...(field === 'hub' ? { pickup: value } : null) });
  };

  const destinationValue = (isInternational ? form.destination : form.dropoff) || '';

  return (
    <StepScreen
      title={isInternational ? 'Plan the export' : 'Plan the trip'}
      current={current}
      total={total}
      label="Route"
      onBack={onBack || (() => navigation.goBack())}
      footer={<Button title="Continue" iconRight={ArrowRight} disabled={!pickupValue.trim() || !destinationValue.trim()} onPress={validateAndProceed} />}
    >
      <Text color="inkSoft" style={{ marginBottom: space.xl }}>
        {isInternational ? 'Choose where we collect from, then the city and country it is going to.' : 'Tell us where to collect and where to deliver. We use both to work out the price.'}
      </Text>

      <AutocompleteInput
        label="Collect from"
        icon={isInternational ? Warehouse : MapPin}
        placeholder={isInternational ? 'Hub or pickup address' : 'Farm or pickup address'}
        value={pickupValue}
        onChangeText={(t) => handleInputChange('hub', t)}
        error={errors.hub}
      />

      {loadingHubs ? <Skeleton height={64} style={{ marginBottom: space.lg }} /> : null}
      {isInternational && hubs.length > 0 ? (
        <View accessibilityRole="radiogroup" style={{ gap: space.sm, marginBottom: space.xl }}>
          <Text variant="smallStrong">Or pick a hub</Text>
          {hubs.map((hub) => (
            <Choice
              key={pick(hub, 'id')}
              icon={Warehouse}
              title={pick(hub, 'name')}
              subtitle={pick(hub, 'address')}
              selected={pickupValue === pick(hub, 'name')}
              onPress={() => handleInputChange('hub', pick(hub, 'name'))}
            />
          ))}
        </View>
      ) : null}

      <AutocompleteInput
        label="Deliver to"
        icon={isInternational ? Globe : MapPin}
        placeholder={isInternational ? 'City and country' : 'Delivery address'}
        value={destinationValue}
        isCountry={isInternational}
        onChangeText={(t) => handleInputChange(isInternational ? 'destination' : 'dropoff', t)}
        error={errors.destination}
      />
    </StepScreen>
  );
}
