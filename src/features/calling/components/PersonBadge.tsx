import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { typography } from '../../../theme/typography';
import { UserPhoto } from '../../profile/UserPhoto';
import { toAbsoluteUrl } from '../../profile/staff';
import { initialsOf } from '../../messages/data';
import { ROLE_TINT } from '../../messages/components/ContactPicker';
import type { CallPerson } from '../callData';

/** Small round photo (or initials on the role colour) for list rows */
export const SmallAvatar: React.FC<{ person: CallPerson; size: number }> = ({ person, size }) => {
  const tint = ROLE_TINT[person.role];
  const photo = toAbsoluteUrl(person.avatarUrl ?? '');
  return (
    <View style={[styles.avatar, { width: size, height: size, borderRadius: size / 2, backgroundColor: tint.bg }]}>
      {photo ? (
        <UserPhoto url={photo} size={size} label={person.name} />
      ) : (
        <Text allowFontScaling={false} style={[styles.initials, { fontSize: size * 0.36, color: tint.color }]}>
          {initialsOf(person.name) || '?'}
        </Text>
      )}
    </View>
  );
};

/** "STAFF" / "VOLUNTEER" chip in the role colour */
export const RoleChip: React.FC<{ role: CallPerson['role']; label: string; fontSize: number; radius: number }> = ({ role, label, fontSize, radius }) => {
  const tint = ROLE_TINT[role];
  return (
    <View style={[styles.chip, { backgroundColor: tint.bg, borderRadius: radius, paddingHorizontal: fontSize * 0.55, paddingVertical: fontSize * 0.12 }]}>
      <Text allowFontScaling={false} numberOfLines={1} style={[styles.chipText, { fontSize, color: tint.color }]}>
        {label.toUpperCase()}
      </Text>
    </View>
  );
};

const styles = StyleSheet.create({
  avatar: { alignItems: 'center', justifyContent: 'center', overflow: 'hidden' },
  initials: { fontFamily: typography.fonts.bold },
  chip: { alignSelf: 'flex-start' },
  chipText: { fontFamily: typography.fonts.bold, letterSpacing: 0.5 },
});
