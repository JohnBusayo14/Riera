import React, { useState } from 'react';
import { useNavigation } from '@react-navigation/native';
import { ArrowRight, LocateFixed } from 'lucide-react-native';
import AutocompleteInput from '../../order/components/AutocompleteInput';
import StepScreen from '../../order/components/StepScreen';
import { Button, Text, space } from '../../components/ui';

// Brand Colors

export default function MarketplaceDestinationStep({ Form, setForm, onNext, onBack, onRefreshLocation }) {

  const Navigation = useNavigation();

  const [IsSpinning, SetIsSpinning] = useState(false);

  const CurrentAddress = Form?.dropoff || '';
  const IsFetching = CurrentAddress === 'Fetching location...';

  const HandleGpsPress = () => {
    SetIsSpinning(true);
    onRefreshLocation();
    setTimeout(() => SetIsSpinning(false), 2000);
  };

  return (
    <StepScreen
      title="Where is your doorstep?"
      current={1}
      total={3}
      label="Address"
      onBack={onBack || (() => Navigation.goBack())}
      footer={(
        <Button
          title={IsFetching ? 'Finding your location' : 'Continue'}
          iconRight={IsFetching ? undefined : ArrowRight}
          disabled={!CurrentAddress.trim() || IsFetching}
          onPress={onNext}
        />
      )}
    >
      <Text color="inkSoft" style={{ marginBottom: space.xl }}>Your order is delivered to your door. The farmer uses this address to set the delivery price.</Text>
      <AutocompleteInput
        label="Delivery address"
        placeholder={IsFetching ? 'Finding your location' : 'Street, area and town'}
        value={IsFetching ? '' : CurrentAddress}
        onChangeText={(v, place) => setForm({ ...Form, dropoff: v, latitude: place?.latitude ?? null, longitude: place?.longitude ?? null })}
      />
      <Button
        title="Use my current location"
        icon={LocateFixed}
        variant="secondary"
        loading={IsSpinning || IsFetching}
        onPress={HandleGpsPress}
      />
    </StepScreen>
  );
}
