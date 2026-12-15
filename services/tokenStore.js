import * as SecureStore from 'expo-secure-store';
import AsyncStorage from '@react-native-async-storage/async-storage';

// The sign-in token opens the whole account, so it lives in the phone's secure storage
// (Keychain on iPhone, Keystore on Android), not in the plain app storage.
const KEY = 'agro_token';

export async function getToken() {
  try {
    const token = await SecureStore.getItemAsync(KEY);
    if (token) return token;
  } catch (error) {
    console.log('Could not read the sign-in token:', error?.message);
  }
  // Earlier versions kept it in plain storage. Move it over once.
  const old = await AsyncStorage.getItem(KEY);
  if (old) {
    try {
      await SecureStore.setItemAsync(KEY, old);
      await AsyncStorage.removeItem(KEY);
    } catch (error) {
      console.log('Could not move the sign-in token:', error?.message);
    }
  }
  return old;
}

export const saveToken = (token) => SecureStore.setItemAsync(KEY, token);

export async function clearToken() {
  await Promise.allSettled([SecureStore.deleteItemAsync(KEY), AsyncStorage.removeItem(KEY)]);
}
