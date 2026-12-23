import React from 'react';
import { View } from 'react-native';
import { ImagePlus, Link2, Plus, Trash2 } from 'lucide-react-native';
import { useTheme } from '../../context/ThemeContext';
import { CURRENCY, money } from '../../utils/format';
import { getValidUri } from '../../utils/helpers';
import { pickImage } from '../../utils/pickImage';
import UploadTile from '../../components/UploadTile';
import { isChosenPhoto } from './productPhotos';
import { Button, Card, Chip, Field, IconButton, Photo, Section, Text, space } from '../../components/ui';

const CATEGORIES = ['Grains & Beans', 'Kitchen', 'Fruits', 'Livestock', 'Tubers', 'Vegetables', 'Spices'];
export const PLATFORM_FEE = 0.05;

export const emptyProduct = () => ({
  label: '',
  description: '',
  category: 'Grains & Beans',
  imageUrls: [],
  gauges: [{ label: '', price: '', weight: '', stock: '' }],
});

const decimal = (text) => text.replace(',', '.').replace(/[^\d.]/g, '');
const whole = (text) => text.replace(/\D/g, '').slice(0, 7);

/** What the API stores for a typed quantity. */
export const stockOf = (gauge) => (String(gauge.stock ?? '').trim() === '' ? null : parseInt(gauge.stock, 10));
export const cleanUrls = (urls) => urls.map((u) => u.trim()).filter(Boolean);

export const MISSING_DETAILS = 'Some details are missing. Check the fields marked in red.';
export const hasErrors = (errors) => Object.values(errors).some(Boolean);

/** Returns an object of messages; empty when the product can be saved. */
export const validateProduct = (form) => {
  const errors = {};
  if (!form.label.trim()) errors.label = 'Give your product a name.';
  if (!cleanUrls(form.imageUrls).length) errors.image = 'Add at least one photo.';
  form.gauges.forEach((g, i) => {
    if (!g.label.trim() || !(parseFloat(g.price) > 0) || !(parseFloat(g.weight) > 0)) {
      errors[`gauge${i}`] = 'Fill in the size, price and weight.';
    } else if (stockOf(g) == null) {
      errors[`gauge${i}`] = 'Enter how many you have. Enter 0 if you have none right now.';
    } else if (stockOf(g) > 1000000) {
      errors[`gauge${i}`] = 'Enter 1,000,000 or less.';
    }
  });
  return errors;
};

/**
 * Fields shared by "Add product" and "Edit product". `addsFee` means the price
 * typed here is what the seller earns, and the platform fee goes on top.
 */
