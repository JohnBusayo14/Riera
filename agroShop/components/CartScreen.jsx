import React, { useState } from 'react';
import { ArrowRight, ShoppingBasket } from 'lucide-react-native';
import { useCart } from '../../context/CartContext';
import CheckoutTypeModal from '../components/CheckoutTypeModal';
import { Button, Card, EmptyState, Screen, space } from '../../components/ui';
import { BasketItem, BasketSummary } from './BasketItem';

/**
 * CART SCREEN
 * [2026-01-09] Calculations verified by backend via GPS.
 * [2026-01-19] Logistics handled by individual sellers.
 */
export default function CartScreen({ navigation }) {
  // Use global context instead of route.params to avoid non-serializable warnings
  const { cart, updateQty, removeFromCart } = useCart();
  const [isTypeModalVisible, setIsTypeModalVisible] = useState(false);

  // Instant removal without Alert
  const onRemove = (identifier) => {
    removeFromCart(identifier);
  };

  // Internal UI calculations for immediate feedback
  const subtotal = cart.reduce((sum, item) => sum + (item.price * item.quantity), 0);
  const totalWeight = cart.reduce((sum, item) => sum + ((item.weight || 0) * item.quantity), 0);

  const handleTypeSelect = (type) => {
    setIsTypeModalVisible(false);

    // Prepare items for the next screen
    const formattedItems = cart.map(item => ({
      productId: item.productId || item.id,
      gaugeId: item.gaugeId,
      quantity: item.quantity,
      name: item.name,
      price: item.price,
      image: item.image,
      gaugeLabel: item.gaugeLabel,
      weight: item.weight
    }));

    navigation.navigate(type === 'local' ? 'MarketplaceLocal' : 'MarketplaceInternational', {
      cartData: { items: formattedItems, subtotal, totalWeight },
      cartItems: formattedItems,
      totals: { subtotal, totalWeight }
    });
  };

  return (
    <Screen
      title="Your basket"
      subtitle={cart[0]?.sellerName ? `From ${cart[0].sellerName}` : undefined}
      footer={cart.length > 0 ? (
        <>
          <BasketSummary subtotal={subtotal} weight={totalWeight} />
          <Button title="Choose delivery" iconRight={ArrowRight} onPress={() => setIsTypeModalVisible(true)} style={{ marginTop: space.md }} />
        </>
      ) : null}
    >
      {cart.length === 0 ? (
        <EmptyState icon={ShoppingBasket} title="Your basket is empty" body="Add produce from the market to start an order." action="Browse the market" onAction={() => navigation.goBack()} />
      ) : (
        <Card>
          {cart.map((item, i) => {
            const itemKey = item.cartId || item.id;
            return (
              <BasketItem
                key={itemKey}
                divider={i > 0}
                item={item}
                quantity={item.quantity}
                onQuantity={(next) => updateQty(itemKey, next)}
                onRemove={() => onRemove(itemKey)}
              />
            );
          })}
        </Card>
      )}
      <CheckoutTypeModal visible={isTypeModalVisible} onClose={() => setIsTypeModalVisible(false)} onSelect={handleTypeSelect} />
    </Screen>
  );
}
