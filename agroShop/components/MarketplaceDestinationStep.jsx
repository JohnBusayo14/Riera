import React, { useState } from 'react';
import { Pressable, ScrollView, View } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { ArrowRight, Check, Home, Landmark, LocateFixed, Map as MapIcon, MapPin } from 'lucide-react-native';
import StepScreen from '../../order/components/StepScreen';
import { Button, Field, SelectField, Sheet, Text, space } from '../../components/ui';
import { useTheme } from '../../context/ThemeContext';
import { NIGERIAN_STATES } from '../../utils/nigeria';

/**
 * The buyer's doorstep, in parts the farmer can read: house and street, area or town, state, and a landmark.
 * The farmer sees the whole address before setting the delivery price, so a clear address gets a fair price.
 */
export default function MarketplaceDestinationStep({ Form, setForm, onNext, onBack, onRefreshLocation, locating }) {
  const navigation = useNavigation();
  const { ui } = useTheme();
  const [choosingState, setChoosingState] = useState(false);
  const [errors, setErrors] = useState({});

  // Typing changes the place, so the map position from the phone no longer fits it
  const set = (key) => (value) => {
    setForm((prev) => ({ ...prev, [key]: value, latitude: key === 'landmark' ? prev.latitude : null, longitude: key === 'landmark' ? prev.longitude : null }));
    setErrors((prev) => ({ ...prev, [key]: null }));
  };

  const next = () => {
    const found = {
      street: String(Form.street || '').trim().length < 3 ? 'Enter the house number and street.' : null,
      town: String(Form.town || '').trim().length < 2 ? 'Enter the area or town.' : null,
      state: Form.state ? null : 'Choose the state.',
    };
    setErrors(found);
    if (!found.street && !found.town && !found.state) onNext();
  };

  return (
    <StepScreen
      title="Where is your doorstep?"
      current={1}
      total={3}
      label="Address"
      onBack={onBack || (() => navigation.goBack())}
      footer={<Button title={locating ? 'Finding your location' : 'Continue'} iconRight={locating ? undefined : ArrowRight} disabled={locating} onPress={next} />}
    >
      <Text color="inkSoft" style={{ marginBottom: space.lg }}>
        Your order comes to your door. The farmer reads this address to set the delivery price, so add enough to find you.
      </Text>
      <Button
        title="Use my current location"
        icon={LocateFixed}
        variant="secondary"
        loading={locating}
        onPress={onRefreshLocation}
        style={{ marginBottom: space.xl }}
      />

      <Field
        label="House number and street"
        icon={Home}
        placeholder="12 Allen Avenue"
        autoCapitalize="words"
        value={Form.street || ''}
        onChangeText={set('street')}
        error={errors.street}
        maxLength={120}
      />
      <Field
        label="Area or town"
        icon={MapPin}
        placeholder="Ikeja"
        autoCapitalize="words"
        value={Form.town || ''}
        onChangeText={set('town')}
        error={errors.town}
        maxLength={80}
      />
      <SelectField
        label="State"
        icon={MapIcon}
        placeholder="Choose a state"
        value={Form.state ? (Form.state === 'FCT Abuja' ? 'FCT Abuja' : `${Form.state} State`) : ''}
        onPress={() => setChoosingState(true)}
        error={errors.state}
      />
      <Field
        label="Landmark or directions (optional)"
        icon={Landmark}
        placeholder="Opposite the filling station, blue gate"
        value={Form.landmark || ''}
        onChangeText={set('landmark')}
        hint="Helps the rider find your door."
        maxLength={120}
      />

      <Sheet visible={choosingState} onClose={() => setChoosingState(false)} title="Choose your state" scroll={false}>
        <ScrollView style={{ maxHeight: 480 }} keyboardShouldPersistTaps="handled">
          {NIGERIAN_STATES.map((state) => {
            const selected = Form.state === state;
            return (
              <Pressable
                key={state}
                onPress={() => { set('state')(state); setChoosingState(false); }}
                accessibilityRole="radio"
                accessibilityState={{ checked: selected }}
                style={({ pressed }) => ({
                  flexDirection: 'row', alignItems: 'center', minHeight: 48, paddingVertical: space.sm,
                  borderBottomWidth: 1, borderBottomColor: ui.line, opacity: pressed ? 0.6 : 1,
                })}
              >
                <Text variant={selected ? 'bodyStrong' : 'body'} style={{ flex: 1 }}>{state}</Text>
                {selected ? <View><Check size={19} color={ui.link} /></View> : null}
              </Pressable>
            );
          })}
        </ScrollView>
      </Sheet>
    </StepScreen>
  );
}
