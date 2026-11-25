import React, { useState } from 'react';
import { Image, Modal, StyleSheet, TouchableOpacity, TouchableWithoutFeedback, View } from 'react-native';
import Svg, { Path } from 'react-native-svg';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { STAFF, useStaff } from './staff';
import { DefaultAvatar } from './ProfileIcons';
import { useDesignScale } from '../../theme/responsive';
import { useT } from '../../i18n';

interface StaffPhotoViewerProps {
  visible: boolean;
  onClose: () => void;
}

/** Full-screen view of the staff member's photo (view only). Tap anywhere or the cross to close. */
export const StaffPhotoViewer: React.FC<StaffPhotoViewerProps> = ({ visible, onClose }) => {
  useStaff();
  const { s, width, height } = useDesignScale();
  const { t } = useT();
  const insets = useSafeAreaInsets();
  const [failedUrl, setFailedUrl] = useState<string | null>(null);
  const url = STAFF.avatarUrl;
  const hasPhoto = !!url && failedUrl !== url;
  const size = Math.min(width * 0.9, height * 0.7);

  return (
    <Modal visible={visible} transparent animationType="fade" statusBarTranslucent onRequestClose={onClose}>
      <TouchableWithoutFeedback onPress={onClose} accessible={false}>
        <View style={styles.backdrop}>
          {hasPhoto ? (
            <Image
              source={{ uri: url }}
              onError={() => setFailedUrl(url)}
              style={{ width: size, height: size }}
              resizeMode="contain"
              accessibilityLabel={STAFF.name}
            />
          ) : (
            <View style={[styles.fallback, { width: size * 0.7, height: size * 0.7, borderRadius: size * 0.35 }]}>
              <DefaultAvatar size={size * 0.66} />
            </View>
          )}
        </View>
      </TouchableWithoutFeedback>

      <TouchableOpacity
        onPress={onClose}
        hitSlop={{ top: 14, bottom: 14, left: 14, right: 14 }}
        accessibilityRole="button"
        accessibilityLabel={t('Close')}
        style={[styles.close, { top: insets.top + s(16), right: s(20), width: s(52), height: s(52), borderRadius: s(26) }]}
      >
        <Svg width={s(26)} height={s(26)} viewBox="0 0 24 24" fill="none">
          <Path d="M6 6l12 12M18 6L6 18" stroke="#FFFFFF" strokeWidth={2.4} strokeLinecap="round" />
        </Svg>
      </TouchableOpacity>
    </Modal>
  );
};

const styles = StyleSheet.create({
  backdrop: { flex: 1, backgroundColor: 'rgba(0,0,0,0.92)', alignItems: 'center', justifyContent: 'center' },
  fallback: { overflow: 'hidden', alignItems: 'center', justifyContent: 'center', backgroundColor: '#EAF1FC' },
  close: { position: 'absolute', alignItems: 'center', justifyContent: 'center', backgroundColor: 'rgba(255,255,255,0.18)' },
});
