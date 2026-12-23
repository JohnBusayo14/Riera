import React, { useState, useEffect, useMemo } from 'react';
import { Pressable, View, useWindowDimensions } from 'react-native';
import Animated, {
  FadeInDown, LinearTransition, SlideInDown, SlideOutDown, ZoomIn,
  useAnimatedStyle, useReducedMotion, useSharedValue, withTiming,
} from 'react-native-reanimated';
import * as Location from 'expo-location';
import {
  ArrowRight, Check, LocateFixed, MapPin, Plus, SearchX, ShoppingBasket, SlidersHorizontal, Star, Store, WifiOff,
} from 'lucide-react-native';
import Toast from 'react-native-toast-message';
import { useAuth } from '../../auth/AuthContext';
import { useTheme } from '../../context/ThemeContext';
import apiClient from '../../services/apiClient';
import CheckoutTypeModal from '../components/CheckoutTypeModal';
import ProductDetailModal from '../components/ProductDetailModal';
import FilterModal from '../components/FilterModal';
import TierPill from '../components/TierPill';
import { BasketItem, BasketSummary } from '../components/BasketItem';
import {
  Avatar, Button, Card, ChipRow, EmptyState, IconButton, KeyValue, MAX_WIDTH, Notice, Photo, Pill, Row, RowGroup, Screen,
  SearchField, Sheet, Skeleton, SkeletonList, Text, radius, shadow, space,
} from '../../components/ui';
import { money, moneyShort } from '../../utils/format';
import { getValidUri } from '../../utils/helpers';
import { firstAvailable, isSoldOut, leftLabel, leftOf, maxQty } from '../../utils/stock';

const STATIC_CATEGORIES = ['All', 'Kitchen', 'Grains', 'Proteins', 'Oils & Spices', 'Vegetables', 'Beverages'];
const NO_FILTERS = { Location: '', Category: 'All', MinPrice: null, MaxPrice: null };

/** Shops this close count as near the buyer. */
const NEAR_KM = 50;
const placeOf = (shop) => [shop.town, shop.state].filter(Boolean).join(', ');
/** Under the shop's name: where it is, its rating and how much it sells. */
const shopSubtitle = (shop, count) => [
  placeOf(shop),
  shop.rating > 0 ? `★ ${shop.rating.toFixed(1)}` : null,
  `${count} ${count === 1 ? 'product' : 'products'}`,
].filter(Boolean).join(' · ');
const shopLine = (shop) => [placeOf(shop), shop.distance != null ? `${shop.distance} km` : null].filter(Boolean).join(' · ');

/**
 * A compact product card. It rises into place when the list appears, follows the grid when filters change, and
 * gives a little under the finger. Motion follows the phone's "reduce motion" setting.
 */
