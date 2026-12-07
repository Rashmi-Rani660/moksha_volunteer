import React from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { typography } from '../../../theme/typography';

interface Props {
  label: string;
  icon: React.ReactNode;
  onPress: () => void;
  size: number;
  fontSize: number;
  /** red = end / reject, green = accept, toggle = mute / speaker (lit when `active`) */
  tone: 'red' | 'green' | 'toggle';
  active?: boolean;
  disabled?: boolean;
  /** false: the round button only (the call screen's bottom bar); the label stays for screen readers */
  showLabel?: boolean;
}

const BG = {
  red: '#E53935',
  green: '#22A45D',
  toggleOff: 'rgba(255, 255, 255, 0.16)',
  toggleOn: '#FFFFFF',
};

/** One round button of the call screens, with its label underneath */
export const CallControl: React.FC<Props> = ({ label, icon, onPress, size, fontSize, tone, active, disabled, showLabel = true }) => {
  const backgroundColor = tone === 'red' ? BG.red : tone === 'green' ? BG.green : active ? BG.toggleOn : BG.toggleOff;
  return (
    <View style={styles.wrap}>
      <TouchableOpacity
        activeOpacity={0.8}
        onPress={onPress}
        disabled={disabled}
        accessibilityRole="button"
        accessibilityLabel={label}
        accessibilityState={tone === 'toggle' ? { selected: !!active, disabled } : { disabled }}
        style={[
          styles.button,
          tone !== 'toggle' && styles.raised,
          tone === 'toggle' && !active && styles.outline,
          { width: size, height: size, borderRadius: size / 2, backgroundColor, opacity: disabled ? 0.5 : 1 },
        ]}
      >
        {icon}
      </TouchableOpacity>
      {showLabel && (
        <Text allowFontScaling={false} numberOfLines={1} style={[styles.label, { fontSize, marginTop: size * 0.16 }]}>
          {label}
        </Text>
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  wrap: { alignItems: 'center' },
  button: { alignItems: 'center', justifyContent: 'center' },
  raised: {
    shadowColor: '#000000',
    shadowOpacity: 0.3,
    shadowRadius: 10,
    shadowOffset: { width: 0, height: 4 },
    elevation: 8,
  },
  outline: { borderWidth: 1, borderColor: 'rgba(255, 255, 255, 0.28)' },
  label: { fontFamily: typography.fonts.medium, color: 'rgba(255, 255, 255, 0.9)' },
});
