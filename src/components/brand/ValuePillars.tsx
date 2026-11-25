import React from 'react';
import { StyleProp, StyleSheet, Text, View, ViewStyle } from 'react-native';
import { typography } from '../../theme/typography';
import { RespectIcon, ServiceIcon, SupportIcon } from './ValueIcons';

interface Size {
  w: number;
  h: number;
}

interface ValuePillarsProps {
  labels: { service: string; respect: string; support: string };
  /** Total row width. */
  width: number;
  iconBoxHeight: number;
  dividerHeight: number;
  /** Icon sizes for service, respect and support, in that order. */
  iconSizes: [Size, Size, Size];
  fontSize: number;
  lineHeight: number;
  style?: StyleProp<ViewStyle>;
}

/** Service | Respect | Support row shown under the brand lockup. */
export const ValuePillars: React.FC<ValuePillarsProps> = ({
  labels,
  width,
  iconBoxHeight,
  dividerHeight,
  iconSizes,
  fontSize,
  lineHeight,
  style,
}) => {
  const pillars = [
    { key: 'service', Icon: ServiceIcon, size: iconSizes[0], label: labels.service },
    { key: 'respect', Icon: RespectIcon, size: iconSizes[1], label: labels.respect },
    { key: 'support', Icon: SupportIcon, size: iconSizes[2], label: labels.support },
  ];

  return (
    <View style={[styles.row, { width }, style]}>
      {pillars.map((pillar, index) => (
        <React.Fragment key={pillar.key}>
          {index > 0 && <View style={[styles.divider, { height: dividerHeight }]} />}
          <View style={styles.item}>
            <View style={[styles.iconBox, { height: iconBoxHeight }]}>
              <pillar.Icon width={pillar.size.w} height={pillar.size.h} />
            </View>
            <Text allowFontScaling={false} style={[styles.label, { fontSize, lineHeight }]}>
              {pillar.label}
            </Text>
          </View>
        </React.Fragment>
      ))}
    </View>
  );
};

const styles = StyleSheet.create({
  row: {
    alignSelf: 'center',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
  },
  item: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  iconBox: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  label: {
    fontFamily: typography.fonts.semibold,
    color: '#082855',
    textAlign: 'center',
  },
  divider: {
    width: 1,
    backgroundColor: 'rgba(160, 170, 185, 0.55)',
  },
});
