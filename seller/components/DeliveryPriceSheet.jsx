import React, { useEffect, useState } from 'react';
import { View } from 'react-native';
import { Bike, Camera, ImagePlus, Lightbulb, MapPinned } from 'lucide-react-native';
import { CURRENCY, money, moneyShort } from '../../utils/format';
import { getValidUri } from '../../utils/helpers';
import { pickImage, takePhoto } from '../../utils/pickImage';
import UploadTile from '../../components/UploadTile';
import { Button, Card, Field, KeyValue, Notice, Sheet, TearLine, Text, space } from '../../components/ui';

const MAX_PRICE = 5000000; // same limit as the API

const parse = (text) => {
  const clean = String(text).replace(/[\s,]/g, '');
  return /^\d+(\.\d{1,2})?$/.test(clean) ? Number(clean) : null;
};

/**
 * The farmer sets what delivery costs. That accepts the order and asks the buyer to pay.
 * `goods` is what the buyer pays for the goods, `current` the price already sent, `tip` the API's suggestion,
 * `address` the buyer's doorstep, so the farmer prices the real trip.
 * A photo of the actual goods is required: `photo` is the one already sent, and `onSend(price, newPhotoUri)`
 * gets a new one when the farmer took or chose it here.
 */
export default function DeliveryPriceSheet({ visible, onClose, goods, current, tip, address, photo, saving, onSend }) {
  const [text, setText] = useState('');
  const [error, setError] = useState(null);
  const [picked, setPicked] = useState(null);
  const [photoError, setPhotoError] = useState(null);

  // Only on opening, so a refresh of the page behind it keeps what they typed.
  useEffect(() => {
    if (!visible) return;
    setText(current == null ? '' : String(current));
    setError(null);
    setPicked(null);
    setPhotoError(null);
  }, [visible]);

  const addPhoto = async (from) => {
    const uri = await (from === 'camera' ? takePhoto({ quality: 0.7 }) : pickImage({ quality: 0.7 }));
    if (!uri) return;
    setPicked(uri);
    setPhotoError(null);
  };

  const price = parse(text);
  const suggested = Number(tip?.suggestedPrice) || 0;
  const changing = current != null;

  const submit = () => {
    const noPhoto = !picked && !photo;
    if (noPhoto) setPhotoError('Add a photo of the goods. The buyer sees it before paying.');
    if (price == null) { setError('Enter the price in numbers, or 0 for free delivery.'); return; }
    if (price > MAX_PRICE) { setError(`Enter ${moneyShort(MAX_PRICE)} or less.`); return; }
    if (noPhoto) return;
    onSend(price, picked);
  };

  return (
    <Sheet
      visible={visible}
      onClose={onClose}
      title={changing ? 'Change the delivery price' : 'Set the delivery price'}
      subtitle="The buyer sees this price and pays before you send anything."
      footer={<Button title={changing ? 'Send the new price' : 'Accept and ask for payment'} loading={saving} onPress={submit} />}
    >
      {address || tip?.address ? (
        <Notice tone="neutral" icon={MapPinned} title="Delivering to" style={{ marginBottom: space.lg }}>
          {address || tip.address}
        </Notice>
      ) : null}
      <View style={{ marginBottom: space.lg }}>
        <Text variant="smallStrong" style={{ marginBottom: 6 }}>Photo of the goods</Text>
        <UploadTile
          label={picked || photo ? 'Photo of the goods' : 'Add a photo of what you will send'}
          hint="The buyer sees it with the price, so they know what they are paying for."
          icon={ImagePlus}
          uri={picked || getValidUri(photo)}
          error={photoError}
          onPress={() => addPhoto('library')}
          onClear={picked ? () => setPicked(null) : undefined}
        />
        <View style={{ flexDirection: 'row', gap: space.sm, marginTop: space.sm }}>
          <Button title="Take a photo" icon={Camera} variant="soft" size="sm" onPress={() => addPhoto('camera')} style={{ flex: 1 }} />
          <Button title="Choose a photo" icon={ImagePlus} variant="ghost" size="sm" onPress={() => addPhoto('library')} style={{ flex: 1 }} />
        </View>
      </View>
      <Field
        label="Delivery price"
        prefix={CURRENCY}
        value={text}
        onChangeText={(value) => { setText(value); setError(null); }}
        error={error}
        hint="Enter 0 if delivery is free."
        keyboardType="decimal-pad"
        placeholder="5,000"
        maxLength={12}
      />
      <View style={{ gap: space.md }}>
        {suggested ? (
          <Notice tone="info" icon={Lightbulb} title={`We suggest ${moneyShort(suggested)}`} action="Use this price" onAction={() => { setText(String(suggested)); setError(null); }}>
            {`For ${[tip.distanceKm && `${tip.distanceKm} km by road`, Number(tip.weightKg) > 0 && `${tip.weightKg} kg`].filter(Boolean).join(' and ')}.`}
          </Notice>
        ) : null}
        {price === 0 ? (
          <Notice tone="warning" icon={Bike} title="You will bring the goods yourself">There is no fee to pay a driver with.</Notice>
        ) : null}
        <Card>
          <KeyValue label="Goods" value={money(goods)} />
          <KeyValue label="Delivery" value={price == null ? '–' : price === 0 ? 'Free' : money(price)} />
          <TearLine />
          <KeyValue strong label="The buyer pays" value={price == null ? '–' : money(goods + price)} />
        </Card>
      </View>
    </Sheet>
  );
}
