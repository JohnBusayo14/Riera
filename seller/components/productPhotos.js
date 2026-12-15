import apiClient from '../../services/apiClient';
import { toUpload } from '../../utils/pickImage';

const isOnPhone = (uri) => /^(file|content|ph|blob|data):/.test(uri);

/** A picture the seller chose from their phone, rather than a link they pasted. */
export const isChosenPhoto = (uri) => isOnPhone(uri) || uri.startsWith('/uploads/');

/**
 * Sends the pictures that are still on the phone and resolves to the list to save with the product.
 * Each one sent is put back in the form, so trying again after a lost connection does not send it twice.
 */
export const sendPhotos = async (urls, setForm) => {
  const ready = [];
  for (const uri of urls) {
    if (!isOnPhone(uri)) {
      ready.push(uri);
      continue;
    }
    const body = new FormData();
    body.append('photo', toUpload(uri));
    const { data } = await apiClient.post('/products/seller/photo', body, {
      headers: { 'Content-Type': 'multipart/form-data' },
      timeout: 90000,
    });
    setForm((prev) => ({ ...prev, imageUrls: prev.imageUrls.map((u) => (u === uri ? data.url : u)) }));
    ready.push(data.url);
  }
  return ready;
};
