import React, { useState } from 'react';
import { Platform, Pressable, View } from 'react-native';
import Toast from 'react-native-toast-message';
import { Camera, X } from 'lucide-react-native';
import * as ImagePicker from 'expo-image-picker';
import apiClient from '../services/apiClient';
import { useTheme } from '../context/ThemeContext';
import { Button, Field, IconButton, Photo, Screen, Section, Text, radius, space } from '../components/ui';

const DisputeScreen = ({ route, navigation }) => {
  const orderId = route.params?.orderId || route.params?.order?.id;
  const [reason, setReason] = useState('');
  const [description, setDescription] = useState('');
  const [images, setImages] = useState([]);
  const [loading, setLoading] = useState(false);

  const pickImage = async () => {
    let result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ['images'],
      allowsMultipleSelection: true,
      quality: 0.7,
    });

    if (!result.canceled) {
      setImages([...images, ...result.assets]);
    }
  };

  const removeImage = (index) => {
    setImages(images.filter((_, i) => i !== index));
  };

  const handleSubmit = async () => {
    if (!reason || !description) {
      Toast.show({ type: 'error', text1: 'Tell us what is wrong', text2: 'Fill in both boxes first.' });
      return;
    }

    setLoading(true);

    try {
      // 2. Prepare FormData
      const formData = new FormData();
      formData.append('Reason', reason);
      formData.append('Description', description);

      // 3. Attach files
      images.forEach((img, index) => {
        const fileName = img.uri.split('/').pop();
        const fileType = fileName.split('.').pop();

        formData.append('EvidenceFiles', {
          uri: Platform.OS === 'android' ? img.uri : img.uri.replace('file://', ''),
          name: fileName || `evidence_${index}.jpg`,
          type: `image/${fileType === 'jpg' ? 'jpeg' : fileType}`,
        });
      });

      // 4. Use apiClient
      // Note: Header 'Authorization' is usually handled automatically by your apiClient interceptor
      const response = await apiClient.post(
        `/customer/orders/${orderId}/dispute`,
        formData,
        {
          headers: {
            'Content-Type': 'multipart/form-data',
          },
        }
      );

      if (response.status === 200 || response.status === 201) {
        navigation.goBack();
        Toast.show({ type: 'success', text1: 'Report sent', text2: 'Our team will look into it.' });
      }
    } catch (error) {
      // 5. Improved error logging
      const errorMsg = error.response?.data?.message || "Check your internet connection and try again.";
      console.error("Dispute Submission Failed:", error.response?.data || error.message);
      Toast.show({ type: 'error', text1: "We couldn't send your report", text2: errorMsg });
    } finally {
      setLoading(false);
    }
  };

  const { ui } = useTheme();

  return (
    <Screen title="Report a problem" footer={<Button title="Send report" loading={loading} onPress={handleSubmit} />}>
      <Field label="What is wrong?" placeholder="For example, items were damaged" value={reason} onChangeText={setReason} />
      <Field label="Tell us more" multiline placeholder="What did you expect, and what arrived?" value={description} onChangeText={setDescription} />
      <Section title="Photos" style={{ marginTop: space.sm }}>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: space.md }}>
          <Pressable
            onPress={pickImage}
            accessibilityRole="button"
            accessibilityLabel="Add photos"
            style={{ width: 96, height: 96, borderRadius: radius.md, borderWidth: 2, borderStyle: 'dashed', borderColor: ui.line, alignItems: 'center', justifyContent: 'center', gap: 4 }}
          >
            <Camera size={24} color={ui.link} />
            <Text variant="label" color="link">Add</Text>
          </Pressable>
          {images.map((img, index) => (
            <View key={img.uri || index}>
              <Photo uri={img.uri} style={{ width: 96, height: 96 }} />
              <IconButton icon={X} label={`Remove photo ${index + 1}`} variant="secondary" size={34} onPress={() => removeImage(index)} style={{ position: 'absolute', top: -8, right: -8 }} />
            </View>
          ))}
        </View>
      </Section>
    </Screen>
  );
};

export default DisputeScreen;
