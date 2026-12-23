import React, { useEffect, useState } from 'react';
import Toast from 'react-native-toast-message';
import { getValidUri } from '../../utils/helpers';
import { pickImage } from '../../utils/pickImage';
import { Avatar, Row } from '../../components/ui';
import { fetchShopPhoto, saveShopPhoto } from './shopPhoto';

/** A settings row for the seller's shop photo: shows it, and changes it on tap. */
export default function ShopPhotoRow({ name }) {
  const [photo, setPhoto] = useState(null);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    let live = true;
    fetchShopPhoto().then((url) => { if (live) setPhoto(url); }).catch(() => {});
    return () => { live = false; };
  }, []);

  const change = async () => {
    if (saving) return;
    const uri = await pickImage({ square: true, quality: 0.7 });
    if (!uri) return;
    setSaving(true);
    try {
      setPhoto(await saveShopPhoto(uri));
      Toast.show({ type: 'success', text1: 'Shop photo saved', text2: 'Buyers see it on your shop.' });
    } catch (error) {
      Toast.show({ type: 'error', text1: "We couldn't save the photo", text2: error.response?.data?.message || 'Check your connection and try again.' });
    } finally {
      setSaving(false);
    }
  };

  return (
    <Row
      leading={<Avatar name={name} uri={getValidUri(photo)} size={42} />}
      title="Shop photo"
      subtitle={saving ? 'Saving your photo…' : photo ? 'Buyers see it beside your shop name. Tap to change it' : 'Add a photo of your shop or farm'}
      onPress={change}
    />
  );
}
