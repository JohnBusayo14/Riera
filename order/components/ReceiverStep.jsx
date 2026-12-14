import React, { useState } from 'react';
import { useNavigation } from '@react-navigation/native';
import { ArrowRight, Mail, MapPin, Phone, User } from 'lucide-react-native';
import { Button, Field, Text, space } from '../../components/ui';
import { PHONE_ERROR, PHONE_EXAMPLE, isNigerianPhone } from '../../utils/phone';
import StepScreen from './StepScreen';

// Brand Colors

export default function ReceiverStep({ form, setForm, onNext, onBack, isInternational = false, current = 2, total = 3 }) {

  const Navigation = useNavigation();

  const [Errors, SetErrors] = useState({});

  const HandleBack = () => onBack ? onBack() : Navigation.goBack();

  const ValidateForm = () => {
    let NewErrors = {};
    if (!form.receiverName || form.receiverName.trim().split(' ').length < 2) {
      NewErrors.receiverName = 'Enter a first name and a last name.';
    }
    if (isInternational) {
      if ((form.receiverPhone || '').replace(/\D/g, '').length < 10) NewErrors.receiverPhone = 'Enter the full number with the country code.';
    } else if (!isNigerianPhone(form.receiverPhone)) {
      NewErrors.receiverPhone = PHONE_ERROR;
    }
    if (isInternational && !/^\S+@\S+\.\S+$/.test((form.receiverEmail || '').trim())) {
      NewErrors.receiverEmail = 'Enter a valid email address.';
    }
    SetErrors(NewErrors);
    return Object.keys(NewErrors).length === 0;
  };

  const IsFormFilled = () => {
    const Basic = form.receiverName && form.receiverPhone;
    return isInternational ? (Basic && form.receiverEmail && form.receiverAddress) : Basic;
  };

  const Update = (Key) => (Value) => {
    setForm({ ...form, [Key]: Value });
    if (Errors[Key]) SetErrors({ ...Errors, [Key]: null });
  };

  return (
    <StepScreen
      title="Who receives it?"
      current={current}
      total={total}
      label="Receiver"
      onBack={HandleBack}
      footer={<Button title="Continue" iconRight={ArrowRight} disabled={!IsFormFilled()} onPress={() => ValidateForm() && onNext()} />}
    >
      <Text color="inkSoft" style={{ marginBottom: space.xl }}>
        The driver calls this person on arrival. Use the name on their ID.
      </Text>
      <Field label="Full name" icon={User} placeholder="First and last name" autoComplete="name" autoCapitalize="words" value={form.receiverName} onChangeText={Update('receiverName')} error={Errors.receiverName} />
      <Field label="Phone number" icon={Phone} placeholder={isInternational ? 'With the country code' : PHONE_EXAMPLE} keyboardType="phone-pad" autoComplete="tel" value={form.receiverPhone} onChangeText={Update('receiverPhone')} error={Errors.receiverPhone} />
      {isInternational ? (
        <>
          <Field label="Email" icon={Mail} placeholder="name@example.com" keyboardType="email-address" autoCapitalize="none" autoComplete="email" value={form.receiverEmail} onChangeText={Update('receiverEmail')} error={Errors.receiverEmail} />
          <Field label="Delivery address" icon={MapPin} multiline placeholder="Street, city, postal code" hint="Full address in the destination country" value={form.receiverAddress} onChangeText={Update('receiverAddress')} />
        </>
      ) : null}
    </StepScreen>
  );
}
