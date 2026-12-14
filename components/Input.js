import React from 'react';
import { Field } from './ui';

/** Default-export form of the kit field, for the screens that import it here. */
export default function Input({ leftIcon, icon, ...props }) {
  return <Field icon={icon || leftIcon} {...props} />;
}
