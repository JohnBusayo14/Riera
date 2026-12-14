import React from 'react';
import { Button as UIButton } from './ui';

/** Default-export form of the kit button, for the screens that import it here. */
export default function Button({ variant = 'primary', ...props }) {
  return <UIButton variant={variant === 'outline' ? 'secondary' : variant} {...props} />;
}
