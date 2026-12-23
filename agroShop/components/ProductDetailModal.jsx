import React, { useState, useEffect, useRef } from 'react';
import { Pressable, ScrollView, View, useWindowDimensions } from 'react-native';
import { ChevronRight, MessageCircle, ShoppingBasket, Star, Store, Truck } from 'lucide-react-native';
import { useTheme } from '../../context/ThemeContext';
import apiClient from '../../services/apiClient';
import TierPill from './TierPill';
import {
  Avatar, Button, Card, MAX_WIDTH, Notice, Photo, Quantity, Section, Sheet, Skeleton, Text, radius, space,
} from '../../components/ui';
import { money, moneyShort, timeAgo } from '../../utils/format';
import { getValidUri } from '../../utils/helpers';
import { firstAvailable, isSoldOut, leftLabel, leftOf, maxQty } from '../../utils/stock';

function Stars({ rating, size = 15 }) {
  const { ui } = useTheme();
  return (
    <View style={{ flexDirection: 'row', gap: 2 }} accessibilityLabel={`${rating} out of 5 stars`}>
      {[1, 2, 3, 4, 5].map((n) => (
        <Star key={n} size={size} color={n <= rating ? ui.warning : ui.inkFaint} fill={n <= rating ? ui.maize : 'transparent'} strokeWidth={1.8} />
      ))}
    </View>
  );
}

function SizeOption({ gauge, selected, onPress }) {
  const { ui } = useTheme();
  const soldOut = isSoldOut(gauge);
  const left = leftLabel(gauge);
  return (
    <Pressable
      onPress={onPress}
      disabled={soldOut}
      accessibilityRole="radio"
      accessibilityState={{ checked: selected, disabled: soldOut }}
      accessibilityLabel={`${gauge.weight} kilograms, ${money(gauge.price)}${left ? `, ${left}` : ''}`}
      style={{
        minWidth: 104,
        flexGrow: 1,
        flexBasis: '30%',
        padding: selected ? 12 : 13,
        borderRadius: radius.md,
        borderWidth: selected ? 2 : 1,
        borderColor: selected ? ui.link : ui.line,
        backgroundColor: soldOut ? ui.sunken : ui.surface,
      }}
    >
      <Text variant="bodyStrong">{`${gauge.weight} kg`}</Text>
      <Text variant="figure" color={soldOut ? 'inkFaint' : 'link'} numberOfLines={1} adjustsFontSizeToFit>{money(gauge.price)}</Text>
      <Text variant="label" color="inkSoft">{`${money(gauge.price / gauge.weight)} per kg`}</Text>
      {left ? <Text variant="label" color={soldOut ? 'danger' : leftOf(gauge) <= 5 ? 'warning' : 'success'} style={{ marginTop: 2 }}>{left}</Text> : null}
    </Pressable>
  );
}

// ═══════════════════════════════════════════════════════════
// TIER BADGE CONFIGURATION
// ═══════════════════════════════════════════════════════════

const DESCRIPTION_PREVIEW_LENGTH = 150;

/** One of the shop's other products. Tapping it opens it in the same sheet. */
function ShopProduct({ product, width, onPress }) {
  const gauge = product.gauges?.[0];
  return (
    <Card padded={false} onPress={onPress} accessibilityLabel={`${product.label}, ${gauge ? money(gauge.price) : 'no price yet'}`} style={{ width, overflow: 'hidden' }}>
      <Photo uri={getValidUri(product.images?.[0])} icon={Store} round={0} iconSize={28} style={{ height: width * 0.72 }} />
      <View style={{ padding: space.sm }}>
        <Text variant="smallStrong" numberOfLines={1}>{product.label}</Text>
        <Text variant="label" color="inkSoft" numberOfLines={1}>{gauge ? `${moneyShort(gauge.price)} per ${gauge.weight} kg` : 'No sizes listed'}</Text>
      </View>
    </Card>
  );
}

