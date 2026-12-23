import React, { useState, useEffect, useMemo } from 'react';
import { Pressable, View, useWindowDimensions } from 'react-native';
import {
  ArrowRight, Check, MapPin, Plus, SearchX, ShoppingBasket, SlidersHorizontal, Star, WifiOff,
} from 'lucide-react-native';
import Toast from 'react-native-toast-message';
import { useTheme } from '../../context/ThemeContext';
import apiClient from '../../services/apiClient';
import CheckoutTypeModal from '../components/CheckoutTypeModal';
import ProductDetailModal from '../components/ProductDetailModal';
import FilterModal from '../components/FilterModal';
import TierPill from '../components/TierPill';
import { BasketItem, BasketSummary } from '../components/BasketItem';
import {
  Button, Card, ChipRow, EmptyState, IconButton, KeyValue, MAX_WIDTH, Photo, Screen, SearchField, Sheet, Skeleton,
  Text, radius, shadow, space,
} from '../../components/ui';
import { money, moneyShort } from '../../utils/format';
import { getValidUri } from '../../utils/helpers';

const STATIC_CATEGORIES = ['All', 'Kitchen', 'Grains', 'Proteins', 'Oils & Spices', 'Vegetables', 'Beverages'];
const NO_FILTERS = { Location: '', Category: 'All', MinPrice: null, MaxPrice: null };

function ProductCard({ product, width, inBasket, onPress, onAdd }) {
  const { ui } = useTheme();
  const gauge = product.gauges?.[0];
  const place = [product.sellerTown, product.distance != null ? `${product.distance} km` : null].filter(Boolean).join(', ');
  return (
    <View style={{ width }}>
      <Card padded={false} onPress={onPress} accessibilityLabel={`${product.label}, ${gauge ? money(gauge.price) : 'no price yet'}`} style={{ flex: 1, overflow: 'hidden' }}>
        <View>
          <Photo uri={getValidUri(product.images[0])} round={0} iconSize={34} style={{ height: width * 0.82 }} />
          <View style={{ position: 'absolute', top: space.sm, left: space.sm }}><TierPill tier={product.sellerTier} /></View>
        </View>
        <View style={{ padding: space.md, flex: 1 }}>
          <Text variant="bodyStrong" numberOfLines={2}>{product.label}</Text>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4, marginTop: 2 }}>
            {product.rating > 0 ? (
              <>
                <Star size={13} color={ui.warning} fill={ui.maize} />
                <Text variant="label" color="inkSoft">{product.rating.toFixed(1)}</Text>
              </>
            ) : null}
            {place ? (
              <>
                <MapPin size={13} color={ui.inkFaint} />
                <Text variant="label" color="inkSoft" numberOfLines={1} style={{ flex: 1 }}>{place}</Text>
              </>
            ) : null}
          </View>
          <View style={{ flex: 1, minHeight: space.sm }} />
          <Text variant="figure" numberOfLines={1} adjustsFontSizeToFit style={{ paddingRight: 46 }}>{gauge ? moneyShort(gauge.price) : 'Ask seller'}</Text>
          <Text variant="label" color="inkSoft">{gauge ? `per ${gauge.weight} kg` : 'No sizes listed'}</Text>
        </View>
      </Card>
      {/* Outside the card's own press area, so each button is reachable by screen readers. */}
      {gauge ? (
        <IconButton
          icon={inBasket ? Check : Plus}
          label={inBasket ? `${product.label} is in your basket. View basket` : `Add ${product.label} to basket`}
          variant={inBasket ? 'soft' : 'accent'}
          size={44}
          onPress={onAdd}
          style={{ position: 'absolute', right: space.sm, bottom: space.sm }}
        />
      ) : null}
    </View>
  );
}

// ─── Tier config — all 5 tiers ────────────────────────────────────────────────────

