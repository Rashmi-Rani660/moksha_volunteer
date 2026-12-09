import React, { useMemo, useState } from 'react';
import { Alert, StyleSheet, Switch, Text, TouchableOpacity, View } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { MainScreenFrame } from '../../../components/layout/MainScreenFrame';
import { NavigationProp } from '../../../navigation/types';
import { useDesignScale } from '../../../theme/responsive';
import { useT } from '../../../i18n';
import { typography } from '../../../theme/typography';
import { AppLanguage, useLanguage } from '../../language/LanguageContext';
import { useBackgroundMusic } from '../../audio/BackgroundMusicContext';
import {
  AlertCircleIcon,
  CheckCircleIcon,
  ChevronRightIcon,
  RefreshIcon,
} from '../../tasks/components/TaskIcons';
import { useAssignments, useRefreshAssignmentsOnFocus } from '../../volunteer/assignmentsStore';
import {
  BriefcaseIcon,
  BuildingIcon,
  ClipboardCheckIcon,
  GearIcon,
  GlobeIcon,
  HelpIcon,
  InfoIcon,
  LogoutIcon,
  MailIcon,
  MusicIcon,
  PersonIcon,
  PhoneIcon,
} from '../ProfileIcons';
import { STAFF, useStaff } from '../staff';
import { StaffAvatar } from '../StaffAvatar';
import { StaffPhotoViewer } from '../StaffPhotoViewer';
import { authService } from '../../auth/services/authService';

const NAVY = '#082855';
const BLUE = '#1E56A0';
const BODY = '#3C4F6B';
const RED = '#D32F2F';

type RowKind = 'plain' | 'verified' | 'music' | 'about' | 'language';

interface MenuRow {
  key: string;
  title: string;
  subtitle: string;
  icon: (size: number) => React.ReactNode;
  iconBackground: string;
  kind?: RowKind;
}

const INFO_ROWS: MenuRow[] = [
  { key: 'personal', title: 'Personal Information', subtitle: 'View your basic details', icon: size => <PersonIcon size={size} color={BLUE} />, iconBackground: '#DDE8FA' },
  { key: 'role', title: 'Department & Role', subtitle: 'Your department and designation', icon: size => <BriefcaseIcon size={size} color="#B8760A" />, iconBackground: '#FBEBC4' },
  { key: 'volunteer', title: 'Volunteer Profile', subtitle: 'Availability, address and preferences', icon: size => <PersonIcon size={size} color="#1B7F3B" />, iconBackground: '#D7EFDD' },
  { key: 'assignments', title: 'My Assignments', subtitle: 'Cases assigned to you by the office', icon: size => <ClipboardCheckIcon size={size} color={BLUE} />, iconBackground: '#DDE8FA' },
];

const LANGUAGE_OPTIONS: Array<{ code: AppLanguage; label: string; a11y: string }> = [
  { code: 'hi', label: 'हिंदी', a11y: 'Switch to Hindi' },
  { code: 'en', label: 'English', a11y: 'Switch to English' },
];

const SETTING_ROWS: MenuRow[] = [
  { key: 'language', title: 'Language', subtitle: 'Choose app language', icon: size => <GlobeIcon size={size} color={BLUE} />, iconBackground: '#DDE8FA', kind: 'language' },
  { key: 'settings', title: 'App Settings', subtitle: 'Language, notifications, theme and other preferences', icon: size => <GearIcon size={size} color={NAVY} />, iconBackground: '#E8EDF5' },
  { key: 'music', title: 'Sound & Music', subtitle: 'Toggle app sounds and background music', icon: size => <MusicIcon size={size} color={NAVY} />, iconBackground: '#E1EBE4', kind: 'music' },
  { key: 'help', title: 'Help & Support', subtitle: 'FAQs, support team and contact information', icon: size => <HelpIcon size={size} color={NAVY} />, iconBackground: '#E8EDF5' },
  { key: 'about', title: 'About Moksha Sewa Volunteer', subtitle: 'Version 1.0.0', icon: size => <InfoIcon size={size} color={NAVY} />, iconBackground: '#E8EDF5', kind: 'about' },
];

