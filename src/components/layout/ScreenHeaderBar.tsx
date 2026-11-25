import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { useDesignScale } from '../../theme/responsive';
import { typography } from '../../theme/typography';

const NAVY = '#082855';

interface ScreenHeaderBarProps {
  title: string;
  subtitle: string;
}

/**
 * Screen title and subtitle, pinned top-left over the scenic photo.
 * Shared by My Tasks, Schedule, Notifications and Profile so the top bar sits in the same place.
 */
export const ScreenHeaderBar: React.FC<ScreenHeaderBarProps> = ({ title, subtitle }) => {
  const { s, fst: fs, width } = useDesignScale();
  // Same top gap on every screen.
  const top = s(100);

  return (
    <>
      <View style={[styles.text, { left: s(62), top: top - s(8), width: width * 0.3 }]}>
        <Text
          allowFontScaling={false}
          numberOfLines={1}
          adjustsFontSizeToFit
          minimumFontScale={0.7}
          style={[styles.title, { fontSize: fs(36), lineHeight: fs(44) }]}
        >
          {title}
        </Text>
        <Text allowFontScaling={false} numberOfLines={3} style={[styles.subtitle, { fontSize: fs(20), lineHeight: fs(26) }]}>
          {subtitle}
        </Text>
      </View>
    </>
  );
};

const styles = StyleSheet.create({
  text: {
    position: 'absolute',
    zIndex: 10,
  },
  title: {
    fontFamily: typography.fonts.bold,
    color: NAVY,
  },
  subtitle: {
    fontFamily: typography.fonts.medium,
    color: NAVY,
  },
});
