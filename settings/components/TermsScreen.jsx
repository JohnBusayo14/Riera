import React from 'react';
import { Scale } from 'lucide-react-native';
import { BRAND } from '../../components/ui';
import LegalPage from './LegalPage';

const SECTIONS = [
  { title: '1. Marketplace facilitation', body: `${BRAND.name} provides a digital marketplace for agricultural produce, livestock, and farm inputs. While we verify sellers, ${BRAND.name} acts as a facilitator; the legal contract for sale is directly between the Buyer and the Seller.` },
  { title: '2. Seller obligations', body: 'Sellers must provide accurate descriptions, high-quality images, and honest pricing in naira (NGN). You are responsible for ensuring all produce meets health and safety standards. Misrepresentation of grade or origin may result in account suspension.' },
  { title: '3. Secure trading and escrow', body: `To protect our community, payments are held in the ${BRAND.name} Secure Wallet until the buyer confirms receipt of goods in the agreed condition. We utilize advanced encryption to ensure naira transactions remain private and secure.` },
  { title: '4. Logistics and delivery', body: `Delivery terms are determined at the point of sale. Sellers using ${BRAND.name}-integrated logistics must adhere to specific packaging guidelines to prevent spoilage. Liability for goods in transit is governed by our integrated carrier agreements.` },
  { title: '5. Dispute resolution', body: `In the event of quality discrepancies or non-delivery, ${BRAND.name} provides a mediation service. Claims must be filed within 24 hours of delivery for perishable goods and 72 hours for non-perishable inputs.` },
];

export default function TermsScreen() {
  return (
    <LegalPage
      title="Terms and conditions"
      icon={Scale}
      updated="Effective: February 2026"
      intro={`Welcome to the ${BRAND.name} Marketplace. By trading, selling, or purchasing agricultural goods and services on our platform, you agree to comply with our community standards and transactional protocols.`}
      sections={SECTIONS}
      closing="Building a transparent and prosperous African agricultural future."
    />
  );
}
