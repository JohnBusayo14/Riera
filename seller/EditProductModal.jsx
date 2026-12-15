import React, { useCallback, useEffect, useState } from 'react';
import { Modal, View } from 'react-native';
import { Eye, EyeOff, WifiOff } from 'lucide-react-native';
import { useAuth } from '../auth/AuthContext';
import apiClient from '../services/apiClient';
import { pick } from '../utils/format';
import { Button, Card, EmptyState, IconTile, Notice, Screen, SkeletonList, Text, Toggle, space } from '../components/ui';
import ProductForm, {
  MISSING_DETAILS, cleanUrls, emptyProduct, hasErrors, validateProduct,
} from './components/ProductForm';
import { sendPhotos } from './components/productPhotos';

const parseGauges = (product) => {
  if (product.gauges?.length) return product.gauges;
  try {
    return JSON.parse(product.gaugesJson || '[]');
  } catch {
    return [];
  }
};

const toForm = (product) => {
  const blank = emptyProduct();
  const gauges = parseGauges(product).map((g) => ({
    id: pick(g, 'id'),
    label: pick(g, 'label') || '',
    price: String(pick(g, 'price') ?? ''),
    weight: String(pick(g, 'weight') ?? ''),
  }));
  return {
    label: product.label || '',
    description: product.description || '',
    category: product.category || blank.category,
    isAvailable: product.isAvailable ?? true,
    imageUrls: product.imageUrls?.length ? product.imageUrls : blank.imageUrls,
    ratePerKm: product.localRatePerKg != null ? String(product.localRatePerKg) : blank.ratePerKm,
    gauges: gauges.length ? gauges : blank.gauges,
    // Not editable here, but the update replaces them, so they go back unchanged.
    place: { City: product.city || '', State: product.state || '', Latitude: product.latitude || 0, Longitude: product.longitude || 0 },
  };
};

const EditProductModal = ({ visible, onClose, productId, onUpdateSuccess }) => {
  const { currentUser } = useAuth();
  const sellerId = pick(currentUser, 'id');
  const [form, setForm] = useState(null);
  const [failed, setFailed] = useState(false);
  const [saving, setSaving] = useState(false);
  const [errors, setErrors] = useState({});
  const [problem, setProblem] = useState('');

  const fetchProduct = useCallback(async () => {
    setForm(null);
    setFailed(false);
    setErrors({});
    setProblem('');
    try {
      // The API has no "one product" route: this returns the seller's full listings.
      const { data } = await apiClient.get(`/Products/seller/${sellerId}`);
      const product = (Array.isArray(data) ? data : [data]).find((p) => p?.id === productId);
      if (!product) throw new Error('Product not in the seller listings');
      setForm(toForm(product));
    } catch (err) {
      console.error('Load product error:', err.message);
      setFailed(true);
    }
  }, [productId, sellerId]);

  useEffect(() => {
    if (visible && productId) fetchProduct();
  }, [visible, productId, fetchProduct]);

  const handleSave = async () => {
    const found = validateProduct(form);
    setErrors(found);
    setProblem('');
    if (Object.keys(found).length) return;

    setSaving(true);
    try {
      const images = await sendPhotos(cleanUrls(form.imageUrls), setForm);
      await apiClient.put(`/Products/seller/update/${productId}`, {
        Label: form.label.trim(),
        Description: form.description,
        Category: form.category,
        IsAvailable: form.isAvailable,
        ImageUrls: images,
        IsLocal: true,
        IsInternational: false,
        LocalRatePerKg: parseFloat(form.ratePerKm) || 0,
        ...form.place,
        Gauges: form.gauges.map((g) => ({
          ...(g.id ? { Id: g.id } : {}), // Keeps the size, so baskets and orders that use it stay valid.
          Label: g.label,
          Price: parseFloat(g.price) || 0,
          Weight: parseFloat(g.weight) || 0,
          ImageUrl: images[0],
        })),
      });
      onUpdateSuccess({ id: productId, isAvailable: form.isAvailable });
      onClose();
    } catch (err) {
      setProblem(err.response?.data?.message || "We couldn't save your changes. Check your connection and try again.");
    } finally {
      setSaving(false);
    }
  };

  const message = hasErrors(errors) ? MISSING_DETAILS : problem;

  return (
    <Modal visible={!!visible} animationType="slide" onRequestClose={onClose} statusBarTranslucent>
      <Screen
        title="Edit product"
        onBack={onClose}
        footer={form ? (
          <>
            {message ? <Notice tone="danger" style={{ marginBottom: space.md, padding: space.md }}>{message}</Notice> : null}
            <Button title="Save changes" loading={saving} onPress={handleSave} />
          </>
        ) : null}
      >
        {failed ? (
          <EmptyState icon={WifiOff} title="We couldn't open this product" body="Hidden products can't be edited yet. If it is live, check your connection." action="Try again" onAction={fetchProduct} />
        ) : !form ? (
          <SkeletonList count={4} height={120} />
        ) : (
          <>
            <Card style={{ flexDirection: 'row', alignItems: 'center', gap: space.md, marginBottom: space.md }}>
              <IconTile icon={form.isAvailable ? Eye : EyeOff} tone={form.isAvailable ? 'success' : 'neutral'} />
              <View style={{ flex: 1 }}>
                <Text variant="bodyStrong">{form.isAvailable ? 'Live in the market' : 'Hidden from buyers'}</Text>
                <Text variant="small" color="inkSoft">Turn off when you have no stock.</Text>
              </View>
              <Toggle label="Show in the market" value={form.isAvailable} onValueChange={(v) => setForm((p) => ({ ...p, isAvailable: v }))} />
            </Card>
            <ProductForm form={form} setForm={setForm} errors={errors} setErrors={setErrors} />
          </>
        )}
      </Screen>
    </Modal>
  );
};

export default EditProductModal;
