import React, { useCallback, useMemo, useState } from 'react';
import { FlatList, Pressable, RefreshControl, View } from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Toast from 'react-native-toast-message';
import { PackagePlus, Plus, SearchX, Trash2, WifiOff } from 'lucide-react-native';
import { useTheme } from '../context/ThemeContext';
import apiClient from '../services/apiClient';
import ProfessionalModal from '../components/ProfessionalModal';
import { money } from '../utils/format';
import { getValidUri } from '../utils/helpers';
import {
  Button, Card, ChipRow, EmptyState, IconButton, Photo, Pill, Screen, SearchField, SkeletonList, Text, space,
} from '../components/ui';
import EditProductModal from './EditProductModal';

/** "NGN 1,200.00 - 3,400.00" from the API becomes "₦1,200.00 to ₦3,400.00". */
const priceLabel = (product) => {
  const prices = (String(product.priceRange || '').replace(/,/g, '').match(/\d+(\.\d+)?/g) || []).map(Number);
  if (!prices.length) return product.price ? money(product.price) : 'No price yet';
  const [low, high = low] = prices;
  return low === high ? money(low) : `${money(low)} to ${money(high)}`;
};

/** "12 left", "Sold out", or a nudge when the seller never said how many they have. */
const leftLabel = (left) => (left == null ? 'Add how many' : left === 0 ? 'Sold out' : `${left} left`);

/** One line per size, so a seller sees at a glance what is running out. */
function Remaining({ sizes }) {
  if (!sizes?.length) return null;
  return (
    <View style={{ marginTop: space.xs, gap: 2 }}>
      {sizes.slice(0, 3).map((s, i) => {
        const left = s.left ?? s.Left ?? null;
        return (
          <Text key={i} variant="small" color={left === 0 ? 'danger' : left == null ? 'inkFaint' : 'inkSoft'} numberOfLines={1}>
            {sizes.length > 1 ? `${s.label || s.Label}: ` : ''}
            <Text variant="smallStrong" color={left === 0 ? 'danger' : left == null ? 'inkFaint' : 'ink'}>{leftLabel(left)}</Text>
          </Text>
        );
      })}
      {sizes.length > 3 ? <Text variant="small" color="inkFaint">{`and ${sizes.length - 3} more sizes`}</Text> : null}
    </View>
  );
}

// The API sends a placeholder address when a product has no photo.
const thumbnail = (product) => (/placeholder/.test(product.thumbnail || '') ? null : getValidUri(product.thumbnail || product.imageUrl));