export const ProfileScreen: React.FC = () => {
  const navigation = useNavigation<NavigationProp<'Profile'>>();
  useStaff();
  const [photoOpen, setPhotoOpen] = useState(false);
  const { s, fst: fs } = useDesignScale();
  const { t } = useT();
  const { enabled, toggle } = useBackgroundMusic();
  const { language, setLanguage } = useLanguage();
  // The volunteer's numbers come from their case assignments (staff tasks are not theirs).
  const { items: assignments } = useAssignments();
  useRefreshAssignmentsOnFocus();

  const stats = useMemo(
    () => [
      { key: 'total', label: 'Total Assignments', value: assignments.length, icon: (size: number) => <ClipboardCheckIcon size={size} color={BLUE} />, bg: '#DDE8FA' },
      { key: 'done', label: 'Completed', value: assignments.filter(x => x.status === 'COMPLETED').length, icon: (size: number) => <CheckCircleIcon size={size} color="#1B7F3B" />, bg: '#D7EFDD' },
      { key: 'progress', label: 'Accepted', value: assignments.filter(x => x.status === 'ACCEPTED').length, icon: (size: number) => <RefreshIcon size={size} color="#E8801C" />, bg: '#FDE6CF' },
      { key: 'new', label: 'Awaiting Reply', value: assignments.filter(x => x.status === 'ASSIGNED').length, icon: (size: number) => <AlertCircleIcon size={size} color={RED} />, bg: '#FBDADA' },
    ],
    [assignments],
  );

  const handleRowPress = (row: MenuRow) => {
    if (row.kind === 'music') {
      toggle();
      return;
    }
    if (row.kind === 'language') {
      setLanguage(language === 'hi' ? 'en' : 'hi');
      return;
    }
    if (row.key === 'personal') {
      navigation.navigate('PersonalInfo');
      return;
    }
    if (row.key === 'role') {
      navigation.navigate('DepartmentRole');
      return;
    }
    if (row.key === 'volunteer') {
      navigation.navigate('VolunteerProfile');
      return;
    }
    if (row.key === 'assignments') {
      navigation.navigate('Assignments');
      return;
    }
    if (row.key === 'settings') {
      navigation.navigate('SystemSettings');
      return;
    }
    if (row.key === 'help') {
      navigation.navigate('HelpSupport');
      return;
    }
    if (row.kind === 'about') {
      Alert.alert(t('About Moksha Sewa Volunteer'), `${t('Version 1.0.0')}\n${t('A Namo Gange Trust Initiative')}`);
    }
  };

  const handleLogout = () => {
    Alert.alert(t('Logout'), t('Are you sure you want to log out?'), [
      { text: t('Cancel'), style: 'cancel' },
      {
        text: t('Logout'),
        style: 'destructive',
        onPress: () => {
          authService.logout();
          navigation.reset({ index: 0, routes: [{ name: 'Login' }] });
        },
      },
    ]);
  };

  const renderRow = (row: MenuRow, isLast: boolean) => (
    <TouchableOpacity
      key={row.key}
      activeOpacity={0.8}
      onPress={() => handleRowPress(row)}
      accessibilityRole="button"
      accessibilityLabel={t(row.title)}
      style={[styles.row, { paddingVertical: s(12), paddingHorizontal: s(14) }]}
    >
      <View style={[styles.rowIcon, { width: s(64), height: s(64), borderRadius: s(32), backgroundColor: row.iconBackground }]}>
        {row.icon(s(32))}
      </View>
      <View style={[styles.rowText, { marginLeft: s(14) }]}>
        <Text allowFontScaling={false} numberOfLines={1} style={[styles.rowTitle, { fontSize: fs(25), lineHeight: fs(31) }]}>
          {t(row.title)}
        </Text>
        <Text allowFontScaling={false} numberOfLines={2} style={[styles.rowSub, { fontSize: fs(19), lineHeight: fs(24) }]}>
          {row.kind === 'about' ? `${t('Version 1.0.0')}  |  ${t('A Namo Gange Trust Initiative')}` : t(row.subtitle)}
        </Text>
      </View>
      {row.kind === 'verified' && (
        <View style={[styles.verified, { height: s(44), borderRadius: s(22), paddingHorizontal: s(12), marginRight: s(8) }]}>
          <CheckCircleIcon size={s(24)} color="#1B7F3B" />
          <Text allowFontScaling={false} style={[styles.verifiedText, { fontSize: fs(20), marginLeft: s(6) }]}>
            {t('Verified')}
          </Text>
        </View>
      )}
      {row.kind === 'music' && (
        <Switch
          value={enabled}
          onValueChange={toggle}
          trackColor={{ false: '#C9D6EA', true: '#2F6BFF' }}
          thumbColor="#FFFFFF"
          style={{ marginRight: s(4) }}
        />
      )}
      {row.kind === 'language' && (
        <View style={[styles.langPill, { height: s(52), borderRadius: s(26), padding: s(3) }]}>
          {LANGUAGE_OPTIONS.map(option => {
            const active = language === option.code;
            return (
              <TouchableOpacity
                key={option.code}
                activeOpacity={0.8}
                onPress={() => setLanguage(option.code)}
                accessibilityRole="button"
                accessibilityState={{ selected: active }}
                accessibilityLabel={option.a11y}
                style={[styles.langOption, { paddingHorizontal: s(12), borderRadius: s(23) }, active && styles.langOptionActive]}
              >
                <Text
                  allowFontScaling={false}
                  style={[styles.langText, { fontSize: fs(19), lineHeight: fs(26) }, active && styles.langTextActive]}
                >
                  {option.label}
                </Text>
              </TouchableOpacity>
            );
          })}
        </View>
      )}
      {row.kind !== 'music' && row.kind !== 'language' && <ChevronRightIcon size={s(26)} color={NAVY} />}
      {!isLast && <View style={[styles.rowDivider, { left: s(92), right: s(14) }]} />}
    </TouchableOpacity>
  );

  return (
    <MainScreenFrame
      greetingOnly
      title={t('Profile')}
      subtitle={t('My Account • Settings • Support')}
      active="profile"
    >
      {/* Identity: photo on the left; name, ID badge and contact lines on the right */}
      <View style={styles.identity}>
        <View>
          {/* View only: tap the photo to see it full screen */}
          <TouchableOpacity
            activeOpacity={0.85}
            onPress={() => setPhotoOpen(true)}
            accessibilityRole="button"
            accessibilityLabel={t('View photo')}
            style={[styles.avatar, { width: s(150), height: s(150), borderRadius: s(75) }]}
          >
            <StaffAvatar size={s(144)} />
          </TouchableOpacity>
        </View>

        <View style={[styles.identityText, { marginLeft: s(16) }]}>
          <View style={styles.identityTop}>
            <View style={styles.identityNames}>
              <Text allowFontScaling={false} numberOfLines={1} style={[styles.name, { fontSize: fs(44), lineHeight: fs(52) }]}>
                {STAFF.name}
              </Text>
              <Text
                allowFontScaling={false}
                numberOfLines={1}
                adjustsFontSizeToFit
                minimumFontScale={0.7}
                style={[styles.role, { fontSize: fs(23), lineHeight: fs(30) }]}
              >
                {t('Moksha Sathi')}  |  {STAFF.designation}
              </Text>
              <View style={[styles.infoLine, { marginTop: s(6) }]}>
                <BuildingIcon size={s(24)} color={BLUE} />
                <Text allowFontScaling={false} numberOfLines={1} style={[styles.infoText, { fontSize: fs(21), marginLeft: s(8) }]}>
                  {STAFF.department}
                </Text>
              </View>
            </View>
            <View style={[styles.idPill, { borderRadius: s(14), paddingHorizontal: s(10), paddingVertical: s(6), marginLeft: s(8) }]}>
              <PersonIcon size={s(26)} color={NAVY} />
              <View style={{ marginLeft: s(8) }}>
                <Text allowFontScaling={false} style={[styles.idLabel, { fontSize: fs(15), lineHeight: fs(20) }]}>
                  {t('Volunteer ID')}
                </Text>
                <Text allowFontScaling={false} style={[styles.idValue, { fontSize: fs(21), lineHeight: fs(26) }]}>
                  {STAFF.sathiId}
                </Text>
              </View>
            </View>
          </View>

          <View style={[styles.contact, { marginTop: s(14) }]}>
            <View style={styles.infoLine}>
              <PhoneIcon size={s(24)} color={BLUE} />
              <Text allowFontScaling={false} numberOfLines={1} style={[styles.infoText, { fontSize: fs(20), marginLeft: s(8) }]}>
                {STAFF.phone}
              </Text>
            </View>
            <View style={[styles.contactDivider, { height: s(28), marginHorizontal: s(12) }]} />
            <View style={[styles.infoLine, styles.contactEmail]}>
              <MailIcon size={s(24)} color={BLUE} />
              <Text
                allowFontScaling={false}
                numberOfLines={1}
                adjustsFontSizeToFit
                minimumFontScale={0.7}
                style={[styles.infoText, { fontSize: fs(20), marginLeft: s(8), flexShrink: 1 }]}
              >
                {STAFF.email}
              </Text>
            </View>
          </View>
        </View>
      </View>

      {/* Task numbers */}
      <View style={[styles.card, styles.statsRow, { marginTop: s(16), borderRadius: s(18), paddingVertical: s(14) }]}>
        {stats.map((stat, index) => (
          <View key={stat.key} style={[styles.stat, index > 0 && styles.statDivider]}>
            <View style={[styles.statIcon, { width: s(52), height: s(52), borderRadius: s(26), backgroundColor: stat.bg }]}>
              {stat.icon(s(28))}
            </View>
            <View style={[styles.statText, { marginLeft: s(8) }]}>
              <Text allowFontScaling={false} style={[styles.statValue, { fontSize: fs(34), lineHeight: fs(40) }]}>
                {stat.value}
              </Text>
              <Text allowFontScaling={false} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.7} style={[styles.statLabel, { fontSize: fs(17), lineHeight: fs(22) }]}>
                {t(stat.label)}
              </Text>
            </View>
          </View>
        ))}
      </View>

      {/* Account */}
      <View style={[styles.card, { marginTop: s(16), borderRadius: s(18) }]}>
        {INFO_ROWS.map((row, index) => renderRow(row, index === INFO_ROWS.length - 1))}
      </View>

      {/* Preferences and help */}
      <View style={[styles.card, { marginTop: s(16), borderRadius: s(18) }]}>
        {SETTING_ROWS.map((row, index) => renderRow(row, index === SETTING_ROWS.length - 1))}
      </View>

      {/* Logout */}
      <TouchableOpacity
        activeOpacity={0.85}
        onPress={handleLogout}
        accessibilityRole="button"
        accessibilityLabel={t('Logout')}
        style={[styles.logout, { marginTop: s(16), borderRadius: s(18), padding: s(14) }]}
      >
        <View style={[styles.rowIcon, { width: s(64), height: s(64), borderRadius: s(32), backgroundColor: '#FBDADA' }]}>
          <LogoutIcon size={s(32)} color={RED} />
        </View>
        <View style={[styles.rowText, { marginLeft: s(14) }]}>
          <Text allowFontScaling={false} style={[styles.logoutTitle, { fontSize: fs(25), lineHeight: fs(31) }]}>
            {t('Logout')}
          </Text>
          <Text allowFontScaling={false} numberOfLines={1} style={[styles.rowSub, { fontSize: fs(19), lineHeight: fs(24) }]}>
            {t('Sign out from your account')}
          </Text>
        </View>
        <ChevronRightIcon size={s(26)} color={RED} />
      </TouchableOpacity>
      <StaffPhotoViewer visible={photoOpen} onClose={() => setPhotoOpen(false)} />
    </MainScreenFrame>
  );
};

