import React, { useState } from 'react';
import { View } from 'react-native';
import { ArrowRight } from 'lucide-react-native';
import RatingInput from './RatingInput';
import { Button, Sheet, Steps, Text, space } from './ui';

export default function MutualRatingModal({
  visible,
  onClose,
  onSubmit,
  sellerName,
  driverName = 'the driver',
  rateDriver = true, // false when the farmer delivered, so there is only one person to rate
  loading = false,
}) {
  const [currentStep, setCurrentStep] = useState(1); // 1 = Rate Seller, 2 = Rate Driver

  // Seller rating
  const [sellerRating, setSellerRating] = useState(0);
  const [sellerReview, setSellerReview] = useState('');

  // Driver rating
  const [driverRating, setDriverRating] = useState(0);
  const [driverReview, setDriverReview] = useState('');

  const handleNext = () => {
    if (sellerRating === 0) return;
    setCurrentStep(2);
  };

  const handleBack = () => {
    setCurrentStep(1);
  };

  const handleSubmit = () => {
    if (sellerRating === 0 || (rateDriver && driverRating === 0)) return;
    onSubmit({
      sellerRating,
      sellerReview,
      driverRating,
      driverReview,
    });
  };

  const handleReset = () => {
    setCurrentStep(1);
    setSellerRating(0);
    setSellerReview('');
    setDriverRating(0);
    setDriverReview('');

  };

  const onSeller = currentStep === 1;

  return (
    <Sheet
      visible={visible}
      onClose={() => { handleReset(); onClose(); }}
      title={onSeller ? 'Rate the farmer' : 'Rate the driver'}
      footer={!rateDriver ? (
        <Button title="Confirm and pay" disabled={sellerRating === 0} loading={loading} onPress={handleSubmit} />
      ) : onSeller ? (
        <Button title="Next: the driver" iconRight={ArrowRight} disabled={sellerRating === 0} onPress={handleNext} />
      ) : (
        <View style={{ flexDirection: 'row', gap: space.md }}>
          <Button title="Back" variant="soft" onPress={handleBack} />
          <Button grow title="Confirm and pay" disabled={driverRating === 0} loading={loading} onPress={handleSubmit} />
        </View>
      )}
    >
      {rateDriver ? <Steps current={currentStep} total={2} /> : null}
      <Text align="center" color="inkSoft" style={{ marginVertical: space.lg }}>
        {!rateDriver ? `How were the produce and delivery from ${sellerName}?` : onSeller ? `How was the produce from ${sellerName}?` : `How was the delivery by ${driverName}?`}
      </Text>
      {onSeller ? (
        <RatingInput key="seller" rating={sellerRating} onRating={setSellerRating} review={sellerReview} onReview={setSellerReview} placeholder="Quality, freshness, packing" />
      ) : (
        <>
          <RatingInput key="driver" rating={driverRating} onRating={setDriverRating} review={driverReview} onReview={setDriverReview} placeholder="Timing, care, communication" />
          <Text variant="small" color="inkSoft">The driver is paid now. The farmer is paid once they rate you.</Text>
        </>
      )}
    </Sheet>
  );
}
