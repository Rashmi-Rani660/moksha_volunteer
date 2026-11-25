import React from 'react';
import {
  Pressable,
  Text,
  ActivityIndicator,
  View,
} from 'react-native';
import { colors } from '../../theme/colors';

export type ButtonVariant = 'primary' | 'secondary' | 'outline' | 'ghost';
export type ButtonSize = 'sm' | 'md' | 'lg';

export interface AppButtonProps {
  title: string;
  onPress: (event?: any) => void;
  variant?: ButtonVariant;
  size?: ButtonSize;
  loading?: boolean;
  disabled?: boolean;
  leftIcon?: React.ReactNode;
  rightIcon?: React.ReactNode;
  fullWidth?: boolean;
  testID?: string;
  accessibilityLabel?: string;
  className?: string;
}

export const AppButton: React.FC<AppButtonProps> = ({
  title,
  onPress,
  variant = 'primary',
  size = 'md',
  loading = false,
  disabled = false,
  leftIcon,
  rightIcon,
  fullWidth = true,
  testID,
  accessibilityLabel,
  className = '',
}) => {
  const isDisabled = disabled || loading;

  const sizeClasses: Record<ButtonSize, { container: string; text: string }> = {
    sm: { container: 'py-2 px-3.5 rounded-lg', text: 'text-xs font-semibold' },
    md: { container: 'py-3.5 px-5 rounded-xl', text: 'text-sm font-semibold' },
    lg: { container: 'py-4 px-6 rounded-2xl', text: 'text-base font-bold' },
  };

  const getVariantClasses = (pressed: boolean) => {
    if (isDisabled) {
      return 'bg-secondary-200 border-transparent';
    }

    switch (variant) {
      case 'primary':
        return pressed
          ? 'bg-primary-700 shadow-sm'
          : 'bg-primary-600 shadow-md shadow-primary-600/30';
      case 'secondary':
        return pressed ? 'bg-secondary-800' : 'bg-secondary-900 shadow-sm';
      case 'outline':
        return pressed
          ? 'bg-primary-50 border-primary-700'
          : 'bg-transparent border border-secondary-300';
      case 'ghost':
        return pressed ? 'bg-secondary-100' : 'bg-transparent';
      default:
        return 'bg-primary-600';
    }
  };

  const getTextVariantClasses = () => {
    if (isDisabled) {
      return 'text-secondary-400';
    }
    switch (variant) {
      case 'primary':
      case 'secondary':
        return 'text-white';
      case 'outline':
        return 'text-secondary-800';
      case 'ghost':
        return 'text-primary-600';
      default:
        return 'text-white';
    }
  };

  const spinnerColor =
    variant === 'primary' || variant === 'secondary'
      ? '#ffffff'
      : colors.primary[600];

  return (
    <Pressable
      testID={testID}
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel || title}
      accessibilityState={{ disabled: isDisabled, busy: loading }}
      onPress={onPress}
      disabled={isDisabled}
      className={`${fullWidth ? 'w-full' : 'self-start'} ${
        sizeClasses[size].container
      } items-center justify-center flex-row ${className}`}
    >
      {({ pressed }) => (
        <View
          className={`w-full flex-row items-center justify-center ${getVariantClasses(
            pressed,
          )} ${sizeClasses[size].container}`}
        >
          {loading ? (
            <ActivityIndicator
              size="small"
              color={spinnerColor}
              accessibilityLabel="Loading"
            />
          ) : (
            <View className="flex-row items-center justify-center">
              {leftIcon && <View className="mr-2">{leftIcon}</View>}
              <Text
                className={`${sizeClasses[size].text} ${getTextVariantClasses()} tracking-wide text-center`}
              >
                {title}
              </Text>
              {rightIcon && <View className="ml-2">{rightIcon}</View>}
            </View>
          )}
        </View>
      )}
    </Pressable>
  );
};
