import React, { useState } from 'react';
import { Image } from 'react-native';
import { STAFF, useStaff } from './staff';
import { DefaultAvatar } from './ProfileIcons';

/**
 * The signed-in staff member's photo from the backend (avatarUrl). Falls back to the default
 * illustrated avatar when there is no photo or the picture cannot be loaded.
 */
export const StaffAvatar: React.FC<{ size: number }> = ({ size }) => {
  useStaff();
  const [failedUrl, setFailedUrl] = useState<string | null>(null);
  const url = STAFF.avatarUrl;

  if (!url || failedUrl === url) {
    return <DefaultAvatar size={size} />;
  }
  return (
    <Image
      source={{ uri: url }}
      onError={() => setFailedUrl(url)}
      style={{ width: size, height: size, borderRadius: size / 2 }}
      resizeMode="cover"
      accessibilityLabel={STAFF.name}
    />
  );
};
