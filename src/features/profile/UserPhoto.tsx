import React, { useState } from 'react';
import { Image, StyleSheet, View } from 'react-native';
import { DefaultAvatar } from './ProfileIcons';
import { toAbsoluteUrl } from './staff';
import { cdnMirror, preferMirror, switchToMirror } from '../messages/teamChat';

/** A blank or junk value from the API ("null", "undefined", "") means there is no photo. */
const photoUrl = (url?: string | null): string => {
  const value = typeof url === 'string' ? url.trim() : '';
  if (!value || /^(null|undefined|false)$/i.test(value)) {
    return '';
  }
  return /^(https?:|file:|content:|data:image\/)/i.test(value) ? value : toAbsoluteUrl(value);
};

interface UserPhotoProps {
  /** The person's profile photo from the API (avatarUrl); may be blank. */
  url?: string | null;
  size: number;
  /** Read out by screen readers. */
  label?: string;
  /** Called once the photo could not be loaded at all (the default avatar shows instead). */
  onFail?: () => void;
}

/**
 * A staff member's or volunteer's round profile photo. When the photo will not load it tries
 * Cloudinary's second address once; when there is no photo, or that fails too, the app's default
 * avatar shows. A new link (the person changed their photo) is tried again from the start.
 */
export const UserPhoto: React.FC<UserPhotoProps> = ({ url, size, label, onFail }) => {
  const full = photoUrl(url);
  const mirror = full ? cdnMirror(full) : '';
  const hasMirror = !!mirror && mirror !== full;
  const startStep = hasMirror && preferMirror() ? 1 : 0;
  // 0 = main address, 1 = mirror, 2 = gave up (default avatar). Tied to the link it was for.
  const [state, setState] = useState<{ url: string; step: 0 | 1 | 2 }>({ url: full, step: startStep });
  const step = state.url === full ? state.step : startStep;
  const round = { width: size, height: size, borderRadius: size / 2 };

  if (!full || step === 2) {
    return (
      <View style={[round, styles.clip]} accessibilityLabel={label}>
        <DefaultAvatar size={size} />
      </View>
    );
  }
  return (
    <Image
      source={{ uri: step === 1 ? mirror : full }}
      style={round}
      resizeMode="cover"
      accessibilityLabel={label}
      onError={() => {
        if (step === 0 && hasMirror) {
          switchToMirror();
          setState({ url: full, step: 1 });
        } else {
          setState({ url: full, step: 2 });
          onFail?.();
        }
      }}
    />
  );
};

const styles = StyleSheet.create({
  clip: { overflow: 'hidden' },
});