export default function ProductDetailModal({ visible, product, onClose, onAddToCart, onVisitSeller, shopProducts = [], onOpenProduct }) {
  const scrollRef = useRef(null);

  const [selectedGauge, setSelectedGauge] = useState(null);
  const [quantity, setQuantity] = useState(1);
  const [currentImageIndex, setCurrentImageIndex] = useState(0);

  // Seller Reviews State
  const [sellerReviews, setSellerReviews] = useState([]);
  const [loadingReviews, setLoadingReviews] = useState(false);
  const [reviewsExpanded, setReviewsExpanded] = useState(false);

  // ✅ Read More State
  const [descriptionExpanded, setDescriptionExpanded] = useState(false);

  // ═══════════════════════════════════════════════════════════
  // FETCH SELLER REVIEWS
  // ═══════════════════════════════════════════════════════════
  const fetchSellerReviews = async (sellerId) => {
    if (!sellerId) return;
    try {
      setLoadingReviews(true);
      const response = await apiClient.get(`/reviews/seller/${sellerId}`);
      const payload = response.data;
      if (Array.isArray(payload)) {
        setSellerReviews(payload);
      } else if (Array.isArray(payload?.data)) {
        setSellerReviews(payload.data);
      } else {
        setSellerReviews([]);
      }
    } catch (error) {
      console.error('❌ Error fetching seller reviews:', error);
      setSellerReviews([]);
    } finally {
      setLoadingReviews(false);
    }
  };

  // ═══════════════════════════════════════════════════════════
  // EFFECTS
  // ═══════════════════════════════════════════════════════════
  useEffect(() => {
    if (visible) {

      if (product?.gauges?.length > 0) {
        const start = firstAvailable(product.gauges);
        setSelectedGauge(isSoldOut(start) ? null : start);
      }

      if (product?.sellerId) {
        fetchSellerReviews(product.sellerId);
      }
      // Another product from the shop opens in the same sheet, so start it from the top
      setQuantity(1);
      setDescriptionExpanded(false);
      setCurrentImageIndex(0);
      scrollRef.current?.scrollTo({ y: 0, animated: false });
    } else {

      setSelectedGauge(null);
      setQuantity(1);
      setCurrentImageIndex(0);
      setSellerReviews([]);
      setReviewsExpanded(false);
      setDescriptionExpanded(false);
    }
  }, [visible, product]);

  const { ui } = useTheme();
  const { width: windowWidth } = useWindowDimensions();
  if (!product) return null;

  // Every size sold out: the farmer has none of this product right now.
  const soldOutAll = product.gauges?.length > 0 && product.gauges.every(isSoldOut);

  const handleAddToCart = () => {
    if (selectedGauge) {
      onAddToCart(product, selectedGauge, quantity);

    }
  };

  // ═══════════════════════════════════════════════════════════
  // DESCRIPTION HELPERS
  // ═══════════════════════════════════════════════════════════
  const fullDescription = product.description || '';
  const isLongDescription = fullDescription.length > DESCRIPTION_PREVIEW_LENGTH;
  const displayedDescription =
    isLongDescription && !descriptionExpanded
      ? fullDescription.slice(0, DESCRIPTION_PREVIEW_LENGTH).trimEnd() + '…'
      : fullDescription;

  // ═══════════════════════════════════════════════════════════
  // RENDER TIER BADGE
  // ═══════════════════════════════════════════════════════════

  // ═══════════════════════════════════════════════════════════
  // RENDER STAR RATING
  // ═══════════════════════════════════════════════════════════

  // ═══════════════════════════════════════════════════════════
  // FORMAT DATE
  // ═══════════════════════════════════════════════════════════

  const averageRating =
    sellerReviews.length > 0
      ? (
          sellerReviews.reduce((sum, r) => sum + (r.rating || r.Rating || 0), 0) /
          sellerReviews.length
        ).toFixed(1)
      : product.rating?.toFixed(1) || '0.0';

  const displayedReviews = reviewsExpanded ? sellerReviews : sellerReviews.slice(0, 3);

  const photoWidth = Math.min(windowWidth, MAX_WIDTH) - space.gutter * 2;
  const shopCardWidth = Math.floor((photoWidth - space.sm) / 2);
  const place = [product.sellerTown, product.sellerState].filter(Boolean).join(', ') || 'Nigeria';
  const reviewCount = sellerReviews.length || product.reviewCount || 0;

  return (
    <Sheet
      visible={visible}
      onClose={onClose}
      scrollRef={scrollRef}
      title={product.label}
      subtitle={`${product.category} from ${product.sellerName}`}
      footer={(
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.md }}>
          <View style={{ flex: 1 }}>
            <Text variant="label" color="inkSoft">Total</Text>
            <Text variant="title" numberOfLines={1} adjustsFontSizeToFit>{money(selectedGauge ? selectedGauge.price * quantity : 0)}</Text>
          </View>
          <Button title={soldOutAll ? 'Sold out' : 'Add to basket'} icon={ShoppingBasket} disabled={!selectedGauge || soldOutAll} onPress={handleAddToCart} style={{ flexShrink: 0 }} />
        </View>
      )}
    >
      <ScrollView
        horizontal
        pagingEnabled
        showsHorizontalScrollIndicator={false}
        onScroll={(e) => setCurrentImageIndex(Math.round(e.nativeEvent.contentOffset.x / photoWidth))}
        scrollEventThrottle={16}
        style={{ flexGrow: 0, borderRadius: radius.lg }}
      >
        {product.images?.map((img, idx) => (
          <Photo key={idx} uri={getValidUri(img)} icon={Store} round={0} iconSize={48} label={`${product.label}, photo ${idx + 1}`} style={{ width: photoWidth, height: photoWidth * 0.66 }} />
        ))}
      </ScrollView>
      {product.images?.length > 1 ? (
        <View style={{ flexDirection: 'row', justifyContent: 'center', gap: 6, marginTop: space.sm }}>
          {product.images.map((_, idx) => (
            <View key={idx} style={{ width: idx === currentImageIndex ? 20 : 7, height: 7, borderRadius: 4, backgroundColor: idx === currentImageIndex ? ui.link : ui.line }} />
          ))}
        </View>
      ) : null}

      <Card
        onPress={onVisitSeller ? () => onVisitSeller(product) : undefined}
        accessibilityLabel={onVisitSeller ? `Visit ${product.sellerName}'s shop` : `Sold by ${product.sellerName}`}
        style={{ marginTop: space.lg, flexDirection: 'row', alignItems: 'center', gap: space.md }}
      >
        <Avatar name={product.sellerName} uri={product.sellerPhoto} size={46} />
        <View style={{ flex: 1 }}>
          <Text variant="label" color="inkSoft">Sold by</Text>
          <Text variant="bodyStrong" numberOfLines={1}>{product.sellerName}</Text>
          <Text variant="small" color="inkSoft" numberOfLines={1}>{place}</Text>
        </View>
        {product.sellerTier === 'Bronze' ? null : <TierPill tier={product.sellerTier} />}
        {onVisitSeller ? (
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 2 }}>
            <Text variant="smallStrong" color="link">Shop</Text>
            <ChevronRight size={16} color={ui.link} />
          </View>
        ) : null}
      </Card>

      <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.sm, marginTop: space.lg }}>
        <Stars rating={Math.round(parseFloat(averageRating))} />
        <Text variant="small" color="inkSoft">{reviewCount ? `${averageRating} from ${reviewCount} ${reviewCount === 1 ? 'review' : 'reviews'}` : 'No reviews yet'}</Text>
      </View>

      {fullDescription.length > 0 ? (
        <View style={{ marginTop: space.md }}>
          <Text color="inkSoft">{displayedDescription}</Text>
          {isLongDescription ? (
            <Pressable onPress={() => setDescriptionExpanded(!descriptionExpanded)} accessibilityRole="button" hitSlop={12} style={{ alignSelf: 'flex-start', marginTop: space.xs }}>
              <Text variant="smallStrong" color="link">{descriptionExpanded ? 'Show less' : 'Read more'}</Text>
            </Pressable>
          ) : null}
        </View>
      ) : null}

      {product.gauges?.length > 0 ? (
        <Section title="Choose a size">
          <View accessibilityRole="radiogroup" style={{ flexDirection: 'row', flexWrap: 'wrap', gap: space.sm }}>
            {product.gauges.map((gauge) => (
              <SizeOption key={gauge.id} gauge={gauge} selected={selectedGauge?.id === gauge.id} onPress={() => { setSelectedGauge(gauge); setQuantity((q) => Math.max(1, Math.min(q, maxQty(gauge)))); }} />
            ))}
          </View>
        </Section>
      ) : (
        <Text color="inkSoft" style={{ marginTop: space.xl }}>This farmer has not listed sizes or prices yet.</Text>
      )}

      <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginTop: space.xl }}>
        <Text variant="heading">How many?</Text>
        <Quantity value={quantity} onChange={setQuantity} max={selectedGauge ? Math.max(1, maxQty(selectedGauge)) : 999} />
      </View>

      <Notice tone="success" icon={Truck} title="Doorstep delivery" style={{ marginTop: space.xl }}>
        Your order comes to your door. The farmer sets the delivery price after you order, and you see it before you pay.
      </Notice>

      {shopProducts.length > 0 ? (
        <Section title={`More from ${product.sellerName}`}>
          <Text variant="small" color="inkSoft" style={{ marginTop: -space.sm, marginBottom: space.md }}>
            One order comes from one shop, so add these to the same basket.
          </Text>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: space.sm }}>
            {shopProducts.map((item) => (
              <ShopProduct key={item.id} product={item} width={shopCardWidth} onPress={() => onOpenProduct?.(item)} />
            ))}
          </View>
          {onVisitSeller ? (
            <Button variant="soft" icon={Store} title="Visit the whole shop" onPress={() => onVisitSeller(product)} style={{ marginTop: space.md }} />
          ) : null}
        </Section>
      ) : null}

      <Section title="Seller reviews">
        {loadingReviews ? (
          <View style={{ gap: space.sm }}><Skeleton height={76} /><Skeleton height={76} /></View>
        ) : sellerReviews.length === 0 ? (
          <View style={{ flexDirection: 'row', gap: space.md, alignItems: 'center' }}>
            <MessageCircle size={20} color={ui.inkFaint} />
            <Text color="inkSoft" style={{ flex: 1 }}>Nobody has reviewed this seller yet.</Text>
          </View>
        ) : (
          <View style={{ gap: space.md }}>
            {displayedReviews.map((review) => (
              <Card key={review.id || review.Id}>
                <View style={{ flexDirection: 'row', justifyContent: 'space-between', gap: space.md }}>
                  <Text variant="bodyStrong" style={{ flex: 1 }} numberOfLines={1}>{review.buyerName || review.BuyerName || 'Verified buyer'}</Text>
                  <Text variant="label" color="inkSoft">{timeAgo(review.createdAt || review.CreatedAt)}</Text>
                </View>
                <View style={{ marginTop: 4 }}><Stars rating={review.rating || review.Rating || 0} /></View>
                {review.comment || review.Comment ? <Text variant="small" color="inkSoft" style={{ marginTop: space.sm }}>{review.comment || review.Comment}</Text> : null}
              </Card>
            ))}
            {sellerReviews.length > 3 ? (
              <Button size="sm" variant="soft" title={reviewsExpanded ? 'Show fewer reviews' : `Show ${sellerReviews.length - 3} more`} onPress={() => setReviewsExpanded(!reviewsExpanded)} />
            ) : null}
          </View>
        )}
      </Section>
    </Sheet>
  );
}
