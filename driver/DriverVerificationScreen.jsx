import React, { useRef, useState } from 'react';
import { View } from 'react-native';
import {
  ArrowRight, Bike, Car, CheckCircle2, FileText, Home, IdCard, Landmark, Truck, User,
} from 'lucide-react-native';
import apiClient from '../services/apiClient';
import ProfessionalModal from '../components/ProfessionalModal';
import UploadTile from '../components/UploadTile';
import { pickImage, toUpload } from '../utils/pickImage';
import { Button, Choice, Field, FieldShell, IconTile, Notice, Screen, Segmented, Steps, Text, space } from '../components/ui';
import { vehicleLabel } from '../utils/vehicles';

const STEPS = ['About you', 'Your vehicle', 'Documents'];

const VEHICLE_OPTIONS = [
  { id: 'Motorbike', label: vehicleLabel('Motorbike'), desc: 'Quick city deliveries', icon: Bike },
  { id: 'Sedan', label: vehicleLabel('Sedan'), desc: 'Small parcels and boxes', icon: Car },
  { id: 'Bakkie', label: vehicleLabel('Bakkie'), desc: 'Up to 1 ton', icon: Truck },
  { id: 'Van', label: vehicleLabel('Van'), desc: 'Closed, medium loads', icon: Truck },
  { id: 'Truck_4T', label: vehicleLabel('Truck_4T'), desc: 'Heavy farm loads', icon: Truck },
  { id: 'Truck_8T', label: vehicleLabel('Truck_8T'), desc: 'Bulk transport', icon: Truck },
];

const GENDERS = [{ id: 'Male', label: 'Male' }, { id: 'Female', label: 'Female' }];

// `field` is the file name the API expects.
const DOCUMENTS = [
  { key: 'id', field: 'IdFile', file: 'id.jpg', label: 'NIN slip, national ID or passport', hint: 'All four corners showing', icon: IdCard },
  { key: 'license', field: 'LicenseFile', file: 'license.jpg', label: "Driver's licence", hint: 'Must still be valid', icon: FileText },
  { key: 'residence', field: 'AddressFile', file: 'residence.jpg', label: 'Proof of address', hint: 'A utility bill or bank statement', icon: Home },
  { key: 'bankProof', field: 'BankFile', file: 'bank.jpg', label: 'Bank confirmation letter', hint: 'So we can pay you', icon: Landmark },
];

