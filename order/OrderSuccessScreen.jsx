import React, { useEffect } from 'react';
import { BackHandler, View } from 'react-native';
import LottieView from 'lottie-react-native';
import { useNavigation, useRoute } from '@react-navigation/native';
import { Truck } from 'lucide-react-native';
import { Button, Card, KeyValue, Screen, TearLine, Text, space } from '../components/ui';
import { money, orderRef } from '../utils/format';
import { sellerDelivers } from '../utils/delivery';

export default function OrderSuccessScreen() {
  const Navigation = useNavigation();
  const { OrderId, TotalAmount, Summary, order, Unpaid } = useRoute().params || {};
  // Market orders send OrderId and TotalAmount; delivery requests send `order`.
  const Id = OrderId || order?.id;
  const Total = TotalAmount ?? Summary?.total ?? order?.estimatedCost;

  // Reset so "back" cannot return to a checkout that is already done.
  const GoTo = (...routes) => Navigation.reset({ index: routes.length, routes: [{ name: 'DrawerRoot' }, ...routes] });
  const HandleDismiss = () => GoTo();

  useEffect(() => {
    const sub = BackHandler.addEventListener('hardwareBackPress', () => { HandleDismiss(); return true; });
    return () => sub.remove();
  }, []);

  return (
    <Screen
      header={null}
      footer={(
        <View style={{ gap: space.sm }}>
          {Id && Id !== 'PENDING' ? (
            <Button title="Follow this order" icon={Truck} onPress={() => GoTo({ name: 'TrackingScreen', params: { orderId: Id } })} />
          ) : null}
          <Button title="Back to home" variant="soft" onPress={HandleDismiss} />
        </View>
      )}
      contentStyle={{ justifyContent: 'center', paddingVertical: space.xxxl }}
    >
      <View style={{ alignItems: 'center' }} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
        <LottieView source={require('../assets/lottie/order-success.json')} autoPlay loop={false} style={{ width: 170, height: 170 }} />
      </View>
      <Text variant="display" align="center" accessibilityRole="header">{Unpaid ? 'Order sent' : 'Order placed'}</Text>
      <Text color="inkSoft" align="center" style={{ marginTop: space.sm, marginBottom: space.xl }}>
        {order ? 'We are matching you with a driver.'
          : Unpaid ? 'You have not paid anything yet. The farmer checks your order and sets the delivery price, then we ask you to pay.'
          : sellerDelivers(Summary) ? 'The farmer has been told that you want them to deliver. You can call them from the order page.'
            : 'The farmer has been told. We will let you know when they accept.'}
      </Text>
      <Card>
        <KeyValue label="Order number" value={Id && Id !== 'PENDING' ? orderRef(Id) : 'On its way'} />
        {Unpaid ? <KeyValue label="Delivery" value="Set by the farmer" /> : null}
        {Summary?.shipping != null ? <KeyValue label="Delivery" value={sellerDelivers(Summary) ? 'Agree with the farmer' : money(Summary.shipping)} /> : null}
        {Summary?.discount > 0 ? <KeyValue label="Discount" value={money(-Summary.discount)} color="success" /> : null}
        <TearLine />
        <KeyValue strong label={Unpaid ? 'Goods' : 'Paid from wallet'} value={money(Total)} />
      </Card>
    </Screen>
  );
}