const Inventory = ({ navigation }) => {
  const { ui } = useTheme();
  const insets = useSafeAreaInsets();
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [failed, setFailed] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [filter, setFilter] = useState('All');
  const [editingId, setEditingId] = useState(null);
  const [toRemove, setToRemove] = useState(null);
  const [removing, setRemoving] = useState(false);

  const fetchInventory = useCallback(async () => {
    try {
      const response = await apiClient.get('/Products/seller/my-products');
      const list = Array.isArray(response.data) ? response.data : [];
      setProducts(list);
      setFailed(false);
      return list;
    } catch (err) {
      console.error('Fetch error:', err);
      setFailed(true);
      return [];
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useFocusEffect(useCallback(() => { fetchInventory(); }, [fetchInventory]));

  const filters = useMemo(() => {
    const categories = [...new Set(products.map((p) => p.category).filter(Boolean))].sort();
    return ['All', ...(products.some((p) => p.isAvailable === false) ? ['Live', 'Hidden'] : []), ...categories];
  }, [products]);

  const filtered = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();
    return products.filter((p) => {
      const matchesFilter = filter === 'All'
        || (filter === 'Live' ? p.isAvailable !== false : filter === 'Hidden' ? p.isAvailable === false : p.category === filter);
      return matchesFilter && (!query || `${p.label} ${p.category}`.toLowerCase().includes(query));
    });
  }, [searchQuery, filter, products]);

  const onSaved = async (change) => {
    const list = await fetchInventory();
    const now = list.find((p) => p.id === change.id);
    // Say so if the server kept the old visibility instead of the one chosen.
    const ignored = now && now.isAvailable != null && now.isAvailable !== change.isAvailable;
    Toast.show(ignored
      ? { type: 'info', text1: 'Details saved', text2: `This product is still ${now.isAvailable ? 'live in the market' : 'hidden'}.` }
      : { type: 'success', text1: 'Changes saved' });
  };

  const handleDelete = async () => {
    setRemoving(true);
    try {
      await apiClient.delete(`/Products/seller/delete/${toRemove.id}`);
      setProducts((prev) => prev.filter((p) => p.id !== toRemove.id));
      Toast.show({ type: 'success', text1: `${toRemove.label} removed` });
    } catch (err) {
      Toast.show({ type: 'error', text1: "We couldn't remove it", text2: 'Products with open orders have to stay until the orders are done.' });
    } finally {
      setRemoving(false);
      setToRemove(null);
    }
  };

  const renderProduct = ({ item }) => {
    const sizes = item.stockCount ?? item.gauges?.length;
    return (
      <Card padded={false} style={{ flexDirection: 'row', alignItems: 'center', paddingRight: space.sm }}>
        <Pressable
          onPress={() => setEditingId(item.id)}
          accessibilityRole="button"
          accessibilityLabel={`Edit ${item.label}`}
          style={({ pressed }) => ({ flex: 1, flexDirection: 'row', alignItems: 'center', gap: space.md, padding: space.md, opacity: pressed ? 0.7 : 1 })}
        >
          <Photo uri={thumbnail(item)} style={{ width: 76, height: 76 }} />
          <View style={{ flex: 1 }}>
            <Text variant="bodyStrong" numberOfLines={2}>{item.label}</Text>
            <Text variant="small" color="inkSoft" numberOfLines={1}>
              {[item.category, sizes != null && `${sizes} ${sizes === 1 ? 'size' : 'sizes'}`].filter(Boolean).join(' · ')}
            </Text>
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: space.sm, marginTop: space.xs }}>
              <Text variant="bodyStrong" color="link">{priceLabel(item)}</Text>
              {item.isAvailable === false ? <Pill label="Hidden" /> : null}
            </View>
            <Remaining sizes={item.sizes} />
          </View>
        </Pressable>
        <IconButton icon={<Trash2 size={19} color={ui.inkSoft} />} label={`Remove ${item.label}`} variant="ghost" size={44} onPress={() => setToRemove(item)} />
      </Card>
    );
  };

  const addProduct = () => navigation.navigate('AddProduct');
  const searching = !!searchQuery.trim() || filter !== 'All';

  return (
    <Screen
      title="Your products"
      subtitle={loading ? undefined : `${products.length} listed`}
      right={<Button title="Add" icon={Plus} variant="accent" size="sm" onPress={addProduct} />}
      headerContent={products.length ? (
        <View style={{ gap: space.md, marginTop: space.md }}>
          <SearchField value={searchQuery} onChangeText={setSearchQuery} placeholder="Search your products" />
          <ChipRow options={filters} value={filter} onChange={setFilter} />
        </View>
      ) : null}
      scroll={false}
    >
      {loading ? (
        <View style={{ paddingHorizontal: space.gutter, paddingTop: space.sm }}><SkeletonList count={5} height={100} /></View>
      ) : (
        <FlatList
          data={filtered}
          keyExtractor={(item) => String(item.id)}
          renderItem={renderProduct}
          style={{ flex: 1 }}
          contentContainerStyle={{ paddingHorizontal: space.gutter, paddingTop: space.xs, paddingBottom: insets.bottom + space.xxl, gap: space.md }}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
          refreshControl={<RefreshControl refreshing={refreshing} onRefresh={() => { setRefreshing(true); fetchInventory(); }} tintColor={ui.link} colors={[ui.primary]} />}
          ListEmptyComponent={failed ? (
            <EmptyState icon={WifiOff} title="We couldn't load your products" body="Check your connection and try again." action="Try again" onAction={() => { setLoading(true); fetchInventory(); }} />
          ) : searching ? (
            <EmptyState icon={SearchX} title="Nothing matches" body="Try another word or category." action="Show everything" onAction={() => { setSearchQuery(''); setFilter('All'); }} />
          ) : (
            <EmptyState icon={PackagePlus} title="List your first product" body="Add what you grow and buyers can order it today." action="Add a product" onAction={addProduct} />
          )}
        />
      )}

      <EditProductModal visible={!!editingId} productId={editingId} onClose={() => setEditingId(null)} onUpdateSuccess={onSaved} />

      <ProfessionalModal
        visible={!!toRemove}
        onClose={() => setToRemove(null)}
        type="warning"
        title="Remove this product?"
        message={toRemove ? `${toRemove.label} will disappear from the market.` : ''}
        buttons={[
          { text: 'Keep it', style: 'cancel', disabled: removing },
          { text: 'Remove', style: 'destructive', loading: removing, autoClose: false, onPress: handleDelete },
        ]}
      />
    </Screen>
  );
};

export default Inventory;