export default function DriverVerificationScreen({ navigation }) {
  const scrollRef = useRef(null);
  const [step, setStep] = useState(1);
  const [submitting, setSubmitting] = useState(false);
  const [errors, setErrors] = useState({});
  const [problem, setProblem] = useState('');
  const [confirmLeave, setConfirmLeave] = useState(false);
  const [done, setDone] = useState(false);
  const [form, setForm] = useState({
    age: '', gender: '', vehicleType: '', address: '', profile: null, id: null, license: null, residence: null, bankProof: null,
  });

  const update = (key, value) => {
    setForm((prev) => ({ ...prev, [key]: value }));
    setErrors((prev) => ({ ...prev, [key]: undefined }));
  };

  const addPhoto = async (key) => {
    const uri = await pickImage({ square: key === 'profile', quality: 0.8 });
    if (uri) update(key, uri);
  };

  const validateStep = () => {
    const found = {};
    if (step === 1) {
      const age = parseInt(form.age, 10);
      if (!form.profile) found.profile = 'Add a photo of your face.';
      if (!age) found.age = 'Enter your age.';
      else if (age < 18) found.age = 'You must be 18 or older to drive.';
      else if (age > 100) found.age = 'Check your age.';
      if (!form.gender) found.gender = 'Choose one.';
      if (form.address.trim().length < 10) found.address = 'Enter your full address, with the area and city.';
    }
    if (step === 2 && !form.vehicleType) found.vehicleType = 'Choose what you drive.';
    if (step === 3) DOCUMENTS.forEach((d) => { if (!form[d.key]) found[d.key] = 'Add this photo.'; });
    setErrors(found);
    return !Object.keys(found).length;
  };

  const goTo = (next) => {
    setStep(next);
    setErrors({});
    setProblem('');
    scrollRef.current?.scrollTo({ y: 0, animated: false });
  };

  const handleComplete = async () => {
    setSubmitting(true);
    setProblem('');
    try {
      const data = new FormData();
      data.append('Age', form.age);
      data.append('Gender', form.gender);
      data.append('VehicleType', form.vehicleType);
      data.append('Address', form.address);
      data.append('ProfileFile', toUpload(form.profile, 'profile.jpg'));
      DOCUMENTS.forEach((d) => data.append(d.field, toUpload(form[d.key], d.file)));

      const response = await apiClient.post('/driver/verify', data, { headers: { 'Content-Type': 'multipart/form-data' } });
      if (response.data.success) setDone(true);
      else setProblem(response.data.message || "We couldn't send your documents. Please try again.");
    } catch (error) {
      setProblem(error.response?.data?.message || "We couldn't send your documents. Check your connection and try again.");
    } finally {
      setSubmitting(false);
    }
  };

  const handleNext = () => {
    if (!validateStep()) return;
    if (step < STEPS.length) goTo(step + 1);
    else handleComplete();
  };

  if (done) {
    return (
      <Screen
        header={null}
        contentStyle={{ justifyContent: 'center', alignItems: 'center' }}
        footer={<Button title="Done" onPress={() => navigation.goBack()} />}
      >
        <IconTile icon={CheckCircle2} tone="field" size={88} />
        <Text variant="display" align="center" accessibilityRole="header" style={{ marginTop: space.xl }}>Documents sent</Text>
        <Text color="inkSoft" align="center" style={{ marginTop: space.sm, maxWidth: 320 }}>
          We check them within 24 to 48 hours and send you a notification.
        </Text>
      </Screen>
    );
  }

  return (
    <Screen
      title="Driver verification"
      onBack={() => (step > 1 ? goTo(step - 1) : setConfirmLeave(true))}
      headerContent={<Steps current={step} total={STEPS.length} label={STEPS[step - 1]} style={{ marginTop: space.md }} />}
      scrollRef={scrollRef}
      footer={(
        <>
          {problem ? <Notice tone="danger" style={{ marginBottom: space.md, padding: space.md }}>{problem}</Notice> : null}
          <Button
            title={step === STEPS.length ? 'Send for checking' : 'Continue'}
            iconRight={step === STEPS.length ? undefined : ArrowRight}
            loading={submitting}
            onPress={handleNext}
          />
        </>
      )}
    >
      {step === 1 ? (
        <>
          <UploadTile label="Your photo" hint="Sellers see this when they choose a driver" icon={User} uri={form.profile} error={errors.profile} onPress={() => addPhoto('profile')} onClear={() => update('profile', null)} />
          <Field
            label="Age"
            placeholder="e.g. 34"
            keyboardType="number-pad"
            maxLength={3}
            value={form.age}
            error={errors.age}
            onChangeText={(v) => update('age', v.replace(/\D/g, ''))}
            style={{ marginTop: space.xl }}
          />
          <FieldShell label="Gender" error={errors.gender}>
            <Segmented options={GENDERS} value={form.gender} onChange={(v) => update('gender', v)} />
          </FieldShell>
          <Field
            label="Home address"
            placeholder="Street, area, city and state"
            multiline
            value={form.address}
            error={errors.address}
            onChangeText={(v) => update('address', v)}
          />
        </>
      ) : step === 2 ? (
        <View style={{ gap: space.md }}>
          <Text color="inkSoft">Sellers use this to match loads to you.</Text>
          {errors.vehicleType ? <Notice tone="danger">{errors.vehicleType}</Notice> : null}
          {VEHICLE_OPTIONS.map((v) => (
            <Choice key={v.id} icon={v.icon} title={v.label} subtitle={v.desc} selected={form.vehicleType === v.id} onPress={() => update('vehicleType', v.id)} />
          ))}
        </View>
      ) : (
        <View style={{ gap: space.md }}>
          <Text color="inkSoft">Take clear photos in good light.</Text>
          {DOCUMENTS.map((d) => (
            <UploadTile key={d.key} label={d.label} hint={d.hint} icon={d.icon} uri={form[d.key]} error={errors[d.key]} onPress={() => addPhoto(d.key)} onClear={() => update(d.key, null)} />
          ))}
        </View>
      )}

      <ProfessionalModal
        visible={confirmLeave}
        onClose={() => setConfirmLeave(false)}
        type="warning"
        title="Stop verification?"
        message="You will have to enter your details again."
        buttons={[
          { text: 'Keep going', style: 'cancel' },
          { text: 'Stop', style: 'destructive', onPress: () => navigation.goBack() },
        ]}
      />
    </Screen>
  );
}
