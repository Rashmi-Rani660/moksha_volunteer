import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { MainScreenFrame } from '../../../components/layout/MainScreenFrame';
import { NavigationProp } from '../../../navigation/types';
import { useDesignScale } from '../../../theme/responsive';
import { useT } from '../../../i18n';
import { typography } from '../../../theme/typography';
import { STAFF, useStaff } from '../staff';
import { StaffAvatar } from '../StaffAvatar';

const NAVY = '#082855';
const BODY = '#3C4F6B';

interface DetailProps {
  title: string;
  subtitle: string;
  /** Show the photo and name at the top (Personal Information). */
  withPhoto?: boolean;
  rows: Array<{ label: string; value: string }>;
}

const StaffDetail: React.FC<DetailProps> = ({ title, subtitle, withPhoto, rows }) => {
  const navigation = useNavigation<NavigationProp<'Profile'>>();
  const { s, fst: fs } = useDesignScale();
  const { t } = useT();
  useStaff();

  return (
    <MainScreenFrame hideGreeting onBack={() => navigation.goBack()} title={t(title)} subtitle={t(subtitle)} active="profile">
      {withPhoto ? (
        <View style={[styles.photoRow, { marginBottom: s(8) }]}>
          <StaffAvatar size={s(120)} />
          <View style={{ marginLeft: s(16), flex: 1 }}>
            <Text allowFontScaling={false} numberOfLines={2} style={[styles.name, { fontSize: fs(32) }]}>
              {STAFF.name}
            </Text>
            <Text allowFontScaling={false} numberOfLines={1} style={[styles.sub, { fontSize: fs(22), marginTop: s(4) }]}>
              {STAFF.designation}
            </Text>
          </View>
        </View>
      ) : null}
      <View style={[styles.card, { borderRadius: s(16), marginTop: s(8) }]}>
        {rows.map((row, index) => (
          <View key={row.label} style={[styles.row, index > 0 && styles.divider, { paddingVertical: s(16), paddingHorizontal: s(16) }]}>
            <Text allowFontScaling={false} style={[styles.label, { fontSize: fs(21) }]}>
              {t(row.label)}
            </Text>
            <Text allowFontScaling={false} style={[styles.value, { fontSize: fs(25), marginTop: s(4) }]}>
              {row.value}
            </Text>
          </View>
        ))}
      </View>
    </MainScreenFrame>
  );
};

/** Read-only details of the signed-in staff member. */
export const PersonalInfoScreen: React.FC = () => {
  useStaff();
  return (
    <StaffDetail
      title="Personal Information"
      subtitle="Your basic details"
      withPhoto
      rows={[
        { label: 'Full Name', value: STAFF.name },
        { label: 'Volunteer ID', value: STAFF.sathiId },
        { label: 'Mobile Number', value: STAFF.phone },
        { label: 'Email', value: STAFF.email },
      ]}
    />
  );
};

export const DepartmentRoleScreen: React.FC = () => {
  useStaff();
  return (
    <StaffDetail
      title="Department & Role"
      subtitle="Your department and designation"
      rows={[
        { label: 'Department', value: STAFF.department },
        { label: 'Designation', value: STAFF.designation },
        { label: 'Volunteer ID', value: STAFF.sathiId },
      ]}
    />
  );
};

const styles = StyleSheet.create({
  photoRow: { flexDirection: 'row', alignItems: 'center' },
  name: { fontFamily: typography.fonts.bold, color: NAVY },
  sub: { fontFamily: typography.fonts.medium, color: BODY },
  card: { borderWidth: 1, borderColor: '#E1E8F4', backgroundColor: '#FFFFFF', overflow: 'hidden' },
  row: {},
  divider: { borderTopWidth: 1, borderTopColor: '#E8EEF8' },
  label: { fontFamily: typography.fonts.medium, color: '#6B7C96' },
  value: { fontFamily: typography.fonts.semibold, color: NAVY },
});
