import apiClient from '../../services/apiClient';
import { toUpload } from '../../utils/pickImage';

/** The photo buyers see beside the shop's name, or null. Never the verification selfie, which stays private. */
export const fetchShopPhoto = async () => (await apiClient.get('/seller/shop-photo')).data?.url || null;

/** Saves a picked photo as the shop photo and returns its new address. */
export const saveShopPhoto = async (uri) => {
  const body = new FormData();
  body.append('photo', toUpload(uri));
  const { data } = await apiClient.post('/seller/shop-photo', body, { headers: { 'Content-Type': 'multipart/form-data' }, timeout: 90000 });
  return data?.url || null;
};
