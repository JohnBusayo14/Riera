import React, { useState } from 'react';
import { Platform, View } from 'react-native';
import apiClient from '../../services/apiClient';
import { Button, Choice, Field, FieldShell, Notice, Screen, space } from '../../components/ui';
import { emailSupport } from '../support';
import MessageSent from './MessageSent';

// The ids are the problem types the API expects.
const ISSUE_TYPES = [
  { id: 'App Bug', label: 'The app is not working' },
  { id: 'Payment Issue', label: 'Payment or wallet' },
  { id: 'Tracking Error', label: 'Tracking is wrong' },
  { id: 'Other', label: 'Something else' },
];

export default function ReportProblemScreen() {
  const [issueType, setIssueType] = useState('App Bug');
  const [description, setDescription] = useState('');
  const [error, setError] = useState('');
  const [failed, setFailed] = useState(false);
  const [reason, setReason] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [sent, setSent] = useState(false);

  const handleSubmit = async () => {
    if (!description.trim()) { setError('Describe what went wrong.'); return; }
    setFailed(false);
    setSubmitting(true);
    try {
      await apiClient.post('/support/report-problem', {
        type: issueType,
        description,
        platform: Platform.OS,
        timestamp: new Date().toISOString(),
      });
      setSent(true);
    } catch (e) {
      setReason(e.response?.status === 429 ? e.response.data?.message : '');
      setFailed(true);
    } finally {
      setSubmitting(false);
    }
  };

  if (sent) return <MessageSent title="Report sent" body="Thank you. Our technical team will look into it." />;

  return (
    <Screen title="Report a fault" footer={<Button title="Send report" loading={submitting} onPress={handleSubmit} />}>
      {failed ? (
        <Notice
          tone="danger"
          title="We couldn't send it"
          action="Send it by email instead"
          onAction={() => emailSupport(`App problem: ${issueType}`, `${description}\n\nPhone: ${Platform.OS}`)}
          style={{ marginBottom: space.lg }}
        >
          {reason || 'Your report is still here.'}
        </Notice>
      ) : null}
      <FieldShell label="What is the problem with?">
        <View accessibilityRole="radiogroup" style={{ gap: space.sm }}>
          {ISSUE_TYPES.map((type) => (
            <Choice key={type.id} title={type.label} selected={issueType === type.id} onPress={() => setIssueType(type.id)} />
          ))}
        </View>
      </FieldShell>
      <Field
        label="What happened?"
        multiline
        maxLength={1500}
        placeholder="What were you doing, and what went wrong?"
        value={description}
        error={error}
        onChangeText={(text) => { setDescription(text); setError(''); }}
      />
    </Screen>
  );
}
