import { Alert, Platform } from 'react-native';
import * as ImagePicker from 'expo-image-picker';

/** Opens the photo library. Resolves to the chosen image's uri, or null. */
export const pickImage = async ({ square = false, quality = 0.6 } = {}) => {
  const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();
  if (status !== 'granted') {
    Alert.alert('Photos are turned off', 'Allow photo access in your phone settings to upload pictures.');
    return null;
  }
  const result = await ImagePicker.launchImageLibraryAsync({
    mediaTypes: ['images'],
    allowsEditing: true,
    aspect: square ? [1, 1] : [4, 3],
    quality,
  });
  return result.canceled ? null : result.assets?.[0]?.uri || null;
};

/** Opens the camera. Resolves to the new photo's uri, or null. */
export const takePhoto = async ({ quality = 0.6 } = {}) => {
  const { status } = await ImagePicker.requestCameraPermissionsAsync();
  if (status !== 'granted') {
    Alert.alert('The camera is turned off', 'Allow camera access in your phone settings to take photos.');
    return null;
  }
  const result = await ImagePicker.launchCameraAsync({ mediaTypes: ['images'], allowsEditing: true, aspect: [4, 3], quality });
  return result.canceled ? null : result.assets?.[0]?.uri || null;
};

/** Shapes a local uri the way React Native's FormData expects a file. */
export const toUpload = (uri, name) => {
  const filename = name || uri.split('/').pop() || 'upload.jpg';
  const extension = (/\.(\w+)$/.exec(filename)?.[1] || 'jpg').toLowerCase();
  return {
    uri: Platform.OS === 'android' ? uri : uri.replace('file://', ''),
    name: filename,
    type: `image/${extension === 'jpg' ? 'jpeg' : extension}`,
  };
};
