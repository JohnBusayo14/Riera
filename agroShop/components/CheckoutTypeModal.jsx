import React from 'react';
import { Plane, Truck } from 'lucide-react-native';
import { Row, RowGroup, Sheet } from '../../components/ui';

export default function CheckoutTypeModal({ visible, onClose, onSelect }) {

  // --- UI THEME MAPPING ---

  /**
   * Helper: Handlers selection and automatically closes the modal
   */
  const handleSelection = (type) => {
    onSelect(type); // Pass the value up to the parent
    onClose();      // Immediately hide the modal
  };

  return (
    <Sheet visible={visible} onClose={onClose} title="Where is it going?">
      <RowGroup>
        <Row icon={Truck} tone="success" title="Within Nigeria" subtitle="Delivered by road to your address" onPress={() => handleSelection('local')} />
        <Row icon={Plane} tone="info" title="Outside Nigeria" subtitle="Export shipping to another country" onPress={() => handleSelection('international')} />
      </RowGroup>
    </Sheet>
  );
}
