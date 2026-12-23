import React, { useState } from 'react';
import { Bike, Truck } from 'lucide-react-native';
import Toast from 'react-native-toast-message';
import apiClient from '../../services/apiClient';
import ProfessionalModal from '../../components/ProfessionalModal';
import { money, pick } from '../../utils/format';
import { PHONE_ERROR, PHONE_EXAMPLE, isNigerianPhone } from '../../utils/phone';
import { Button, Field, Row, RowGroup, Section, Sheet } from '../../components/ui';

/** What a seller can do with a paid delivery when no app driver takes it. */
export default function DeliveryFallback({ orderId, fee, onDone }) {
  const [asking, setAsking] = useState(null); // 'SELF' | 'OTHER'
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [errors, setErrors] = useState({});
  const [saving, setSaving] = useState(false);

  // We take nothing from delivery the farmer does or pays their own courier for.
  const earns = Number(fee) > 0 ? `You keep the whole delivery fee (${money(fee)})` : 'You keep the whole delivery fee';

  const save = async (body) => {
    setSaving(true);
    try {
      await apiClient.post(`/seller/orders/${orderId}/delivery`, body);
      setAsking(null);
      Toast.show({ type: 'success', text1: 'Delivery updated', text2: 'We have told the buyer.' });
      await onDone?.();
    } catch (error) {
      Toast.show({ type: 'error', text1: "We couldn't change the delivery", text2: pick(error.response?.data, 'message') || 'Check your connection and try again.' });
    } finally {
      setSaving(false);
    }
  };

  const saveOther = () => {
    const next = {
      name: name.trim().length < 2 ? 'Enter the rider or company name.' : null,
      phone: isNigerianPhone(phone) ? null : PHONE_ERROR,
    };
    setErrors(next);
    if (!next.name && !next.phone) save({ by: 'OTHER', name: name.trim(), phone });
  };

  return (
    <Section title="No driver? Deliver another way">
      <RowGroup>
        <Row icon={Bike} title="I'll deliver it myself" subtitle={earns} lines={2} onPress={() => setAsking('SELF')} />
        <Row icon={Truck} title="Use another driver or company" subtitle="You arrange and pay them" onPress={() => setAsking('OTHER')} />
      </RowGroup>

      <ProfessionalModal
        visible={asking === 'SELF'}
        onClose={() => setAsking(null)}
        type="info"
        title="Deliver it yourself?"
        message={`${earns} when the buyer confirms the goods. The buyer pays nothing extra and can still cancel until you send the order.`}
        buttons={[
          { text: 'Not now', style: 'cancel', disabled: saving },
          { text: "I'll deliver", loading: saving, autoClose: false, onPress: () => save({ by: 'SELF' }) },
        ]}
      />

      <Sheet
        visible={asking === 'OTHER'}
        onClose={() => setAsking(null)}
        title="Who will deliver?"
        subtitle={`The buyer sees these details. ${earns}, so pay your driver from it.`}
        footer={<Button title="Use this driver" loading={saving} onPress={saveOther} />}
      >
        <Field label="Rider or company name" value={name} onChangeText={setName} error={errors.name} maxLength={80} />
        <Field label="Their phone number" value={phone} onChangeText={setPhone} error={errors.phone} keyboardType="phone-pad" placeholder={PHONE_EXAMPLE} />
      </Sheet>
    </Section>
  );
}
