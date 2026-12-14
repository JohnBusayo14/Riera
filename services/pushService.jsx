import { Platform } from 'react-native';
import { isRunningInExpoGo } from 'expo';
import * as Device from 'expo-device';
import * as Notifications from 'expo-notifications';
import apiClient from './apiClient';

// The API sends to this channel by name (FcmService.cs). Android fixes a channel's sound
// the first time it is made, so use a new name to change the sound.
const CHANNEL = 'riera_alerts';

// The doorbell is built into the RieRa app (app.json). Expo Go does not have it and shows an error when asked for it.
export const ALERT_SOUND = isRunningInExpoGo() ? 'default' : 'doorbell.wav';

let prepared = null;

/** Makes the alert channel and asks for permission. Only asks once each time the app opens. */
export const prepareAlerts = () => {
  prepared = prepared || (async () => {
    try {
      if (Platform.OS === 'android') {
        await Notifications.setNotificationChannelAsync(CHANNEL, {
          name: 'Orders and payments',
          importance: Notifications.AndroidImportance.MAX,
          vibrationPattern: [0, 250, 250, 250],
          sound: ALERT_SOUND,
        });
      }
      await Notifications.requestPermissionsAsync();
    } catch (error) {
      console.log('Notification setup failed:', error?.message);
    }
  })();
  return prepared;
};

const saveToken = (token) => apiClient.post('/notifications/update-token', { fcmToken: token }, { _silent: true });

// The server sends through Firebase. An iPhone needs the Firebase app file before it can have such a token,
// and Expo Go cannot receive pushes at all: there the library throws an error.
const canRegister = () => Platform.OS === 'android' && Device.isDevice && !isRunningInExpoGo();

/** Links this phone to the signed-in person, so alerts arrive when the app is closed. */
export const registerPhone = async () => {
  if (!canRegister()) return;
  try {
    await prepareAlerts();
    const { granted } = await Notifications.getPermissionsAsync();
    if (!granted) return;
    const { data } = await Notifications.getDevicePushTokenAsync();
    await saveToken(data);
  } catch (error) {
    // It is tried again the next time the app opens.
    console.log('Could not register this phone for alerts:', error?.message);
  }
};

/** Android sometimes replaces the token. Returns a listener with remove(). */
export const onPhoneTokenChange = () => {
  if (!canRegister()) return { remove() {} };
  return Notifications.addPushTokenListener(({ data }) => { saveToken(data).catch(() => {}); });
};
