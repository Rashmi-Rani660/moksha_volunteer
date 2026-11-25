import React from 'react';
import { Modal, Pressable, ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useDesignScale } from '../../../theme/responsive';
import { useT } from '../../../i18n';
import { typography } from '../../../theme/typography';

export interface SheetOption {
  key: string;
  label: string;
  icon: React.ReactNode;
  onPress: () => void;
  destructive?: boolean;
}

interface UploadSheetProps {
  visible: boolean;
  title: string;
  subtitle?: string;
  options: SheetOption[];
  onClose: () => void;
}

const NAVY = '#082855';

/** Bottom sheet that lists where an upload can come from (camera, gallery, files...). */
export const UploadSheet: React.FC<UploadSheetProps> = ({
  visible,
  title,
  subtitle,
  options,
  onClose,
}) => {
  const { s, fsl: fs, height } = useDesignScale();
  const { t } = useT();
  const insets = useSafeAreaInsets();

  return (
    <Modal
      visible={visible}
      transparent
      animationType="slide"
      statusBarTranslucent
      navigationBarTranslucent
      onRequestClose={onClose}
    >
      <Pressable style={styles.backdrop} onPress={onClose} accessibilityLabel={t('Close')} />
      <View
        style={[
          styles.sheet,
          {
            borderTopLeftRadius: s(24),
            borderTopRightRadius: s(24),
            paddingHorizontal: s(24),
            paddingTop: s(14),
            paddingBottom: insets.bottom + s(16),
          },
        ]}
      >
        <View style={[styles.handle, { width: s(60), height: s(6), borderRadius: s(3) }]} />
        <Text allowFontScaling={false} style={[styles.title, { fontSize: fs(25), lineHeight: fs(32), marginTop: s(14) }]}>
          {title}
        </Text>
        {subtitle ? (
          <Text allowFontScaling={false} style={[styles.subtitle, { fontSize: fs(18), lineHeight: fs(24) }]}>
            {subtitle}
          </Text>
        ) : null}

        {/* Scrolls when the options do not fit, e.g. on short screens with large text. */}
        <ScrollView
          style={{ marginTop: s(10), maxHeight: height * 0.55 }}
          showsVerticalScrollIndicator={false}
          bounces={false}
        >
          {options.map(option => (
            <TouchableOpacity
              key={option.key}
              activeOpacity={0.7}
              onPress={option.onPress}
              accessibilityRole="button"
              accessibilityLabel={option.label}
              style={[styles.option, { minHeight: s(68), paddingVertical: s(6) }]}
            >
              <View
                style={[
                  styles.optionIcon,
                  { width: s(54), height: s(54), borderRadius: s(27) },
                  option.destructive && styles.optionIconDestructive,
                ]}
              >
                {option.icon}
              </View>
              <Text
                allowFontScaling={false}
                style={[
                  styles.optionLabel,
                  { fontSize: fs(21), lineHeight: fs(27), marginLeft: s(16) },
                  option.destructive && styles.optionLabelDestructive,
                ]}
              >
                {option.label}
              </Text>
            </TouchableOpacity>
          ))}
        </ScrollView>

        <TouchableOpacity
          activeOpacity={0.8}
          onPress={onClose}
          accessibilityRole="button"
          accessibilityLabel={t('Cancel')}
          style={[styles.cancel, { minHeight: s(58), borderRadius: s(12), marginTop: s(8) }]}
        >
          <Text allowFontScaling={false} style={[styles.cancelText, { fontSize: fs(20) }]}>
            {t('Cancel')}
          </Text>
        </TouchableOpacity>
      </View>
    </Modal>
  );
};

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(8, 40, 85, 0.45)',
  },
  sheet: {
    backgroundColor: '#FFFFFF',
  },
  handle: {
    alignSelf: 'center',
    backgroundColor: '#D5DDEA',
  },
  title: {
    fontFamily: typography.fonts.bold,
    color: NAVY,
  },
  subtitle: {
    fontFamily: typography.fonts.regular,
    color: '#5B6B84',
  },
  option: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  optionIcon: {
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#E7EFFC',
  },
  optionIconDestructive: {
    backgroundColor: '#FDECEC',
  },
  optionLabel: {
    flex: 1,
    fontFamily: typography.fonts.medium,
    color: NAVY,
  },
  optionLabelDestructive: {
    color: '#D32F2F',
  },
  cancel: {
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#F1F5FB',
  },
  cancelText: {
    fontFamily: typography.fonts.medium,
    color: NAVY,
  },
});
