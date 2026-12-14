import React from 'react';
import { View } from 'react-native';
import { ArrowRight, MapPin } from 'lucide-react-native';
import { useTheme } from '../context/ThemeContext';
import { money, orderRef, timeAgo } from '../utils/format';
import { getStatus } from '../utils/orderStatus';
import { Button, Card, Pill, RoadProgress, StatusPill, Text, space } from '../components/ui';

/** A job from readJob(): an offer to answer, or a delivery already under way. */
export default function MyOfferCard({ job, onPress }) {
  const { ui } = useTheme();
  return (
    <Card>
      <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start', gap: space.md }}>
        <View style={{ flex: 1 }}>
          <Text variant="title" numberOfLines={1} adjustsFontSizeToFit>{money(job.fee)}</Text>
          <Text variant="small" color="inkSoft">
            {[orderRef(job.orderId), timeAgo(job.createdAt)].filter(Boolean).join(' · ')}
          </Text>
        </View>
        {job.waiting ? <Pill label="New offer" tone="warning" /> : <StatusPill status={job.orderStatus} />}
      </View>
      {job.waiting ? null : <RoadProgress progress={getStatus(job.orderStatus).progress} style={{ marginTop: space.md }} />}
      <View style={{ flexDirection: 'row', gap: space.sm, marginTop: space.md }}>
        <MapPin size={18} color={ui.link} style={{ marginTop: 2 }} />
        <View style={{ flex: 1 }}>
          <Text variant="bodyStrong" numberOfLines={2}>{job.address}</Text>
          <Text variant="small" color="inkSoft" numberOfLines={1}>{job.title}</Text>
        </View>
      </View>
      <Button
        title={job.waiting ? 'See the offer' : 'Open delivery'}
        iconRight={ArrowRight}
        variant={job.waiting ? 'primary' : 'soft'}
        onPress={onPress}
        style={{ marginTop: space.lg }}
      />
    </Card>
  );
}