export default function ShopHomeScreen({ navigation, route }) {

  const [activeCategory,     setActiveCategory]     = useState('All');
  const [searchQuery,        setSearchQuery]        = useState('');
  const [selectedProduct,    setSelectedProduct]    = useState(null);
  const [products,           setProducts]           = useState([]);
  const [loading,            setLoading]            = useState(true);
  const [refreshing,         setRefreshing]         = useState(false);
  const [cart,               setCart]               = useState([]);
  const [showCart,           setShowCart]           = useState(false);
  const [showCheckoutType,   setShowCheckoutType]   = useState(false);
  const [showSellerConflict, setShowSellerConflict] = useState(false);
  const [pendingItem,        setPendingItem]        = useState(null);
  const [isFilterVisible,    setIsFilterVisible]    = useState(false);
  const [currentSeller,      setCurrentSeller]      = useState(null);
  const [addedToCartItems,   setAddedToCartItems]   = useState(new Set());
  const [loadFailed,         setLoadFailed]         = useState(false);
  const [filterCriteria,     setFilterCriteria]     = useState(NO_FILTERS);
  const { ui } = useTheme();
  const { width: windowWidth } = useWindowDimensions();

  // ─── DATA FETCHING — maps all backend camelCase fields correctly ──────────────
  const fetchProducts = async () => {
    try {
      if (!refreshing) setLoading(true);
      const response = await apiClient.get('/Products');
      const rawData = response.data || [];
      const cleanData = rawData.map(item => ({
        id:          item.id,
        label:       item.label       || 'Unnamed Product',
        category:    item.category    || 'General',
        description: item.description,
        // imageUrls is a proper array from the backend
        images: Array.isArray(item.imageUrls) && item.imageUrls.length
          ? item.imageUrls
          : [null],
        // gauges is always [] from backend; real data is in gaugesJson string
        gauges: (() => {
          try {
            if (item.gaugesJson) return JSON.parse(item.gaugesJson);
          } catch { /* fall through */ }
          return Array.isArray(item.gauges) && item.gauges.length ? item.gauges : [];
        })(),
        // Backend returns these as strings — coerce to numbers
        rating:          Number(item.averageRating  ?? 0),
        reviewCount:     Number(item.reviewCount    ?? 0),
        visibilityBoost: Number(item.visibilityBoost ?? 1.0),
        sellerId:    item.sellerId,
        sellerName:  item.sellerName  || 'Verified Farmer',
        sellerTier:  item.sellerTier  || 'New',
        sellerState: item.state       || '',
        sellerTown:  item.town        || '',
        sellerStreet:item.street      || '',
        distance:    item.distance    ?? null,
      }));
      setProducts(cleanData);
      setLoadFailed(false);
    } catch (err) {
      console.error('Fetch Products Error:', err);
      setLoadFailed(true);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useEffect(() => { fetchProducts(); }, []);

  // Home opens the market on a category.
  const requestedCategory = route?.params?.category;
  useEffect(() => {
    if (!requestedCategory) return;
    setCurrentSeller(null);
    setSearchQuery('');
    setFilterCriteria({ ...NO_FILTERS, Category: requestedCategory });
    navigation.setParams({ category: undefined }); // So the same shortcut works twice.
  }, [requestedCategory, navigation]);

  useEffect(() => {
    if (filterCriteria.Category !== activeCategory) {
      setActiveCategory(filterCriteria.Category);
    }
  }, [filterCriteria.Category]);

  const displayedProducts = useMemo(() => {
    return products.filter(prod => {
      const matchesCategory = activeCategory === 'All' || prod.category === activeCategory;
      const matchesSearch   = (prod.label?.toLowerCase() || '').includes(searchQuery.toLowerCase());
      const matchesSeller   = !currentSeller || prod.sellerId === currentSeller.id;
      const locQuery        = (filterCriteria.Location || '').toLowerCase().trim();
      const matchesLocation = !locQuery ||
        (prod.sellerName  || '').toLowerCase().includes(locQuery) ||
        (prod.sellerState || '').toLowerCase().includes(locQuery) ||
        (prod.sellerTown  || '').toLowerCase().includes(locQuery) ||
        (prod.sellerStreet|| '').toLowerCase().includes(locQuery);
      const minRaw  = filterCriteria.MinPrice || '';
      const maxRaw  = filterCriteria.MaxPrice || '';
      const minPrice = (minRaw.trim() && !isNaN(Number(minRaw))) ? Number(minRaw) : -Infinity;
      const maxPrice = (maxRaw.trim() && !isNaN(Number(maxRaw))) ? Number(maxRaw) :  Infinity;
      const prodPrice = prod.gauges[0]?.price ?? 0;
      const matchesPrice = prodPrice >= minPrice && prodPrice <= maxPrice;
      return matchesCategory && matchesSearch && matchesSeller && matchesPrice && matchesLocation;
    });
  }, [products, activeCategory, searchQuery, currentSeller, filterCriteria]);

  const cartTotal   = cart.reduce((sum, item) => sum + (item.price * item.qty), 0);
  const totalItems  = cart.reduce((sum, item) => sum + item.qty, 0);
  const totalWeight = cart.reduce((sum, item) => sum + (item.weight ?? 0) * item.qty, 0);

  // ─── CART LOGIC — unchanged ───────────────────────────────────────────────────
  const addToCart = (product, gauge, qty = 1) => {
    if (!gauge || !product.gauges?.length) { setSelectedProduct(product); return; }
    if (cart.length > 0 && cart[0].sellerId !== product.sellerId) {
      setPendingItem({ product, gauge, qty });
      setShowSellerConflict(true);
      return;
    }
    executeAddToCart(product, gauge, qty);
  };

  const executeAddToCart = (product, gauge, qty) => {
    const cartId = `${product.id}-${gauge.id}`;
    const alreadyIn = addedToCartItems.has(cartId);
    setCart(prev => {
      const existing = prev.find(i => i.cartId === cartId);
      if (existing) return prev.map(i => i.cartId === cartId ? { ...i, qty: i.qty + qty } : i);
      return [...prev, {
        cartId, productId: product.id, sellerId: product.sellerId,
        sellerName: product.sellerName, gaugeId: gauge.id,
        name: product.label, price: gauge.price, weight: gauge.weight,
        image: product.images[0], qty,
      }];
    });
    setAddedToCartItems(prev => new Set(prev).add(cartId));
    Toast.show({
      type: 'success',
      text1: alreadyIn ? 'Basket updated' : 'Added to basket',
      text2: `${qty} x ${product.label} (${gauge.weight} kg)`,
      visibilityTime: 2200,
    });
  };

  const updateCartQty = (cartId, delta) => {
    setCart(prev => prev.map(item =>
      item.cartId === cartId ? { ...item, qty: Math.max(1, item.qty + delta) } : item
    ));
  };

  const handleClearAndReplace = () => {
    if (pendingItem) {
      setCart([]); setAddedToCartItems(new Set());
      executeAddToCart(pendingItem.product, pendingItem.gauge, pendingItem.qty);
      setShowSellerConflict(false); setPendingItem(null);
    }
  };

  const removeFromCart = (cartId) => {
    setCart(prev => prev.filter(i => i.cartId !== cartId));
    setAddedToCartItems(prev => { const s = new Set(prev); s.delete(cartId); return s; });
  };

  // ─── RENDER ───────────────────────────────────────────────────────────────────
  // Columns follow the screen: two on phones, three or four on tablets.
  const gridWidth = Math.min(windowWidth, MAX_WIDTH) - space.gutter * 2;
  const columns = Math.max(2, Math.floor(gridWidth / 190));
  const cardWidth = Math.floor((gridWidth - space.md * (columns - 1)) / columns);

  const activeFilters = [filterCriteria.Location, filterCriteria.MinPrice, filterCriteria.MaxPrice].filter(Boolean).length;
  const resetAll = () => { setFilterCriteria(NO_FILTERS); setActiveCategory('All'); setSearchQuery(''); };
  const visitSeller = (product) => {
    setSelectedProduct(null);
    setCurrentSeller({ id: product.sellerId, name: product.sellerName });
    setActiveCategory('All');
    setFilterCriteria(prev => ({ ...prev, Category: 'All' }));
    setSearchQuery('');
  };

  return (
    <View style={{ flex: 1 }}>
      <Screen
        root={!currentSeller}
        title={currentSeller ? currentSeller.name : 'Market'}
        subtitle={currentSeller ? `${displayedProducts.length} ${displayedProducts.length === 1 ? 'product' : 'products'} in this shop` : undefined}
        onBack={() => setCurrentSeller(null)}
        right={<IconButton icon={ShoppingBasket} label={`Basket, ${totalItems} items`} variant="secondary" badge={totalItems} onPress={() => setShowCart(true)} />}
        headerContent={(
          <View style={{ gap: space.md, marginTop: space.sm }}>
            <View style={{ flexDirection: 'row', gap: space.sm }}>
              <SearchField value={searchQuery} onChangeText={setSearchQuery} placeholder={currentSeller ? 'Search this shop' : 'Search produce'} style={{ flex: 1 }} />
              <IconButton icon={SlidersHorizontal} label={activeFilters ? `Filters, ${activeFilters} active` : 'Filters'} variant="secondary" size={52} badge={activeFilters} onPress={() => setIsFilterVisible(true)} />
            </View>
            {currentSeller ? null : (
              <ChipRow
                options={STATIC_CATEGORIES}
                value={activeCategory}
                onChange={(cat) => { setActiveCategory(cat); setFilterCriteria(prev => ({ ...prev, Category: cat })); }}
              />
            )}
          </View>
        )}
        refreshing={refreshing}
        onRefresh={() => { setRefreshing(true); fetchProducts(); }}
        contentStyle={totalItems > 0 && { paddingBottom: 104 }}
      >
        {loading ? (
          <View accessibilityLabel="Loading products" style={{ flexDirection: 'row', flexWrap: 'wrap', gap: space.md }}>
            {Array.from({ length: columns * 2 }, (_, i) => <Skeleton key={i} width={cardWidth} height={cardWidth * 1.6} round={radius.lg} />)}
          </View>
        ) : loadFailed && products.length === 0 ? (
          <EmptyState icon={WifiOff} title="The market did not load" body="Check your connection and try again." action="Try again" onAction={fetchProducts} />
        ) : displayedProducts.length === 0 ? (
          <EmptyState
            icon={SearchX}
            title={products.length === 0 ? 'Nothing for sale yet' : 'No produce matches'}
            body={products.length === 0 ? 'Farmers are still listing their harvest. Pull down to check again.' : 'Try another word, or clear your filters.'}
            action={products.length === 0 ? undefined : 'Clear filters'}
            onAction={resetAll}
          />
        ) : (
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: space.md }}>
            {displayedProducts.map((prod) => {
              const gauge = prod.gauges?.[0];
              const inBasket = !!gauge && addedToCartItems.has(`${prod.id}-${gauge.id}`);
              return (
                <ProductCard
                  key={prod.id}
                  product={prod}
                  width={cardWidth}
                  inBasket={inBasket}
                  onPress={() => setSelectedProduct(prod)}
                  onAdd={() => (inBasket ? setShowCart(true) : addToCart(prod, gauge))}
                />
              );
            })}
          </View>
        )}
      </Screen>

      {totalItems > 0 ? (
        <View pointerEvents="box-none" style={{ position: 'absolute', left: space.gutter, right: space.gutter, bottom: space.lg, alignItems: 'center' }}>
          <Pressable
            onPress={() => setShowCart(true)}
            accessibilityRole="button"
            accessibilityLabel={`View basket, ${totalItems} items, ${money(cartTotal)}`}
            style={({ pressed }) => [{
              width: '100%',
              maxWidth: MAX_WIDTH - space.gutter * 2,
              minHeight: 60,
              flexDirection: 'row',
              alignItems: 'center',
              gap: space.md,
              paddingHorizontal: space.lg,
              borderRadius: radius.lg,
              backgroundColor: ui.field,
              opacity: pressed ? 0.9 : 1,
            }, shadow.raised]}
          >
            <ShoppingBasket size={22} color={ui.maize} />
            <View style={{ flex: 1 }}>
              <Text variant="bodyStrong" color="onField">View basket</Text>
              <Text variant="label" color="onFieldSoft">{`${totalItems} ${totalItems === 1 ? 'item' : 'items'}, ${totalWeight.toFixed(1)} kg`}</Text>
            </View>
            <Text variant="figure" color="onField">{money(cartTotal)}</Text>
            <ArrowRight size={20} color={ui.maize} />
          </Pressable>
        </View>
      ) : null}

      <Sheet
        visible={showCart}
        onClose={() => setShowCart(false)}
        title="Your basket"
        subtitle={cart.length ? `From ${cart[0].sellerName}` : undefined}
        footer={cart.length ? (
          <>
            <BasketSummary subtotal={cartTotal} weight={totalWeight} />
            <Button title="Choose delivery" iconRight={ArrowRight} onPress={() => { setShowCart(false); setTimeout(() => setShowCheckoutType(true), 400); }} style={{ marginTop: space.md }} />
          </>
        ) : null}
      >
        {cart.length === 0 ? (
          <EmptyState icon={ShoppingBasket} title="Your basket is empty" body="Add produce from the market to start an order." action="Browse the market" onAction={() => setShowCart(false)} />
        ) : cart.map((item, i) => (
          <BasketItem
            key={item.cartId}
            divider={i > 0}
            item={item}
            quantity={item.qty}
            onQuantity={(next) => updateCartQty(item.cartId, next - item.qty)}
            onRemove={() => removeFromCart(item.cartId)}
          />
        ))}
      </Sheet>

      <Sheet
        visible={showSellerConflict}
        onClose={() => setShowSellerConflict(false)}
        title="One farm per order"
        footer={(
          <View style={{ gap: space.sm }}>
            <Button title="Start a new basket" onPress={handleClearAndReplace} />
            <Button title="Keep my basket" variant="soft" onPress={() => setShowSellerConflict(false)} />
          </View>
        )}
      >
        <Text color="inkSoft" style={{ marginBottom: space.lg }}>
          Each order ships from a single farm, which keeps produce fresh and delivery cheaper. Adding this item will empty your current basket.
        </Text>
        <Card>
          <KeyValue label="In your basket" value={cart[0]?.sellerName || ''} />
          <KeyValue label="You are adding from" value={pendingItem?.product.sellerName || ''} />
        </Card>
      </Sheet>

      <ProductDetailModal
        visible={!!selectedProduct}
        product={selectedProduct}
        onClose={() => setSelectedProduct(null)}
        onVisitSeller={currentSeller ? undefined : visitSeller}
        // Everything else the same shop sells, since one order comes from one shop
        shopProducts={selectedProduct ? products.filter((p) => p.sellerId === selectedProduct.sellerId && p.id !== selectedProduct.id) : []}
        onOpenProduct={setSelectedProduct}
        // Wait for the sheet to close; iOS cannot open a second modal over a closing one.
        onAddToCart={(product, gauge, qty) => { setSelectedProduct(null); setTimeout(() => addToCart(product, gauge, qty), 350); }}
      />

      <FilterModal
        visible={isFilterVisible}
        onClose={() => setIsFilterVisible(false)}
        criteria={filterCriteria}
        setCriteria={setFilterCriteria}
        categories={STATIC_CATEGORIES}
        resultCount={displayedProducts.length}
      />

      <CheckoutTypeModal
        visible={showCheckoutType}
        onClose={() => setShowCheckoutType(false)}
        onSelect={(type) => navigation.navigate(
          type === 'local' ? 'MarketplaceLocal' : 'MarketplaceInternational',
          { cartData: { items: cart, subtotal: cartTotal, totalWeight } }
        )}
      />
    </View>
  );
}
