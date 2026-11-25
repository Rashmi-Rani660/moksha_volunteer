import React from 'react';
import { BrandLockup } from '../brand';

/** Logo and "A Namo Gange Trust Initiative" line, sized the same on My Tasks, Schedule, Notifications and Profile. */
export const TabBrandLockup: React.FC = () => (
  <BrandLockup
    logoWidth={120}
    showGlow={true}
    compact={true}
    showTagline={false}
    boldTrust={true}
    metrics={{ trustSize: 10, trustGap: 0, dividerWidth: 110, dividerGapTop: 1, dividerGapBottom: 0 }}
  />
);
