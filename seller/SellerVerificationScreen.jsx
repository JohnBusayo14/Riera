import React, { useCallback, useEffect, useState } from 'react';
import { View } from 'react-native';
import { BadgeCheck, Clock, IdCard, Lock, ShieldCheck, Store, User, XCircle } from 'lucide-react-native';
import apiClient from '../services/apiClient';
import UploadTile from '../components/UploadTile';
import { pickImage, toUpload } from '../utils/pickImage';
import { getValidUri } from '../utils/helpers';
import { fetchShopPhoto, saveShopPhoto } from './components/shopPhoto';
import { Button, Chip, EmptyState, Field, Notice, Screen, Section, SkeletonList, space } from '../components/ui';

// `id` is stored and shown to the admin who checks the documents.
const ID_TYPES = [
  { id: 'NIN', label: 'NIN', number: 'National Identification Number (NIN)', placeholder: '11 digits', numeric: true, maxLength: 11 },
  { id: 'Passport', label: 'Passport', number: 'Passport number', placeholder: 'As shown on the photo page', maxLength: 12 },
  { id: 'Driving License', label: "Driver's licence", number: 'Licence number', placeholder: 'As shown on the card', maxLength: 16 },
];

export default function SellerVerificationScreen({ navigation }) {
  const [loading, setLoading] = useState(false);
  const [statusLoading, setStatusLoading] = useState(true);
  const [verificationStatus, setVerificationStatus] = useState('None');
  const [adminNote, setAdminNote] = useState('');

  const [idType, setIdType] = useState('NIN');
  const [idNumber, setIdNumber] = useState('');
  const [photos, setPhotos] = useState({ shop: null, profile: null, front: null, back: null });
  // The shop photo already saved, if any. Buyers see it, so a seller can't be checked without one.
  const [savedShopPhoto, setSavedShopPhoto] = useState(null);
  const [errors, setErrors] = useState({});
  const [problem, setProblem] = useState('');

  const isPassport = idType === 'Passport';
  const isNin = idType === 'NIN';
  const document = ID_TYPES.find((t) => t.id === idType);
  const documentName = isNin ? 'NIN slip or ID card' : document.label;

  const chooseType = (id) => {
    setIdType(id);
    setIdNumber('');
    setErrors({});
  };

  const fetchStatus = useCallback(async () => {
    try {
      const response = await apiClient.get('/auth/seller-verification/status');
      setVerificationStatus(response.data.status || 'None');
      setAdminNote(response.data.adminNote || '');
    } catch (err) {
      console.error('Status fetch error:', err);
      setVerificationStatus('None');
    } finally {
      setStatusLoading(false);
    }
  }, []);

  useEffect(() => { fetchStatus(); }, [fetchStatus]);
  useEffect(() => { fetchShopPhoto().then(setSavedShopPhoto).catch(() => {}); }, []);

  const addPhoto = async (key) => {
    const uri = await pickImage({ square: key === 'profile' || key === 'shop', quality: key === 'shop' ? 0.7 : 0.5 });
    if (!uri) return;
    setPhotos((p) => ({ ...p, [key]: uri }));
    setErrors((e) => ({ ...e, [key]: undefined }));
  };

  const handleSubmit = async () => {
    const found = {};
    if (isNin && idNumber.length !== 11) found.idNumber = 'Enter all 11 digits of your NIN.';
    else if (!idNumber.trim()) found.idNumber = `Enter your ${isPassport ? 'passport' : 'licence'} number.`;
    if (!photos.shop && !savedShopPhoto) found.shop = 'Add a photo of your shop or farm.';
    if (!photos.profile) found.profile = 'Add a photo of your face.';
    if (!photos.front) found.front = `Add the ${isPassport ? 'photo page' : 'front'}.`;
    if (!isPassport && !isNin && !photos.back) found.back = 'Add the back.';
    setErrors(found);
    setProblem('');
    if (Object.keys(found).length) return;

    setLoading(true);
    try {
      // Saved first: we refuse to check a seller without one.
      if (photos.shop) {
        setSavedShopPhoto(await saveShopPhoto(photos.shop));
        setPhotos((p) => ({ ...p, shop: null }));
      }

      const data = new FormData();
      data.append('IdType', idType);
      data.append('IdNumber', idNumber.trim());
      data.append('ProfileImage', toUpload(photos.profile));
      data.append('IdFrontImage', toUpload(photos.front));
      if (!isPassport && photos.back) data.append('IdBackImage', toUpload(photos.back));

      await apiClient.post('/auth/seller-verification/submit', data, { headers: { 'Content-Type': 'multipart/form-data' } });
      setVerificationStatus('Pending');
    } catch (error) {
      console.error('Verification Error:', error.response?.data);
      const body = error.response?.data;
      setProblem(body?.errors
        ? Object.values(body.errors).flat().join('\n')
        : body?.Message || body?.message || "We couldn't send your documents. Check your connection and try again.");
    } finally {
      setLoading(false);
    }
  };

  if (statusLoading) return <Screen title="Verify your account"><SkeletonList count={4} height={90} /></Screen>;

  if (verificationStatus === 'Pending' || verificationStatus === 'Approved') {
    const approved = verificationStatus === 'Approved';
    return (
      <Screen title="Verify your account" contentStyle={{ justifyContent: 'center' }}>
        <EmptyState
          icon={approved ? BadgeCheck : Clock}
          title={approved ? "You're verified" : 'We are checking your documents'}
          body={approved ? 'Buyers see that your farm has been checked.' : 'We will send you a notification when it is done. You do not need to do anything else.'}
          action={approved ? 'Done' : 'Back to your farm'}
          onAction={() => navigation.goBack()}
        />
      </Screen>
    );
  }

  return (
    <Screen
      title="Verify your account"
      footer={(
        <>
          {problem ? <Notice tone="danger" style={{ marginBottom: space.md, padding: space.md }}>{problem}</Notice> : null}
          <Button title={verificationStatus === 'Rejected' ? 'Send again' : 'Send for checking'} loading={loading} onPress={handleSubmit} />
        </>
      )}
    >
      {verificationStatus === 'Rejected' ? (
        <Notice tone="danger" icon={XCircle} title="We couldn't approve your last documents">
          {adminNote || 'Make sure the photos are clear and the details match your ID, then send them again.'}
        </Notice>
      ) : (
        <Notice tone="success" icon={ShieldCheck} title="Why we ask">
          Buyers pay before they see the goods, so we check who every seller is.
        </Notice>
      )}

      <Section title="Your document">
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: space.sm, marginBottom: space.lg }}>
          {ID_TYPES.map((t) => <Chip key={t.id} label={t.label} selected={idType === t.id} onPress={() => chooseType(t.id)} />)}
        </View>
        <Field
          label={document.number}
          icon={IdCard}
          placeholder={document.placeholder}
          keyboardType={document.numeric ? 'number-pad' : 'default'}
          autoCapitalize="characters"
          maxLength={document.maxLength}
          value={idNumber}
          error={errors.idNumber}
          onChangeText={(v) => { setIdNumber(document.numeric ? v.replace(/\D/g, '') : v); setErrors((e) => ({ ...e, idNumber: undefined })); }}
          style={{ marginBottom: 0 }}
        />
      </Section>

      <Section title="Your shop">
        <UploadTile
          label="Shop photo"
          hint="Your stall, shop or farm. Buyers see it beside your shop name."
          icon={Store}
          uri={photos.shop || getValidUri(savedShopPhoto)}
          error={errors.shop}
          onPress={() => addPhoto('shop')}
          onClear={photos.shop ? () => setPhotos((p) => ({ ...p, shop: null })) : undefined}
        />
      </Section>

      <Section title="Photos for checking">
        <View style={{ gap: space.md }}>
          <UploadTile label="Your face" hint="Good light, no hat or sunglasses" icon={User} uri={photos.profile} error={errors.profile} onPress={() => addPhoto('profile')} onClear={() => setPhotos((p) => ({ ...p, profile: null }))} />
          <UploadTile label={isPassport ? 'Passport photo page' : `${documentName}, front`} hint="All four corners showing" icon={IdCard} uri={photos.front} error={errors.front} onPress={() => addPhoto('front')} onClear={() => setPhotos((p) => ({ ...p, front: null }))} />
          {!isPassport ? (
            <UploadTile label={`${documentName}, back`} hint={isNin ? 'Only if you have the card. A slip has no back.' : 'All four corners showing'} icon={IdCard} uri={photos.back} error={errors.back} onPress={() => addPhoto('back')} onClear={() => setPhotos((p) => ({ ...p, back: null }))} />
          ) : null}
        </View>
      </Section>

      <Notice icon={Lock} tone="neutral" style={{ marginTop: space.lg }}>Only our team sees your face photo and ID. Buyers see your shop photo.</Notice>
    </Screen>
  );
}
