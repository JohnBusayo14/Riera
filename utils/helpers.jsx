import { API_URL } from '@env';

/** Uploaded images can come back as a path on the API server. Returns a full URL, or null. */
export const getValidUri = (url) => {
  if (!url || typeof url !== 'string' || url.trim() === '') return null;

  const sanitizedUrl = url.replace(/\\/g, '/');
  if (/^(https?:|file:|content:|data:)/.test(sanitizedUrl)) return sanitizedUrl;
  return `${API_URL}${sanitizedUrl.startsWith('/') ? '' : '/'}${sanitizedUrl}`;
};