const styles = StyleSheet.create({
  identity: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  avatar: {
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#DDE8FA',
    borderWidth: 3,
    borderColor: '#E8EDF5',
  },
  identityText: {
    flex: 1,
  },
  identityTop: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  identityNames: {
    flex: 1,
  },
  name: {
    fontFamily: typography.fonts.bold,
    color: NAVY,
  },
  role: {
    fontFamily: typography.fonts.medium,
    color: BLUE,
  },
  infoLine: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  infoText: {
    fontFamily: typography.fonts.regular,
    color: NAVY,
  },
  idPill: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-start',
    backgroundColor: '#E8EFFC',
  },
  idLabel: {
    fontFamily: typography.fonts.regular,
    color: BODY,
  },
  idValue: {
    fontFamily: typography.fonts.bold,
    color: NAVY,
  },
  contact: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  contactDivider: {
    width: 1,
    backgroundColor: '#D6E1F5',
  },
  contactEmail: {
    flex: 1,
  },
  card: {
    borderWidth: 1,
    borderColor: '#E1E8F4',
    backgroundColor: '#FAFBFF',
  },
  statsRow: {
    flexDirection: 'row',
  },
  stat: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 4,
  },
  statText: {
    flexShrink: 1,
  },
  statDivider: {
    borderLeftWidth: 1,
    borderLeftColor: '#E1E8F4',
  },
  statIcon: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  statValue: {
    fontFamily: typography.fonts.bold,
    color: NAVY,
  },
  statLabel: {
    fontFamily: typography.fonts.regular,
    color: BODY,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  rowDivider: {
    position: 'absolute',
    bottom: 0,
    height: 1,
    backgroundColor: '#E8EDF5',
  },
  rowIcon: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  rowText: {
    flex: 1,
  },
  rowTitle: {
    fontFamily: typography.fonts.bold,
    color: NAVY,
  },
  rowSub: {
    fontFamily: typography.fonts.regular,
    color: BODY,
  },
  langPill: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#E8EDF5',
  },
  langOption: {
    height: '100%',
    justifyContent: 'center',
  },
  langOptionActive: {
    backgroundColor: NAVY,
  },
  langText: {
    fontFamily: typography.fonts.semibold,
    color: NAVY,
  },
  langTextActive: {
    color: '#FFFFFF',
  },
  verified: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#DDF1E2',
  },
  verifiedText: {
    fontFamily: typography.fonts.semibold,
    color: '#1B7F3B',
  },
  logout: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#F5D3D3',
    backgroundColor: '#FDF0F0',
  },
  logoutTitle: {
    fontFamily: typography.fonts.bold,
    color: RED,
  },
});
