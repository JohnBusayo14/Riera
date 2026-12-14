import React from 'react';
import { Pressable, View } from 'react-native';
import Toast from 'react-native-toast-message';
import * as ImagePicker from 'expo-image-picker';
import { ArrowRight, Beef, Camera, Carrot, FileText, Package, Plus, Trash2, Warehouse, Wheat } from 'lucide-react-native';
import { useNavigation } from '@react-navigation/native';
import { useTheme } from '../../context/ThemeContext';
import StepScreen from './StepScreen';
import { Button, Card, Chip, Choice, Field, IconButton, KeyValue, Photo, Section, Segmented, Text, radius, space } from '../../components/ui';
import { money } from '../../utils/format';

const CATEGORIES = [
  { id: 'Vegetables', label: 'Vegetables', icon: Carrot },
  { id: 'Grains', label: 'Grains', icon: Wheat },
  { id: 'Livestock', label: 'Livestock', icon: Beef },
  { id: 'Tubers', label: 'Tubers', icon: Warehouse },
  { id: 'Commercial', label: 'Commercial', icon: Package },
  { id: 'Documents', label: 'Documents', icon: FileText },
  { id: 'Others', label: 'Something else', icon: Plus },
];

const CONTAINER_SIZES = [
  { id: '20ft', label: '20 ft' },
  { id: '40ft', label: '40 ft' },
  { id: 'LCL', label: 'Shared' },
];

const LOCAL_SIZES = [
  { id: 'S', label: 'Small' },
  { id: 'M', label: 'Medium' },
  { id: 'L', label: 'Large' },
];

const INCOTERMS = [
  { id: 'FOB', desc: 'You pay until it is loaded on the ship' },
  { id: 'CIF', desc: 'You pay cost, insurance and freight' },
  { id: 'EXW', desc: 'Buyer collects from you and pays the rest' },
  { id: 'DDP', desc: 'You pay everything, duties included' },
];

