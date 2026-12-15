import React, { useState } from 'react';
import Toast from 'react-native-toast-message';
import { useAuth } from '../auth/AuthContext';
import apiClient from '../services/apiClient';
import { pick } from '../utils/format';
import { Button, Notice, Screen, space } from '../components/ui';
import ProductForm, {
  MISSING_DETAILS, PLATFORM_FEE, cleanUrls, emptyProduct, hasErrors, validateProduct,
} from './components/ProductForm';
import { sendPhotos } from './components/productPhotos';

const AddProduct = ({ navigation }) => {
  const { currentUser } = useAuth();
  const [form, setForm] = useState(emptyProduct);
  const [errors, setErrors] = useState({});
  const [problem, setProblem] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async () => {
    const found = validateProduct(form);
    setErrors(found);
    setProblem('');
    if (Object.keys(found).length) return;

    setLoading(true);
    try {
      const images = await sendPhotos(cleanUrls(form.imageUrls), setForm);
      await apiClient.post('/Products/seller/add', {
        Label: form.label.trim(),
        Description: form.description,
        Category: form.category,
        ImageUrls: images,
        IsLocal: true,
        IsInternational: false,
        LocalRatePerKg: parseFloat(form.ratePerKm) || 0,
        // Where the goods are collected, so buyers get a real distance.
        Latitude: pick(currentUser, 'latitude') || 0,
        Longitude: pick(currentUser, 'longitude') || 0,
        Gauges: form.gauges.map((g) => ({
          Label: g.label,
          // The platform fee goes on top, so the seller earns the price they typed.
          Price: (parseFloat(g.price) || 0) * (1 + PLATFORM_FEE),
          Weight: parseFloat(g.weight) || 0,
          ImageUrl: images[0],
        })),
      });
      Toast.show({ type: 'success', text1: 'Product listed', text2: `${form.label.trim()} is now in the market.` });
      navigation.goBack();
    } catch (error) {
      setProblem(error.response?.data?.message || error.response?.data?.Message || "We couldn't save your product. Check your connection and try again.");
    } finally {
      setLoading(false);
    }
  };

  const message = hasErrors(errors) ? MISSING_DETAILS : problem;

  return (
    <Screen
      title="Add a product"
      footer={(
        <>
          {message ? <Notice tone="danger" style={{ marginBottom: space.md, padding: space.md }}>{message}</Notice> : null}
          <Button title="List this product" loading={loading} onPress={handleSubmit} />
        </>
      )}
    >
      <ProductForm form={form} setForm={setForm} errors={errors} setErrors={setErrors} addsFee />
    </Screen>
  );
};

export default AddProduct;
