import React from 'react';
import { BadgeCheck, BadgePlus, Crown, Shield, Sparkles } from 'lucide-react-native';
import { Pill } from '../../components/ui';

const TIERS = [
  ['platinum', { label: 'Platinum', tone: 'beet', icon: Sparkles }],
  ['gold', { label: 'Gold', tone: 'warning', icon: Crown }],
  ['silver', { label: 'Silver', tone: 'info', icon: Shield }],
  ['bronze', { label: 'Bronze', tone: 'danger', icon: BadgeCheck }],
];

/** Seller standing. Anything the API does not rank yet shows as a new seller. */
export default function TierPill({ tier, style }) {
  const key = String(tier || '').toLowerCase();
  const match = TIERS.find(([name]) => key.includes(name));
  return <Pill {...(match ? match[1] : { label: 'New seller', tone: 'success', icon: BadgePlus })} style={style} />;
}
