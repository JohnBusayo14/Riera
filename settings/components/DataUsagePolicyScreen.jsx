import React from 'react';
import { Database } from 'lucide-react-native';
import { BRAND } from '../../components/ui';
import LegalPage from './LegalPage';

const SECTIONS = [
  { title: 'Marketplace optimization', body: 'We analyze trading patterns, seasonal crop availability, and pricing trends to provide better market insights. This data is aggregated to help farmers and buyers make informed decisions on supply and demand.' },
  { title: 'Offline resilience', body: `${BRAND.name} utilizes advanced local caching (AsyncStorage) to store your product catalogs and recent trades. This ensures the marketplace remains accessible for farmers even in areas with unstable rural connectivity.` },
  { title: 'Verification services', body: "We collect device identifiers and hardware specs to prevent fraudulent bot activity and verify marketplace participants. This technical data helps us ensure that every 'Verified Seller' is a legitimate business entity." },
  { title: 'Supply chain transparency', body: 'Location data is utilized during active logistics legs to provide the "Farm-to-Fork" transparency buyers expect. This data is archived once the trade is closed and receipt is confirmed.' },
];

export default function DataUsagePolicyScreen() {
  return (
    <LegalPage
      title="Data usage policy"
      icon={Database}
      updated="Version 1.2, February 2026"
      intro={`This policy outlines how technical information is utilized to optimize the ${BRAND.name} Marketplace and ensure the reliability of agricultural trade.`}
      sections={SECTIONS}
    />
  );
}
