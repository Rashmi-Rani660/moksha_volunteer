import React from 'react';
import { View, Text, ViewStyle } from 'react-native';

interface AppLogoProps {
  size?: 'sm' | 'md' | 'lg' | 'xl';
  showText?: boolean;
  tagline?: string;
  style?: ViewStyle;
}

export const AppLogo: React.FC<AppLogoProps> = ({
  size = 'md',
  showText = true,
  tagline,
  style,
}) => {
  const sizeMap = {
    sm: { box: 'w-12 h-12', inner: 'w-7 h-7', text: 'text-lg', sub: 'text-xs' },
    md: { box: 'w-16 h-16', inner: 'w-10 h-10', text: 'text-2xl', sub: 'text-xs' },
    lg: { box: 'w-24 h-24', inner: 'w-14 h-14', text: 'text-3xl', sub: 'text-sm' },
    xl: { box: 'w-28 h-28', inner: 'w-16 h-16', text: 'text-4xl', sub: 'text-base' },
  };

  const currentSize = sizeMap[size];

  return (
    <View className="items-center justify-center" style={style}>
      {/* Outer Emblem */}
      <View
        className={`${currentSize.box} rounded-3xl bg-primary-600/10 items-center justify-center border border-primary-500/30 shadow-sm shadow-primary-500/20`}
      >
        <View className="relative items-center justify-center">
          {/* Inner Geometric Sacred Motif */}
          <View
            className={`${currentSize.inner} rounded-2xl bg-primary-600 items-center justify-center rotate-45 shadow-md shadow-primary-700/40`}
          >
            <View className="w-1/2 h-1/2 rounded-lg bg-accent rotate-45 items-center justify-center">
              <View className="w-1/2 h-1/2 rounded-full bg-white" />
            </View>
          </View>
        </View>
      </View>

      {/* Brand Text */}
      {showText && (
        <View className="items-center mt-3">
          <Text className={`${currentSize.text} font-bold text-secondary-900 tracking-tight text-center`}>
            Moksha <Text className="text-primary-600">Sewa Volunteer</Text>
          </Text>
          {tagline ? (
            <Text className={`${currentSize.sub} font-medium text-secondary-500 text-center mt-0.5 tracking-wide`}>
              {tagline}
            </Text>
          ) : null}
        </View>
      )}
    </View>
  );
};
