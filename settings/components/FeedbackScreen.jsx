import React, { useState } from 'react';
import { Platform } from 'react-native';
import apiClient from '../../services/apiClient';
import RatingInput from '../../components/RatingInput';
import { Button, FieldShell, Notice, Screen, Segmented, Text, space } from '../../components/ui';
import { emailSupport } from '../support';
import MessageSent from './MessageSent';

// The ids are the category names the API expects.
const CATEGORIES = [
  { id: 'Suggestion', label: 'An idea' },
  { id: 'Bug Report', label: 'A fault' },
  { id: 'Praise', label: 'A thank you' },
];

export default function FeedbackScreen() {
  const [rating, setRating] = useState(0);
  const [category, setCategory] = useState('Suggestion');
  const [message, setMessage] = useState('');
  const [problem, setProblem] = useState(null); // null | 'incomplete' | 'failed'
  const [reason, setReason] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [sent, setSent] = useState(false);

  const handleSubmit = async () => {
    if (!rating || !message.trim()) { setProblem('incomplete'); return; }
    setProblem(null);
    setSubmitting(true);
    try {
      await apiClient.post('/feedback', { rating, category, comment: message, platform: Platform.OS });
      setSent(true);
    } catch (error) {
      setReason(error.response?.status === 429 ? error.response.data?.message : '');
      setProblem('failed');
    } finally {
      setSubmitting(false);
    }
  };

  if (sent) return <MessageSent title="Thank you" body="We read every message and use it to make the app better." />;

  return (
    <Screen title="Send feedback" footer={<Button title="Send" loading={submitting} onPress={handleSubmit} />}>
      {problem === 'incomplete' && !(rating && message.trim()) ? (
        <Notice tone="danger" style={{ marginBottom: space.lg }}>{rating ? 'Write a short message first.' : 'Tap a star and write a short message first.'}</Notice>
      ) : null}
      {problem === 'failed' ? (
        <Notice
          tone="danger"
          title="We couldn't send it"
          action="Send it by email instead"
          onAction={() => emailSupport(`App feedback: ${category}`, `${message}\n\nRating: ${rating} of 5`)}
          style={{ marginBottom: space.lg }}
        >
          {reason || 'Your message is still here.'}
        </Notice>
      ) : null}
      <FieldShell label="This is">
        <Segmented options={CATEGORIES} value={category} onChange={setCategory} />
      </FieldShell>
      <Text variant="heading" align="center" style={{ marginTop: space.md, marginBottom: space.md }}>How is the app working for you?</Text>
      <RatingInput rating={rating} onRating={setRating} review={message} onReview={setMessage} reviewLabel="Your message" placeholder="Tell us what you like or what we should change" />
    </Screen>
  );
}