export default function ProductForm({ form, setForm, errors, setErrors, addsFee }) {
  const { ui } = useTheme();

  const update = (patch, errorKey) => {
    setForm((prev) => ({ ...prev, ...patch }));
    if (errorKey) setErrors((prev) => ({ ...prev, [errorKey]: undefined }));
  };
  const setImage = (index, value) => update({ imageUrls: form.imageUrls.map((u, i) => (i === index ? value : u)) }, 'image');
  const removeImage = (index) => update({ imageUrls: form.imageUrls.filter((_, i) => i !== index) });
  // An index past the end adds a photo
  const choosePhoto = async (index) => {
    const uri = await pickImage();
    if (!uri) return;
    setForm((prev) => {
      const imageUrls = [...prev.imageUrls];
      imageUrls[index] = uri;
      return { ...prev, imageUrls };
    });
    setErrors((prev) => ({ ...prev, image: undefined }));
  };
  const setGauge = (index, key, value) => update(
    { gauges: form.gauges.map((g, i) => (i === index ? { ...g, [key]: value } : g)) },
    `gauge${index}`,
  );
  const removeGauge = (index) => {
    update({ gauges: form.gauges.filter((_, i) => i !== index) });
    setErrors({});
  };

  return (
    <>
      <Card>
        <Field
          label="Product name"
          placeholder="e.g. Grade A white maize"
          value={form.label}
          error={errors.label}
          onChangeText={(v) => update({ label: v }, 'label')}
        />
        <Field
          label="Description"
          placeholder="Freshness, how it is packed, where it was grown"
          multiline
          value={form.description}
          onChangeText={(v) => update({ description: v })}
          style={{ marginBottom: 0 }}
        />
      </Card>

      <Section title="Category">
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: space.sm }}>
          {CATEGORIES.map((c) => <Chip key={c} label={c} selected={form.category === c} onPress={() => update({ category: c })} />)}
        </View>
      </Section>

      <Section title="Photos">
        <Card>
          {form.imageUrls.length ? null : (
            <UploadTile label="Choose a photo" hint="From your phone, taken in good light" icon={ImagePlus} error={errors.image} onPress={() => choosePhoto(0)} />
          )}
          <View style={{ gap: space.md }}>
            {form.imageUrls.map((url, index) => (isChosenPhoto(url) ? (
              <UploadTile
                key={index}
                label={index === 0 ? 'Main photo' : `Photo ${index + 1}`}
                uri={getValidUri(url)}
                onPress={() => choosePhoto(index)}
                onClear={() => removeImage(index)}
              />
            ) : (
              <View key={index} style={{ flexDirection: 'row', alignItems: 'flex-start', gap: space.sm }}>
                <Photo uri={getValidUri(url.trim())} style={{ width: 56, height: 56 }} />
                <Field
                  icon={Link2}
                  placeholder="Paste a photo link"
                  accessibilityLabel={`Photo link ${index + 1}`}
                  autoCapitalize="none"
                  autoCorrect={false}
                  keyboardType="url"
                  value={url}
                  error={index === 0 ? errors.image : undefined}
                  onChangeText={(v) => setImage(index, v)}
                  style={{ flex: 1, marginBottom: 0 }}
                />
                <IconButton icon={<Trash2 size={19} color={ui.inkSoft} />} label={`Remove photo ${index + 1}`} variant="ghost" size={44} onPress={() => removeImage(index)} style={{ marginTop: 6 }} />
              </View>
            )))}
          </View>
          <Text variant="small" color="inkSoft" style={{ marginVertical: space.md }}>The first photo is the one buyers see in the market.</Text>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: space.sm }}>
            {form.imageUrls.length ? <Button title="Add another photo" icon={Plus} variant="soft" size="sm" onPress={() => choosePhoto(form.imageUrls.length)} /> : null}
            <Button title="Paste a link" icon={Link2} variant="ghost" size="sm" onPress={() => update({ imageUrls: [...form.imageUrls, ''] })} />
          </View>
        </Card>
      </Section>

      <Section title="Sizes and prices">
        <View style={{ gap: space.md }}>
          {form.gauges.map((gauge, index) => {
            const price = parseFloat(gauge.price) || 0;
            const error = errors[`gauge${index}`];
            return (
              <Card key={index}>
                <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', minHeight: 32, marginBottom: space.sm }}>
                  <Text variant="bodyStrong">{`Size ${index + 1}`}</Text>
                  {form.gauges.length > 1 ? (
                    <IconButton icon={<Trash2 size={19} color={ui.inkSoft} />} label={`Remove size ${index + 1}`} variant="ghost" size={40} onPress={() => removeGauge(index)} style={{ marginRight: -8 }} />
                  ) : null}
                </View>
                <Field
                  label="What buyers get"
                  placeholder="e.g. 10 kg bag"
                  value={gauge.label}
                  onChangeText={(v) => setGauge(index, 'label', v)}
                  style={{ marginBottom: space.md }}
                />
                <View style={{ flexDirection: 'row', gap: space.md }}>
                  <Field
                    label={addsFee ? 'You earn' : 'Price'}
                    prefix={CURRENCY}
                    placeholder="0"
                    keyboardType="decimal-pad"
                    value={gauge.price}
                    onChangeText={(v) => setGauge(index, 'price', decimal(v))}
                    style={{ flex: 1, marginBottom: 0 }}
                  />
                  <Field
                    label="Weight"
                    placeholder="0"
                    keyboardType="decimal-pad"
                    value={gauge.weight}
                    onChangeText={(v) => setGauge(index, 'weight', decimal(v))}
                    right={<Text color="inkSoft">kg</Text>}
                    style={{ flex: 1, marginBottom: 0 }}
                  />
                </View>
                <Field
                  label="How many you have"
                  placeholder="e.g. 20"
                  keyboardType="number-pad"
                  value={String(gauge.stock ?? '')}
                  onChangeText={(v) => setGauge(index, 'stock', whole(v))}
                  right={<Text color="inkSoft">{gauge.label.trim() ? `× ${gauge.label.trim()}`.slice(0, 18) : 'in stock'}</Text>}
                  hint="Buyers see how many are left. It goes down as they buy."
                  style={{ marginTop: space.md, marginBottom: 0 }}
                />
                {error ? (
                  <Text variant="small" color="danger" style={{ marginTop: space.sm }} accessibilityLiveRegion="polite">{error}</Text>
                ) : addsFee && price > 0 ? (
                  <Text variant="small" color="inkSoft" style={{ marginTop: space.sm }}>
                    {`Buyers see ${money(price * (1 + PLATFORM_FEE))}, which includes our 5% fee.`}
                  </Text>
                ) : null}
              </Card>
            );
          })}
          <Button title="Add another size" icon={Plus} variant="secondary" onPress={() => update({ gauges: [...form.gauges, { label: '', price: '', weight: '', stock: '' }] })} />
        </View>
      </Section>
    </>
  );
}