function ProductCard({ product, width, index, inBasket, onPress, onAdd }) {
  const { ui } = useTheme();
  const reduceMotion = useReducedMotion();
  const scale = useSharedValue(1);
  const pressStyle = useAnimatedStyle(() => ({ transform: [{ scale: scale.value }] }));
  const pressTo = (to) => { if (!reduceMotion) scale.value = withTiming(to, { duration: 110 }); };

  const gauge = firstAvailable(product.gauges);
  const soldOut = !!gauge && product.gauges.every(isSoldOut);
  const left = soldOut ? null : leftLabel(gauge);
  const place = [product.sellerTown, product.distance != null ? `${product.distance} km` : null].filter(Boolean).join(' · ');
  return (
    <Animated.View
      entering={FadeInDown.duration(260).delay(Math.min(index, 8) * 35)}
      layout={LinearTransition.duration(220)}
      style={{ width }}
    >
      {/* Its own view, so the press scale and the entrance never fight over the same transform */}
      <Animated.View style={pressStyle}>
      <Pressable
        onPress={onPress}
        onPressIn={() => pressTo(0.97)}
        onPressOut={() => pressTo(1)}
        accessibilityRole="button"
        accessibilityLabel={`${product.label} from ${product.sellerName}, ${soldOut ? 'sold out' : gauge ? money(gauge.price) : 'no price yet'}`}
      >
        <Card padded={false} style={{ overflow: 'hidden' }}>
          <View>
            <Photo uri={getValidUri(product.images[0])} icon={Store} round={0} iconSize={28} label={product.label} style={{ height: Math.round(width * 0.72), opacity: soldOut ? 0.55 : 1 }} />
            <View style={{ position: 'absolute', top: space.sm, left: space.sm }}><TierPill tier={product.sellerTier} /></View>
            {soldOut ? <View style={{ position: 'absolute', bottom: space.sm, left: space.sm }}><Pill label="Sold out" tone="danger" /></View> : null}
          </View>
          <View style={{ paddingHorizontal: space.md, paddingTop: space.sm, paddingBottom: space.md }}>
            <Text variant="smallStrong" numberOfLines={1}>{product.label}</Text>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 3, marginTop: 2, minHeight: 17 }}>
              {product.rating > 0 ? (
                <>
                  <Star size={12} color={ui.warning} fill={ui.maize} />
                  <Text variant="label" color="inkSoft">{product.rating.toFixed(1)}</Text>
                  {place ? <Text variant="label" color="inkFaint">·</Text> : null}
                </>
              ) : null}
              {place ? (
                <>
                  <MapPin size={12} color={ui.inkFaint} />
                  <Text variant="label" color="inkSoft" numberOfLines={1} style={{ flex: 1 }}>{place}</Text>
                </>
              ) : null}
            </View>
            {/* Room on the right for the basket button, which sits outside the card's press area */}
            <View style={{ marginTop: space.sm, paddingRight: 44 }}>
              <Text variant="figure" numberOfLines={1} adjustsFontSizeToFit style={{ fontSize: 18, lineHeight: 21 }}>{gauge ? moneyShort(gauge.price) : 'Ask seller'}</Text>
              <Text variant="label" color="inkSoft" numberOfLines={1}>
                {gauge ? `per ${gauge.weight} kg` : 'No sizes listed'}
                {left ? <Text variant="label" color={leftOf(gauge) <= 5 ? 'warning' : 'inkSoft'}>{` · ${left}`}</Text> : null}
              </Text>
            </View>
          </View>
        </Card>
      </Pressable>
      </Animated.View>
      {/* Outside the card's own press area, so each button is reachable by screen readers. */}
      {gauge && !soldOut ? (
        <Animated.View key={inBasket ? 'in' : 'out'} entering={ZoomIn.duration(180)} style={{ position: 'absolute', right: space.sm, bottom: space.sm }}>
          <IconButton
            icon={inBasket ? Check : Plus}
            label={inBasket ? `${product.label} is in your basket. View basket` : `Add ${product.label} to basket`}
            variant={inBasket ? 'soft' : 'accent'}
            size={38}
            onPress={onAdd}
          />
        </Animated.View>
      ) : null}
    </Animated.View>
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
  // Where the buyer is, once they ask for shops near them. Products then come with their distance.
  const [buyerCoords,        setBuyerCoords]        = useState(null);
  const [showNearby,         setShowNearby]         = useState(false);
  const [nearby,             setNearby]             = useState({ status: 'idle', place: '' });
  const { currentUser } = useAuth();
  const { ui } = useTheme();
  const { width: windowWidth } = useWindowDimensions();

  // ─── DATA FETCHING — maps all backend camelCase fields correctly ──────────────
  const fetchProducts = async (coords = buyerCoords) => {
    try {
      if (!refreshing) setLoading(true);
      const params = coords ? { BuyerLat: coords.lat, BuyerLng: coords.lng } : undefined;
      const response = await apiClient.get('/Products', { params });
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
        sellerPhoto: getValidUri(item.sellerPhotoUrl),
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

  // Every shop in the market, closest first once the buyer's place is known
  const shops = useMemo(() => {
    const byId = new Map();
    products.forEach((p) => {
      const shop = byId.get(p.sellerId) || {
        id: p.sellerId, name: p.sellerName, photo: p.sellerPhoto, town: p.sellerTown, state: p.sellerState,
        tier: p.sellerTier, rating: p.rating, distance: null, count: 0,
      };
      shop.count += 1;
      if (p.distance != null && (shop.distance == null || p.distance < shop.distance)) shop.distance = p.distance;
      byId.set(p.sellerId, shop);
    });
    return [...byId.values()].sort((a, b) => (a.distance ?? Infinity) - (b.distance ?? Infinity) || a.name.localeCompare(b.name));
  }, [products]);

  // Near means within NEAR_KM. Without a position, a shop in the same town or state as the buyer's saved address.
  const userPlace = String(currentUser?.location || '').toLowerCase();
  const isNear = (shop) => (shop.distance != null
    ? shop.distance <= NEAR_KM
    : !buyerCoords && !!userPlace && [shop.town, shop.state].some((w) => w && userPlace.includes(w.toLowerCase())));
  const nearShops = shops.filter(isNear);
  const otherShops = shops.filter((shop) => !isNear(shop));

  const findShopsNearMe = async () => {
    setShowNearby(true);
    setNearby((n) => ({ ...n, status: 'locating' }));
    let coords = null;
    let place = '';
    try {
      const { status } = await Location.requestForegroundPermissionsAsync();
      if (status === 'granted') {
        const position = await Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.Balanced });
        coords = { lat: position.coords.latitude, lng: position.coords.longitude };
        const [address] = await Location.reverseGeocodeAsync({ latitude: coords.lat, longitude: coords.lng }).catch(() => []);
        place = [address?.city || address?.subregion, address?.region].filter(Boolean).join(', ');
      }
    } catch (err) {
      console.warn('Location error:', err);
    }
    // Without the phone's position, the address saved on the account
    if (!coords && Number(currentUser?.latitude) && Number(currentUser?.longitude)) {
      coords = { lat: Number(currentUser.latitude), lng: Number(currentUser.longitude) };
    }
    setBuyerCoords(coords);
    if (coords) await fetchProducts(coords);
    setNearby({ status: coords ? 'ready' : 'unknown', place: place || currentUser?.location || '' });
  };

  const cartTotal   = cart.reduce((sum, item) => sum + (item.price * item.qty), 0);
  const totalItems  = cart.reduce((sum, item) => sum + item.qty, 0);
  const totalWeight = cart.reduce((sum, item) => sum + (item.weight ?? 0) * item.qty, 0);

  // ─── CART LOGIC — unchanged ───────────────────────────────────────────────────
  const addToCart = (product, gauge, qty = 1) => {
    if (!gauge || !product.gauges?.length || isSoldOut(gauge)) { setSelectedProduct(product); return; }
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
    // Never more than the farmer has. The server checks again when the order is placed.
    const most = maxQty(gauge);
    const had = cart.find(i => i.cartId === cartId)?.qty || 0;
    const wanted = Math.min(had + qty, most);
    if (wanted <= had) {
      Toast.show({ type: 'info', text1: `Only ${most} left`, text2: `Your basket already has all of ${product.label} (${gauge.weight} kg).` });
      return;
    }
    setCart(prev => {
      const existing = prev.find(i => i.cartId === cartId);
      if (existing) return prev.map(i => i.cartId === cartId ? { ...i, qty: wanted, max: most } : i);
      return [...prev, {
        cartId, productId: product.id, sellerId: product.sellerId,
        sellerName: product.sellerName, gaugeId: gauge.id,
        name: product.label, price: gauge.price, weight: gauge.weight,
        image: product.images[0], qty: wanted, max: most,
      }];
    });
    setAddedToCartItems(prev => new Set(prev).add(cartId));
    Toast.show({
      type: wanted < had + qty ? 'info' : 'success',
      text1: wanted < had + qty ? `Only ${most} left` : alreadyIn ? 'Basket updated' : 'Added to basket',
      text2: `${wanted - had} x ${product.label} (${gauge.weight} kg)`,
      visibilityTime: 2200,
    });
  };

  const updateCartQty = (cartId, delta) => {
    setCart(prev => prev.map(item =>
      item.cartId === cartId ? { ...item, qty: Math.min(item.max ?? 999, Math.max(1, item.qty + delta)) } : item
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
  const columns = Math.max(2, Math.floor(gridWidth / 170));
  const cardWidth = Math.floor((gridWidth - space.md * (columns - 1)) / columns);

  const activeFilters = [filterCriteria.Location, filterCriteria.MinPrice, filterCriteria.MaxPrice].filter(Boolean).length;
  const resetAll = () => { setFilterCriteria(NO_FILTERS); setActiveCategory('All'); setSearchQuery(''); };
  const openShop = (shop) => {
    setShowNearby(false);
    setSelectedProduct(null);
    setCurrentSeller(shop);
    setActiveCategory('All');
    setFilterCriteria(prev => ({ ...prev, Category: 'All' }));
    setSearchQuery('');
  };
  const visitSeller = (product) => {
    setSelectedProduct(null);
    setCurrentSeller(shops.find((s) => s.id === product.sellerId) || { id: product.sellerId, name: product.sellerName, photo: product.sellerPhoto, town: product.sellerTown, state: product.sellerState, tier: product.sellerTier, rating: product.rating, distance: product.distance });
    setActiveCategory('All');
    setFilterCriteria(prev => ({ ...prev, Category: 'All' }));
    setSearchQuery('');
  };

  return (
    <View style={{ flex: 1 }}>
      <Screen
        root={!currentSeller}
        title={currentSeller ? currentSeller.name : 'Market'}
        subtitle={currentSeller ? shopSubtitle(currentSeller, products.filter((p) => p.sellerId === currentSeller.id).length) : undefined}
        leading={currentSeller ? <Avatar name={currentSeller.name} uri={currentSeller.photo} size={40} /> : null}
        onBack={() => setCurrentSeller(null)}
        right={<IconButton icon={ShoppingBasket} label={`Basket, ${totalItems} items`} variant="secondary" badge={totalItems} onPress={() => setShowCart(true)} />}
        headerContent={(
          <View style={{ gap: space.md, marginTop: space.sm }}>
            <View style={{ flexDirection: 'row', gap: space.sm }}>
              <SearchField
                value={searchQuery}
                onChangeText={setSearchQuery}
                placeholder={currentSeller ? 'Search this shop' : 'Search produce'}
                style={{ flex: 1 }}
                right={currentSeller ? null : (
                  <Pressable
                    onPress={findShopsNearMe}
                    accessibilityRole="button"
                    accessibilityLabel="Shops near you"
                    hitSlop={12}
                    style={({ pressed }) => ({ flexDirection: 'row', alignItems: 'center', gap: space.sm, opacity: pressed ? 0.6 : 1 })}
                  >
                    <View style={{ width: 1, height: 22, backgroundColor: ui.line }} />
                    <LocateFixed size={20} color={ui.link} />
                  </Pressable>
                )}
              />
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
            {Array.from({ length: columns * 2 }, (_, i) => <Skeleton key={i} width={cardWidth} height={Math.round(cardWidth * 0.72) + 96} round={radius.lg} />)}
          </View>
        ) : loadFailed && products.length === 0 ? (
          <EmptyState icon={WifiOff} title="The market did not load" body="Check your connection and try again." action="Try again" onAction={() => fetchProducts()} />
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
            {displayedProducts.map((prod, index) => {
              const gauge = prod.gauges?.[0];
              const inBasket = !!gauge && addedToCartItems.has(`${prod.id}-${gauge.id}`);
              return (
                <ProductCard
                  key={prod.id}
                  product={prod}
                  index={index}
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
        <Animated.View
          entering={SlideInDown.duration(260)}
          exiting={SlideOutDown.duration(200)}
          pointerEvents="box-none"
          style={{ position: 'absolute', left: space.gutter, right: space.gutter, bottom: space.lg, alignItems: 'center' }}
        >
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
        </Animated.View>
      ) : null}

      <Sheet
        visible={showNearby}
        onClose={() => setShowNearby(false)}
        title="Shops near you"
        subtitle={nearby.place ? `Around ${nearby.place}` : 'Closest first'}
      >
        {nearby.status === 'locating' ? (
          <SkeletonList count={4} height={64} />
        ) : shops.length === 0 ? (
          <EmptyState icon={Store} title="No shops yet" body="Farmers are still opening their shops. Check again soon." />
        ) : (
          <View style={{ gap: space.lg }}>
            {nearby.status === 'unknown' ? (
              <Notice tone="warning" icon={LocateFixed} title="We couldn't find where you are" action="Try again" onAction={findShopsNearMe}>
                Turn on location for the closest shops first.
              </Notice>
            ) : null}
            {[[nearShops, nearby.status === 'ready' ? `Within ${NEAR_KM} km` : 'In your area'], [otherShops, nearShops.length ? 'Further away' : 'All shops']]
              .filter(([list]) => list.length)
              .map(([list, heading]) => (
                <View key={heading}>
                  <Text variant="label" color="inkSoft" style={{ marginBottom: space.sm }}>{heading.toUpperCase()}</Text>
                  <RowGroup>
                    {list.map((shop) => (
                      <Row
                        key={shop.id}
                        leading={<Avatar name={shop.name} uri={shop.photo} size={44} />}
                        title={shop.name}
                        subtitle={[shopLine(shop), `${shop.count} ${shop.count === 1 ? 'product' : 'products'}`].filter(Boolean).join(' · ')}
                        onPress={() => openShop(shop)}
                      />
                    ))}
                  </RowGroup>
                </View>
              ))}
          </View>
        )}
      </Sheet>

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
