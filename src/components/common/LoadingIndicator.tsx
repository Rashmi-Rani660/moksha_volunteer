import React from 'react';
import { View, Text, ActivityIndicator } from 'react-native';
import { colors } from '../../theme/colors';

interface LoadingIndicatorProps {
  size?: 'small' | 'large';
  color?: string;
  message?: string;
  fullScreen?: boolean;
}

export const LoadingIndicator: React.FC<LoadingIndicatorProps> = ({
  size = 'small',
  color = colors.primary[600],
  message,
  fullScreen = false,
}) => {
  const content = (
    <View className="items-center justify-center p-4">
      <ActivityIndicator size={size} color={color} />
      {message ? (
        <Text className="mt-3 text-sm font-medium text-secondary-600 text-center">
          {message}
        </Text>
      ) : null}
    </View>
  );

  if (fullScreen) {
    return (
      <View className="absolute inset-0 z-50 items-center justify-center bg-black/40 backdrop-blur-sm">
        <View className="bg-white rounded-2xl p-6 shadow-xl shadow-black/20 items-center min-w-[140px]">
          {content}
        </View>
      </View>
    );
  }

  return content;
};
