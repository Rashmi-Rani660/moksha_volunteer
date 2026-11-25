import React from 'react';
import { Text, View } from 'react-native';
import { useDesignScale } from '../../theme/responsive';
import { typography } from '../../theme/typography';

const NAVY = '#082855';

interface HeaderTitleProps {
  title: string;
  subtitle?: string;
}

/**
 * Screen title (and optional subtitle) placed just below the scenic header, over the photo and
 * above the white sheet. Put a HeaderGlow behind it so it stays readable on top of the picture.
 */
export const HeaderTitle: React.FC<HeaderTitleProps> = ({ title, subtitle }) => {
  const { s, fst: fs } = useDesignScale();
    return (
    <View>
      <Text
        allowFontScaling={false}
        numberOfLines={1}
        adjustsFontSizeToFit
        minimumFontScale={0.75}
        style={[{ fontFamily: typography.fonts.bold, color: NAVY, fontSize: fs(34), lineHeight: fs(42) }]}
      >
        {title}
      </Text>
      {subtitle ? (
        <Text
          allowFontScaling={false}
          numberOfLines={2}
          style={[{ fontFamily: typography.fonts.medium, color: NAVY, fontSize: fs(19), lineHeight: fs(25), marginTop: s(2) }]}
        >
          {subtitle}
        </Text>
      ) : null}
    </View>
  );
};
