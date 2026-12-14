import React from 'react';
import { Card, KeyValue, TearLine } from '../../components/ui';
import { money } from '../../utils/format';

/** A waybill-style bill: cost lines, a tear line, then the total and the wallet paying for it. */
export default function PriceSummary({ lines, total, totalLabel = 'Total to pay', balance, children }) {
  const short = balance != null && balance < total;
  return (
    <Card>
      {lines.filter(Boolean).map(([label, value, color]) => <KeyValue key={label} label={label} value={value} color={color} />)}
      {children}
      <TearLine />
      <KeyValue strong label={totalLabel} value={money(total)} />
      {balance != null ? <KeyValue label="In your wallet" value={money(balance)} color={short ? 'danger' : undefined} /> : null}
    </Card>
  );
}
