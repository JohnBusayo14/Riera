import React from 'react';
import { Linking } from 'react-native';
import Toast from 'react-native-toast-message';
import { FileText } from 'lucide-react-native';
import { Pill, Row, RowGroup, Section, Text, space } from '../../components/ui';
import { getValidUri } from '../../utils/helpers';

/** Customs papers for an export. Shows only documents the server returned for this order. */
export default function DocumentSection({ docs, isInternational }) {
  if (!isInternational || !docs?.length) return null;

  const handleOpen = (doc) => {
    const url = getValidUri(doc.url || doc.fileUrl);
    if (url) Linking.openURL(url).catch(() => Toast.show({ type: 'error', text1: "We couldn't open the file", text2: 'Please try again later.' }));
    else Toast.show({ type: 'info', text1: 'Not ready yet', text2: 'The customs agents are still preparing this document.' });
  };

  return (
    <Section title="Customs documents">
      <RowGroup>
        {docs.map((doc, index) => (
          <Row
            key={doc.id || index}
            icon={FileText}
            title={doc.title}
            onPress={() => handleOpen(doc)}
            right={doc.status ? <Pill label={doc.status} tone={doc.status === 'Verified' ? 'success' : 'warning'} /> : undefined}
          />
        ))}
      </RowGroup>
      <Text variant="small" color="inkSoft" style={{ marginTop: space.sm }}>We share these with the destination port for you.</Text>
    </Section>
  );
}
