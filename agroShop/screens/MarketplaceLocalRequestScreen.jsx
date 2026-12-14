import React, { useState, useEffect } from 'react';

import * as Location from 'expo-location';
import MarketplaceDestinationStep from '../components/MarketplaceDestinationStep';
import ReceiverStep from '../../order/components/ReceiverStep';
import MarketplaceQuoteStep from '../components/MarketplaceQuoteStep';

export default function MarketplaceLocalRequestScreen({ route, navigation, onBack }) {
  const { cartData } = route.params || {};

  // --- STATE MANAGEMENT ---
  const [ActiveStep, setActiveStep] = useState(1);

  const [FormData, setFormData] = useState({
    produce: 'Marketplace Purchase',
    weight: cartData?.totalWeight?.toString() || '0',
    items: cartData?.items || [],
    pickup: 'Agro Central Hub',
    dropoff: 'Fetching location...',
    latitude: null,
    longitude: null,
    receiverName: '',
    receiverPhone: '',
  });

  // --- LOCATION LOGIC ---
  // Without GPS the address is typed by hand, so never leave the "fetching" placeholder behind.
  const ClearPlaceholder = () => setFormData(Prev => ({ ...Prev, dropoff: Prev.dropoff === 'Fetching location...' ? '' : Prev.dropoff }));

  const GetUserLocation = async () => {
    try {

      let { status } = await Location.requestForegroundPermissionsAsync();

      if (status !== 'granted') {
        ClearPlaceholder();
        return;
      }

      let CurrentPos = await Location.getCurrentPositionAsync({
        accuracy: Location.Accuracy.High,
      });

      let GeoResult = await Location.reverseGeocodeAsync({
        latitude: CurrentPos.coords.latitude,
        longitude: CurrentPos.coords.longitude,
      });

      if (GeoResult.length === 0) ClearPlaceholder();
      else {
        const Addr = GeoResult[0];
        const ReadableAddress = `${Addr.name || ''} ${Addr.street || ''}, ${Addr.city || Addr.subregion || ''}`.trim();

        setFormData(Prev => ({
          ...Prev,
          dropoff: ReadableAddress,
          latitude: CurrentPos.coords.latitude,
          longitude: CurrentPos.coords.longitude
        }));
      }
    } catch (Error) {
      console.warn("Location Error:", Error);
      ClearPlaceholder();
    }
  };

  useEffect(() => {
    GetUserLocation();
    // fetchWalletBalance() logic here...
  }, []);

  // An address typed by hand has no coordinates, and without them a driver cannot be priced.
  // Looked up while the buyer fills in the receiver. If it fails, the server tries next.
  const LocateTypedAddress = async (Address) => {
    try {
      const [Place] = await Location.geocodeAsync(`${Address}, Nigeria`);
      if (!Place) return;
      setFormData(Prev => (Prev.dropoff === Address && !Prev.latitude
        ? { ...Prev, latitude: Place.latitude, longitude: Place.longitude }
        : Prev));
    } catch (Error) {
      console.warn("Address lookup failed:", Error);
    }
  };

  // --- NAVIGATION ---
  const HandleNextStep = () => {
    if (ActiveStep === 1 && !FormData.latitude) LocateTypedAddress(FormData.dropoff);
    setActiveStep((s) => Math.min(3, s + 1));
  };
const handleTopUp = (shortfall) => navigation.navigate('AddFunds', { amount: shortfall });
  const HandlePrevStep = () => {
    if (ActiveStep > 1) setActiveStep(ActiveStep - 1);
    else if (onBack) onBack();
    else navigation.goBack();
  };

  if (ActiveStep === 1) {
    return (
      <MarketplaceDestinationStep
        Form={FormData}
        setForm={setFormData}
        onNext={HandleNextStep}
        onBack={HandlePrevStep}
        onRefreshLocation={GetUserLocation}
      />
    );
  }
  if (ActiveStep === 2) {
    return <ReceiverStep form={FormData} setForm={setFormData} onNext={HandleNextStep} onBack={HandlePrevStep} />;
  }
  return (
    <MarketplaceQuoteStep
      form={FormData}
      cartData={cartData}
      navigation={navigation}
      onTopUp={handleTopUp}
      activeStep={ActiveStep}
      onBack={HandlePrevStep}
      onEdit={() => setActiveStep(1)}
    />
  );
}
