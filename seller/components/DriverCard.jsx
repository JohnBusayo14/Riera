import React, { useEffect, useState } from 'react';
import { View } from 'react-native';
import { BadgeCheck, MapPin, Send, Star, Truck, User } from 'lucide-react-native';
import { useTheme } from '../../context/ThemeContext';
import apiClient from '../../services/apiClient';
import { getValidUri } from '../../utils/helpers';
import { vehicleLabel } from '../../utils/vehicles';
import { Button, Card, Photo, Text, space } from '../../components/ui';

const Fact = ({ icon: Icon, children }) => {
  const { ui } = useTheme();
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 5 }}>
      <Icon size={15} color={ui.inkSoft} />
      <Text variant="small" color="inkSoft">{children}</Text>
    </View>
  );
};

/** A driver the seller can send an offer to. `waiting` shows the one who already has it. */
export default function DriverCard({ item, onPress, busy, disabled, waiting = false }) {
  const { ui } = useTheme();
  const [details, setDetails] = useState(null);
  const driverId = item?.Id || item?.id;

  useEffect(() => {
    if (!driverId) return undefined;
    let active = true;
    apiClient.get(`/driver/admin/driver-details/${driverId}`, { _silent: true })
      .then(({ data }) => { if (active) setDetails(data); })
      .catch(() => {}); // Extras only: the card still works with what the search returned.
    return () => { active = false; };
  }, [driverId]);

  const name = item?.Name || item?.name || 'Driver';
  const vehicle = vehicleLabel(item?.VehicleType || item?.vehicleType || details?.verification?.vehicleType) || 'Vehicle not set';
  const rating = Number(item?.Rating ?? item?.rating ?? details?.averageRating) || 0;
  const distance = item?.CalculatedDistance ?? item?.calculatedDistance ?? item?.distanceKm;
  const verified = item?.isVerified || details?.isVerified || details?.verification?.status === 'Approved';
  const picture = item?.ProfilePictureUrl || item?.profilePictureUrl || details?.verification?.profileImage;

  return (
    <Card>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.md }}>
        <Photo uri={getValidUri(picture)} icon={User} round={28} style={{ width: 56, height: 56 }} />
        <View style={{ flex: 1 }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
            <Text variant="bodyStrong" numberOfLines={1} style={{ flexShrink: 1 }}>{name}</Text>
            {verified ? <BadgeCheck size={18} color={ui.success} accessibilityLabel="Verified" /> : null}
          </View>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', columnGap: space.md, rowGap: 2, marginTop: 4 }}>
            <Fact icon={Truck}>{vehicle.replace(/_/g, ' ')}</Fact>
            <Fact icon={Star}>{rating ? rating.toFixed(1) : 'New'}</Fact>
            {distance != null ? <Fact icon={MapPin}>{`${Number(distance).toFixed(1)} km away`}</Fact> : null}
          </View>
        </View>
      </View>
      <Button
        title={waiting ? 'Cancel this offer' : 'Send offer'}
        icon={waiting ? undefined : Send}
        variant={waiting ? 'danger' : 'primary'}
        loading={busy}
        disabled={disabled}
        onPress={onPress}
        style={{ marginTop: space.lg }}
      />
    </Card>
  );
}
