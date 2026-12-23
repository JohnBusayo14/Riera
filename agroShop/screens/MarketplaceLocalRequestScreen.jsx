import React, { useState, useEffect } from 'react';

import * as Location from 'expo-location';
import MarketplaceDestinationStep from '../components/MarketplaceDestinationStep';
import ReceiverStep from '../../order/components/ReceiverStep';
import MarketplaceQuoteStep from '../components/MarketplaceQuoteStep';
import { joinAddress, mapAddress, matchState } from '../../utils/nigeria';

export default function MarketplaceLocalRequestScreen({ route, navigation, onBack }) {
  const { cartData } = route.params || {};

  // --- STATE MANAGEMENT ---
  const [ActiveStep, setActiveStep] = useState(1);
  const [Locating, setLocating] = useState(false);

  const [FormData, setFormData] = useState({
    produce: 'Marketplace Purchase',
    weight: cartData?.totalWeight?.toString() || '0',
    items: cartData?.items || [],
    pickup: 'Agro Central Hub',
    // The doorstep in parts. `dropoff` is the whole address the order is sent with.
    street: '',
    town: '',
    state: '',
    landmark: '',
    dropoff: '',
    latitude: null,
    longitude: null,
    receiverName: '',
    receiverPhone: '',
  });

  // --- LOCATION LOGIC ---
  // Fills in what the phone knows. The buyer can still correct every part.
  const GetUserLocation = async () => {
    setLocating(true);
    try {
      const { status } = await Location.requestForegroundPermissionsAsync();
      if (status !== 'granted') return;

      const CurrentPos = await Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.High });
      const [Addr] = await Location.reverseGeocodeAsync({
        latitude: CurrentPos.coords.latitude,
        longitude: CurrentPos.coords.longitude,
      });

      setFormData((Prev) => ({
        ...Prev,
        street: Addr ? [Addr.streetNumber, Addr.street || Addr.name].filter(Boolean).join(' ') || Prev.street : Prev.street,
        town: Addr?.district || Addr?.city || Addr?.subregion || Prev.town,
        state: matchState(Addr?.region) || Prev.state,
        latitude: CurrentPos.coords.latitude,
        longitude: CurrentPos.coords.longitude,
      }));
    } catch (Error) {
      console.warn('Location Error:', Error);
    } finally {
      setLocating(false);
    }
  };

  useEffect(() => {
    GetUserLocation();
  }, []);

  // A typed address has no coordinates, and without them a driver cannot be priced.
  // Looked up while the buyer fills in the receiver. If it fails, the server tries next.
  const LocateTypedAddress = async (Address) => {
    try {
      const [Place] = await Location.geocodeAsync(`${Address}, Nigeria`);
      if (!Place) return;
      setFormData((Prev) => (mapAddress(Prev) === Address && !Prev.latitude
        ? { ...Prev, latitude: Place.latitude, longitude: Place.longitude }
        : Prev));
    } catch (Error) {
      console.warn('Address lookup failed:', Error);
    }
  };

  // --- NAVIGATION ---
  const HandleNextStep = () => {
    if (ActiveStep === 1) {
      setFormData((Prev) => ({ ...Prev, dropoff: joinAddress(Prev) }));
      if (!FormData.latitude) LocateTypedAddress(mapAddress(FormData));
    }
    setActiveStep((s) => Math.min(3, s + 1));
  };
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
        locating={Locating}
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
      activeStep={ActiveStep}
      onBack={HandlePrevStep}
      onEdit={() => setActiveStep(1)}
    />
  );
}
