import React, { useEffect, useState } from 'react';
import {
  Alert,
  Image,
  Linking,
  Modal,
  PixelRatio,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import Svg, { Path } from 'react-native-svg';
import Video from 'react-native-video';
import { useDesignScale } from '../../../theme/responsive';
import { useT } from '../../../i18n';
import { typography } from '../../../theme/typography';
import { FileTextIcon } from '../components/TaskIcons';
import type { MediaItem } from './store';

const NAVY = '#082855';
const BLUE = '#1E56A0';

interface MediaPreviewProps {
  item: MediaItem;
  visible: boolean;
  onClose: () => void;
}

/** An uploaded photo, video or document in a large frame, with a cross to close it. */
export const MediaPreview: React.FC<MediaPreviewProps> = ({
  item,
  visible,
  onClose,
}) => {
  const { s, fsl: fs, width, height } = useDesignScale();
  const { t } = useT();
  const mime = item.mimeType ?? '';
  const isImage = mime.startsWith('image/');
  const isVideo = item.kind === 'video' || mime.startsWith('video/');
  const maxW = width - s(36);
  const maxH = height * 0.78;
  // The frame takes the photo's own proportions, so no black bars around it.
  const [natural, setNatural] = useState<{ w: number; h: number } | null>(null);

  useEffect(() => {
    setNatural(null);
    if (!visible || !isImage) {
      return;
    }
    Image.getSize(
      item.uri,
      (w, h) => h > 0 && setNatural({ w, h }),
      () => setNatural({ w: 1, h: 1 }),
    );
  }, [visible, isImage, item.uri]);

  const mediaRatio = natural ? natural.w / natural.h : 1;
  // Shown at its own size (never enlarged); only shrunk when it would not fit the screen.
  const ownW = natural ? natural.w / PixelRatio.get() : maxW;
  const frameW =
    isImage || isVideo ? Math.min(maxW, maxH * mediaRatio, ownW) : maxW;
  const frameH = isImage || isVideo ? frameW / mediaRatio : s(300);

  const openExternally = () => {
    let targetUri = item.uri;
    if (item.kind === 'location' && item.uri.startsWith('geo:')) {
      const coords = item.uri.replace('geo:', '').split('?')[0];
      targetUri = `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(coords)}`;
    }
    Linking.openURL(targetUri).catch(() =>
      Alert.alert(t('Unable to open this file.')),
    );
  };

  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      statusBarTranslucent
      onRequestClose={onClose}
    >
      <View style={styles.backdrop}>
        <View
          style={[
            styles.frame,
            { width: frameW, height: frameH, borderRadius: s(18) },
          ]}
        >
          {isImage ? (
            <Image
              source={{ uri: item.uri }}
              resizeMode="cover"
              style={styles.fill}
              accessibilityIgnoresInvertColors
            />
          ) : isVideo ? (
            <Video
              source={{ uri: item.uri }}
              style={styles.fill}
              resizeMode="contain"
              controls
              onLoad={e => {
                const { width: w, height: h, orientation } = e.naturalSize;
                const rotated = orientation === 'portrait' && w > h;
                if (w > 0 && h > 0) {
                  setNatural(rotated ? { w: h, h: w } : { w, h });
                }
              }}
            />
          ) : (
            <View style={styles.doc}>
              <FileTextIcon size={s(72)} color={BLUE} />
              <Text
                allowFontScaling={false}
                numberOfLines={3}
                style={[styles.docName, { fontSize: fs(20), marginTop: s(12) }]}
              >
                {item.name}
              </Text>
              <TouchableOpacity
                activeOpacity={0.85}
                onPress={openExternally}
                accessibilityRole="button"
                style={[
                  styles.openButton,
                  {
                    marginTop: s(16),
                    borderRadius: s(12),
                    paddingHorizontal: s(22),
                    minHeight: s(52),
                  },
                ]}
              >
                <Text
                  allowFontScaling={false}
                  style={[styles.openText, { fontSize: fs(19) }]}
                >
                  {item.kind === 'location' ? t('Open in Maps') : t('Open')}
                </Text>
              </TouchableOpacity>
            </View>
          )}
          <TouchableOpacity
            onPress={onClose}
            hitSlop={{ top: 12, bottom: 12, left: 12, right: 12 }}
            accessibilityRole="button"
            accessibilityLabel={t('Close')}
            style={[
              styles.close,
              {
                top: s(6),
                right: s(6),
                width: s(48),
                height: s(48),
                borderRadius: s(24),
              },
            ]}
          >
            <Svg width={s(28)} height={s(28)} viewBox="0 0 24 24" fill="none">
              <Path
                d="M5 5l14 14M19 5L5 19"
                stroke="#FFFFFF"
                strokeWidth={3.2}
                strokeLinecap="round"
              />
            </Svg>
          </TouchableOpacity>
        </View>
        <Text
          allowFontScaling={false}
          numberOfLines={1}
          ellipsizeMode="middle"
          style={[
            styles.caption,
            { fontSize: fs(18), marginTop: s(12), maxWidth: frameW },
          ]}
        >
          {item.name}
        </Text>
      </View>
    </Modal>
  );
};

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(5, 15, 35, 0.85)',
  },
  frame: {
    overflow: 'hidden',
    backgroundColor: '#000000',
    borderWidth: 2,
    borderColor: '#FFFFFF',
  },
  fill: { flex: 1, width: '100%' },
  doc: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 20,
    backgroundColor: '#FFFFFF',
  },
  docName: {
    fontFamily: typography.fonts.medium,
    color: NAVY,
    textAlign: 'center',
  },
  openButton: {
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: NAVY,
  },
  openText: { fontFamily: typography.fonts.medium, color: '#FFFFFF' },
  close: {
    position: 'absolute',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(8, 40, 85, 0.85)',
  },
  caption: { fontFamily: typography.fonts.medium, color: '#FFFFFF' },
});
