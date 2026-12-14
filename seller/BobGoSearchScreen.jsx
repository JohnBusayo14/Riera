import React, { useCallback, useEffect, useState } from 'react';
import { View } from 'react-native';
import { PackageX, Truck, WifiOff } from 'lucide-react-native';
import apiClient from '../services/apiClient';
import ProfessionalModal from '../components/ProfessionalModal';
import { money, orderRef } from '../utils/format';
import { EmptyState, Row, RowGroup, Screen, SkeletonList, Text, space } from '../components/ui';

/** Courier quotes for an order. Choosing one hands it back to the order page. */
export default function BobGoSearchScreen({ route, navigation }) {
  const { orderId } = route.params || {};
  const [loading, setLoading] = useState(true);
  const [failed, setFailed] = useState(false);
  const [rates, setRates] = useState([]);
  const [chosen, setChosen] = useState(null);

  const fetchRates = useCallback(async () => {
    setLoading(true);
    setFailed(false);
    try {
      const res = await apiClient.post(`/orders/seller/fetch-shipping-rates/${orderId}`);
      setRates(res.data.rates || []);
    } catch (err) {
      console.error('Fetch Error:', err);
      setFailed(true);
    } finally {
      setLoading(false);
    }
  }, [orderId]);

  useEffect(() => { fetchRates(); }, [fetchRates]);

  return (
    <Screen title="Courier quotes" subtitle={`Order ${orderRef(orderId)}`}>
      {loading ? <SkeletonList count={4} height={76} /> : rates.length ? (
        <View style={{ gap: space.md }}>
          <Text color="inkSoft">Prices include VAT. Choose one to book the collection.</Text>
          <RowGroup>
            {rates.map((rate, i) => (
              <Row
                key={i}
                icon={Truck}
                title={rate.carrier_name || rate.service_level?.name || 'Courier'}
                subtitle={[rate.service_name, rate.delivery_estimate].filter(Boolean).join(' · ') || undefined}
                value={money(rate.rate)}
                onPress={() => setChosen(rate)}
              />
            ))}
          </RowGroup>
        </View>
      ) : failed ? (
        <EmptyState icon={WifiOff} title="We couldn't get quotes" body="Check the delivery address and your connection." action="Try again" onAction={fetchRates} />
      ) : (
        <EmptyState icon={PackageX} title="No couriers on this route" body="Try again later or find a driver instead." action="Try again" onAction={fetchRates} />
      )}
      <ProfessionalModal
        visible={!!chosen}
        onClose={() => setChosen(null)}
        type="info"
        title="Book this courier?"
        message={chosen ? `${chosen.carrier_name || chosen.service_level?.name || 'Courier'} for ${money(chosen.rate)}.` : ''}
        buttons={[
          { text: 'Not yet', style: 'cancel' },
          { text: 'Book it', onPress: () => navigation.popTo('SellerOrderDetails', { orderId, selectedRider: chosen }) },
        ]}
      />
    </Screen>
  );
}
