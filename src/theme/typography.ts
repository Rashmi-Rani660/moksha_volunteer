export const typography = {
  sizes: {
    xs: 12,
    sm: 14,
    base: 16,
    lg: 18,
    xl: 20,
    '2xl': 24,
    '3xl': 30,
    '4xl': 36,
  },
  lineHeights: {
    tight: 1.2,
    normal: 1.5,
    relaxed: 1.75,
  },
  weights: {
    regular: '400',
    medium: '500',
    semibold: '600',
    bold: '700',
  },
  fonts: {
    regular: 'Mukta-Regular',
    medium: 'Mukta-Medium',
    semibold: 'Mukta-SemiBold',
    bold: 'Mukta-Bold',
    serifBold: 'Lora-Bold',
  },
} as const;

export type ThemeTypography = typeof typography;
