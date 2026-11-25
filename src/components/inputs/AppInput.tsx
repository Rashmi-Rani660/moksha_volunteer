import React, { forwardRef, useState } from 'react';
import {
  View,
  Text,
  TextInput,
  TextInputProps,
  Pressable,
  StyleSheet,
} from 'react-native';
import { colors } from '../../theme/colors';

export interface AppInputProps extends TextInputProps {
  label?: string;
  error?: string;
  helperText?: string;
  leftAccessory?: React.ReactNode;
  rightAccessory?: React.ReactNode;
  isPassword?: boolean;
  required?: boolean;
  containerClassName?: string;
}

export const AppInput = forwardRef<any, AppInputProps>(
  (
    {
      label,
      error,
      helperText,
      leftAccessory,
      rightAccessory,
      isPassword = false,
      required = false,
      containerClassName = '',
      secureTextEntry,
      editable = true,
      ...textInputProps
    },
    ref,
  ) => {
    const [isFocused, setIsFocused] = useState(false);
    const [showPassword, setShowPassword] = useState(false);

    const hasError = Boolean(error);
    const effectiveSecure = isPassword ? !showPassword : secureTextEntry;

    return (
      <View className={`w-full mb-4 ${containerClassName}`}>
        {label && (
          <View className="flex-row items-center mb-1.5 justify-between">
            <Text className="text-xs font-semibold text-secondary-700 tracking-wide uppercase">
              {label}
              {required && <Text className="text-danger"> *</Text>}
            </Text>
          </View>
        )}

        <View
          className={`flex-row items-center w-full px-3.5 py-3 rounded-xl bg-white border ${
            hasError
              ? 'border-danger bg-danger-light/20'
              : isFocused
              ? 'border-primary-600 bg-white shadow-sm shadow-primary-500/20'
              : 'border-secondary-200 bg-secondary-50/50'
          } ${!editable ? 'opacity-60 bg-secondary-100' : ''}`}
        >
          {leftAccessory && <View className="mr-2.5">{leftAccessory}</View>}

          <TextInput
            ref={ref}
            editable={editable}
            placeholderTextColor={colors.secondary[400]}
            secureTextEntry={effectiveSecure}
            onFocus={e => {
              setIsFocused(true);
              textInputProps.onFocus?.(e);
            }}
            onBlur={e => {
              setIsFocused(false);
              textInputProps.onBlur?.(e);
            }}
            className="flex-1 text-sm text-secondary-900 p-0"
            style={styles.input}
            accessibilityLabel={label || textInputProps.placeholder}
            accessibilityState={{ disabled: !editable }}
            {...textInputProps}
          />

          {isPassword ? (
            <Pressable
              onPress={() => setShowPassword(prev => !prev)}
              accessibilityRole="button"
              accessibilityLabel={showPassword ? 'Hide password' : 'Show password'}
              hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
              className="ml-2 px-1 py-0.5 rounded bg-secondary-100"
            >
              <Text className="text-xs font-medium text-secondary-600">
                {showPassword ? 'HIDE' : 'SHOW'}
              </Text>
            </Pressable>
          ) : (
            rightAccessory && <View className="ml-2">{rightAccessory}</View>
          )}
        </View>

        {hasError ? (
          <Text className="mt-1 text-xs font-medium text-danger tracking-wide">
            {error}
          </Text>
        ) : helperText ? (
          <Text className="mt-1 text-xs text-secondary-500">{helperText}</Text>
        ) : null}
      </View>
    );
  },
);

AppInput.displayName = 'AppInput';

const styles = StyleSheet.create({
  input: {
    minHeight: 24,
  },
});
