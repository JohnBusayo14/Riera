import React, { useState } from 'react';
import { View } from 'react-native';
import { Info } from 'lucide-react-native';
import { Button, Choice, Field, Notice, Sheet, space } from './ui';

export default function DisputeModal({
  visible = false,
  onClose,
  onSubmit,
  hasDriver = true,
  loading = false,
}) {

  const [reason, setReason] = useState('');
  const [otherReason, setOtherReason] = useState('');
  const [description, setDescription] = useState('');

  const commonReasons = [
    ...(hasDriver ? [] : ['Nothing was delivered']),
    'Wrong items delivered',
    'Items damaged or defective',
    'Incomplete delivery',
    'Poor product quality',
    'Not as described',
    'Other issue',
  ];

  const handleSubmit = () => {
    onSubmit({
      reason: reason === 'Other issue' ? otherReason.trim() : reason,
      description,
    });
  };

  const handleClose = () => {
    // Reset form
    setReason('');
    setOtherReason('');
    setDescription('');
    onClose();
  };

  const ready = reason === 'Other issue' ? otherReason.trim().length > 0 : !!reason;

  return (
    <Sheet
      visible={visible}
      onClose={handleClose}
      title="What went wrong?"
      footer={<Button title="Send report" disabled={!ready} loading={loading} onPress={handleSubmit} />}
    >
      <Notice tone="info" icon={Info} style={{ marginBottom: space.lg }}>
        {hasDriver ? "The driver is still paid. The farmer's money is held until this is settled." : "Your money is held until this is settled."}
      </Notice>
      <View accessibilityRole="radiogroup" style={{ gap: space.sm, marginBottom: space.xl }}>
        {commonReasons.map((item) => (
          <Choice key={item} title={item} selected={reason === item} onPress={() => setReason(item)} />
        ))}
      </View>
      {reason === 'Other issue' ? (
        <Field label="In a few words" placeholder="For example, delivered to the wrong gate" value={otherReason} onChangeText={setOtherReason} />
      ) : null}
      <Field label="More detail (optional)" multiline placeholder="What did you expect, and what arrived?" value={description} onChangeText={setDescription} />
    </Sheet>
  );
}