export default function CargoStep({ form, setForm, onNext, onBack, isInternational = false, cartData = null, current = 3, total = 4 }) {
  const { ui } = useTheme();
  const navigation = useNavigation();
  const isFromShop = !!cartData;
  const sizes = isInternational ? CONTAINER_SIZES : LOCAL_SIZES;

  const pickImage = async () => {
    const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (status !== 'granted') {
      Toast.show({ type: 'error', text1: 'Photos are turned off', text2: 'Allow photo access in your phone settings to add a picture.' });
      return;
    }

    let result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ['images'],
      allowsEditing: true,
      aspect: [4, 3],
      quality: 0.7,
      base64: true,
    });

    if (!result.canceled) {
      const asset = result.assets[0];
      setForm({
        ...form,
        cargoImage: asset.uri,
        cargoImageBase64: asset.base64
      });
    }
  };

  const toggleDetail = (item) => {
    const currentDetails = Array.isArray(form.details) ? form.details : [];
    setForm({
      ...form,
      details: currentDetails.includes(item)
        ? currentDetails.filter(d => d !== item)
        : [...currentDetails, item]
    });
  };

  const set = (key) => (value) => setForm({ ...form, [key]: value });
  // Incoterms arrive either as a code or as "FOB (Free On Board)".
  const isTerm = (id) => String(form.incoterm || '').startsWith(id);

  return (
    <StepScreen
      title={isFromShop ? 'Your market items' : 'What are you sending?'}
      current={current}
      total={total}
      label="Cargo"
      onBack={onBack || (() => navigation.goBack())}
      footer={<Button title="Get my quote" iconRight={ArrowRight} disabled={!form.weight || (isInternational && !form.hsCode)} onPress={onNext} />}
    >
      {isFromShop ? (
        <Card>
          {cartData.items.map((item, idx) => {
            const count = item.quantity || item.qty || 1;
            return <KeyValue key={idx} label={`${count} x ${item.name}`} value={money(item.price * count)} />;
          })}
          <KeyValue strong label="Goods value" value={money(cartData.goodsPrice ?? cartData.subtotal)} />
        </Card>
      ) : (
        <>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: space.sm }}>
            {CATEGORIES.map((cat) => (
              <Chip key={cat.id} label={cat.label} icon={cat.icon} selected={form.produce === cat.id} onPress={() => set('produce')(cat.id)} />
            ))}
          </View>
          {form.produce === 'Others' ? (
            <Field label="What is it?" placeholder="For example, seed or fertiliser" value={form.otherSpecify} onChangeText={set('otherSpecify')} style={{ marginTop: space.lg, marginBottom: 0 }} />
          ) : null}
        </>
      )}

      <Section title="Weight and size">
        <View style={{ flexDirection: 'row', gap: space.md }}>
          <Field label="Weight" placeholder="0" right={<Text color="inkSoft">kg</Text>} keyboardType="numeric" value={form.weight} onChangeText={set('weight')} style={{ flex: 1 }} />
          {isInternational ? (
            <Field label="Volume" placeholder="0" right={<Text color="inkSoft">m³</Text>} keyboardType="numeric" value={form.volume} onChangeText={set('volume')} style={{ flex: 1 }} />
          ) : !isFromShop ? (
            <Field label="How many" placeholder="5 bags" value={form.qty} onChangeText={set('qty')} style={{ flex: 1 }} />
          ) : null}
        </View>
        <Text variant="smallStrong" style={{ marginBottom: 6 }}>{isInternational ? 'Container' : 'Package size'}</Text>
        <Segmented options={sizes} value={form.boxSize} onChange={set('boxSize')} />
      </Section>

      {isInternational ? (
        <Section title="Export details">
          <Field
            label="HS code"
            placeholder="0714.90"
            hint="The customs code for your goods. Your freight agent can confirm it."
            value={form.hsCode}
            onChangeText={set('hsCode')}
          />
          <Text variant="smallStrong" style={{ marginBottom: 6 }}>Who pays for what (Incoterm)</Text>
          <View accessibilityRole="radiogroup" style={{ gap: space.sm }}>
            {INCOTERMS.map((term) => (
              <Choice key={term.id} title={term.id} subtitle={term.desc} selected={isTerm(term.id)} onPress={() => set('incoterm')(term.id)} />
            ))}
          </View>
        </Section>
      ) : null}

      <Section title="Special handling">
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: space.sm }}>
          {[['Fragile', 'Fragile'], ['Cold Chain', 'Keep cold'], ['Insurance', 'Insure it']].map(([id, label]) => (
            <Chip key={id} label={label} selected={(form.details || []).includes(id)} onPress={() => toggleDetail(id)} />
          ))}
        </View>
      </Section>

      <Section title="Photo (optional)">
        {form.cargoImage ? (
          <View>
            <Photo uri={form.cargoImage} label="Your cargo" style={{ height: 180 }} />
            <IconButton
              icon={Trash2}
              label="Remove photo"
              variant="secondary"
              onPress={() => setForm({ ...form, cargoImage: null, cargoImageBase64: null })}
              style={{ position: 'absolute', top: space.sm, right: space.sm }}
            />
          </View>
        ) : (
          <Pressable
            onPress={pickImage}
            accessibilityRole="button"
            accessibilityLabel="Add a photo of your cargo"
            style={({ pressed }) => ({
              height: 108,
              borderRadius: radius.md,
              borderWidth: 2,
              borderStyle: 'dashed',
              borderColor: ui.line,
              alignItems: 'center',
              justifyContent: 'center',
              gap: space.sm,
              opacity: pressed ? 0.6 : 1,
            })}
          >
            <Camera size={24} color={ui.link} />
            <Text variant="smallStrong" color="link">Add a photo for the driver</Text>
          </Pressable>
        )}
      </Section>
    </StepScreen>
  );
}
