import React from 'react';
import { Lock } from 'lucide-react-native';
import { BRAND } from '../../components/ui';
import LegalPage from './LegalPage';

const SECTIONS = [
  { title: '1. Marketplace data collection', body: 'We collect details necessary for secure trade, including your name, business registration (for sellers), farm location, and product catalogs. We also collect transactional data to ensure safe payment processing in naira (NGN).' },
  { title: '2. Usage of information', body: `Your data allows us to verify marketplace participants, connect buyers with sellers, optimize transport routes for fresh produce, and provide escrow protection through the ${BRAND.name} Wallet.` },
  { title: '3. Transparency and sharing', body: 'Buyer contact and delivery details are shared with Sellers and logistics partners only once a trade is confirmed. We never sell your personal agricultural data or trading history to external marketing firms.' },
  { title: '4. Financial and location security', body: 'Wallet transactions are secured with bank-grade encryption. Real-time location tracking for produce shipments is only accessible to the parties involved in the specific transaction and is deleted after delivery completion.' },
  { title: '5. Data sovereignty', body: 'You retain full control over your marketplace profile. You can update your business details, download your trading history, or request account deletion at any time via the Account Settings.' },
];

export default function PrivacyPolicyScreen() {
  return (
    <LegalPage
      title="Privacy policy"
      icon={Lock}
      updated="Last updated: February 2026"
      intro={`At ${BRAND.name}, we protect the data that powers African agriculture. This policy explains how we handle your information across our marketplace, wallet, and logistics network.`}
      sections={SECTIONS}
      closing="We process your data transparently and securely."
    />
  );
}
