import React from 'react';
import { Alert, Linking, StyleSheet, Switch, Text, TouchableOpacity, View } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { MainScreenFrame } from '../../../components/layout/MainScreenFrame';
import { NavigationProp } from '../../../navigation/types';
import { useDesignScale } from '../../../theme/responsive';
import { useT } from '../../../i18n';
import { typography } from '../../../theme/typography';
import { AppLanguage, useLanguage } from '../../language/LanguageContext';
import { useBackgroundMusic } from '../../audio/BackgroundMusicContext';
import { CameraIcon, ChevronRightIcon, MessageIcon } from '../../tasks/components/TaskIcons';
import { GearIcon, GlobeIcon, InfoIcon, MusicIcon, ShieldCheckIcon } from '../ProfileIcons';
import { RupeeCircleIcon } from '../HelpIcons';
import {
  AlertFilledIcon,
  BellIcon,
  CheckFilledIcon,
  DownloadIcon,
  GridIcon,
  LocationPinIcon,
  MegaphoneIcon,
} from '../SettingsIcons';
import {
  ToggleKey,
  setToggle,
  useAppSettings,
} from '../appSettings';

const NAVY = '#082855';
const BLUE = '#1E56A0';
const BODY = '#3C4F6B';
const GREEN = '#1B7F3B';
const ORANGE = '#E8801C';
const PURPLE = '#5B3FC0';
const RED = '#D32F2F';

const LANGUAGE_OPTIONS: Array<{ code: AppLanguage; label: string; a11y: string }> = [
  { code: 'en', label: 'English', a11y: 'Switch to English' },
  { code: 'hi', label: 'हिंदी', a11y: 'Switch to Hindi' },
];

interface ToggleRow {
  key: ToggleKey;
  title: string;
  subtitle: string;
  bg: string;
  icon: (size: number) => React.ReactNode;
}

const NOTIFICATION_ROWS: ToggleRow[] = [
  { key: 'taskUpdates', title: 'Task Updates', subtitle: 'Get notified about task assignment, status changes and approvals', bg: '#D7EFDD', icon: size => <CheckFilledIcon size={size} color={GREEN} /> },
  { key: 'deadlines', title: 'Deadline Reminders', subtitle: 'Get reminders before task deadlines', bg: '#FDE6CF', icon: size => <AlertFilledIcon size={size} color={ORANGE} /> },
  { key: 'managerComments', title: 'Manager Comments', subtitle: 'Get notified when manager adds comments', bg: '#E5E0FA', icon: size => <MessageIcon size={size} color={PURPLE} /> },
  { key: 'announcements', title: 'General Announcements', subtitle: 'Receive important updates from central office', bg: '#DDE8FA', icon: size => <MegaphoneIcon size={size} color={BLUE} /> },
  { key: 'expenses', title: 'Expense & Reimbursement Updates', subtitle: 'Get updates on expense approval and payment', bg: '#FBDADA', icon: size => <RupeeCircleIcon size={size} color={RED} /> },
];

export const SystemSettingsScreen: React.FC = () => {
  const navigation = useNavigation<NavigationProp<'SystemSettings'>>();
  const { s, fst: fs } = useDesignScale();
  const { t } = useT();
  const { language, setLanguage } = useLanguage();
  const { enabled: musicOn, toggle: toggleMusic } = useBackgroundMusic();
  const settings = useAppSettings();

  const trackColors = { false: '#C9D6EA', true: '#2F6BFF' };

  const renderSection = (
    icon: React.ReactNode,
    title: string,
    subtitle: string,
    rows: React.ReactNode[],
  ) => (
    <View style={[styles.card, { marginTop: s(14), borderRadius: s(18) }]}>
      <View style={[styles.sectionHead, { padding: s(14) }]}>
        <View style={{ width: s(46), alignItems: 'center' }}>{icon}</View>
        <View style={[styles.flex, { marginLeft: s(10) }]}>
          <Text allowFontScaling={false} numberOfLines={1} style={[styles.sectionTitle, { fontSize: fs(30), lineHeight: fs(37) }]}>
            {t(title)}
          </Text>
          <Text allowFontScaling={false} numberOfLines={2} style={[styles.sub, { fontSize: fs(20), lineHeight: fs(26) }]}>
            {t(subtitle)}
          </Text>
        </View>
      </View>
      {rows.map((row, index) => (
        <View key={index}>
          <View style={[styles.divider, { marginHorizontal: s(14) }]} />
          {row}
        </View>
      ))}
    </View>
  );

  const renderRow = (
    key: string,
    bg: string,
    icon: React.ReactNode,
    title: string,
    subtitle: string,
    right: React.ReactNode,
    onPress?: () => void,
    chevron = false,
  ) => (
    <TouchableOpacity
      key={key}
      activeOpacity={onPress ? 0.8 : 1}
      onPress={onPress}
      disabled={!onPress}
      accessibilityRole={onPress ? 'button' : undefined}
      accessibilityLabel={t(title)}
      style={[styles.row, { paddingVertical: s(11), paddingHorizontal: s(14) }]}
    >
      <View style={[styles.rowIcon, { width: s(64), height: s(64), borderRadius: s(32), backgroundColor: bg }]}>
        {icon}
      </View>
      <View style={[styles.flex, { marginLeft: s(12) }]}>
        <Text allowFontScaling={false} numberOfLines={2} style={[styles.rowTitle, { fontSize: fs(25), lineHeight: fs(31) }]}>
          {t(title)}
        </Text>
        <Text allowFontScaling={false} numberOfLines={2} style={[styles.sub, { fontSize: fs(19), lineHeight: fs(24) }]}>
          {t(subtitle)}
        </Text>
      </View>
      {right}
      {chevron && (
        <View style={{ marginLeft: s(8) }}>
          <ChevronRightIcon size={s(24)} color={NAVY} />
        </View>
      )}
    </TouchableOpacity>
  );

  const renderToggle = (row: ToggleRow) => {
    const value = settings.toggles[row.key];
    return renderRow(
      row.key,
      row.bg,
      row.icon(s(30)),
      row.title,
      row.subtitle,
      <Switch value={value} onValueChange={next => setToggle(row.key, next)} trackColor={trackColors} thumbColor="#FFFFFF" />,
      () => setToggle(row.key, !value),
    );
  };

  return (
    <MainScreenFrame
      hideGreeting
      onBack={() => navigation.goBack()}
      title={t('App Settings')}
      subtitle={t('Customize your app experience')}
      active="profile"
    >
      {renderSection(
        <GearIcon size={s(38)} color={NAVY} />,
        'App Preferences',
        'Set your language and general preferences',
        [
          renderRow(
            'language',
            '#DDE8FA',
            <GlobeIcon size={s(30)} color={BLUE} />,
            'Language',
            'Choose your preferred language',
            <View style={[styles.segments, { marginLeft: s(8) }]}>
              {LANGUAGE_OPTIONS.map((option, index) => {
                const active = language === option.code;
                return (
                  <TouchableOpacity
                    key={option.code}
                    activeOpacity={0.8}
                    onPress={() => setLanguage(option.code)}
                    accessibilityRole="button"
                    accessibilityState={{ selected: active }}
                    accessibilityLabel={option.a11y}
                    style={[
                      styles.segment,
                      { height: s(46), borderRadius: s(10), paddingHorizontal: s(12), marginLeft: index > 0 ? s(6) : 0 },
                      active && styles.segmentActive,
                    ]}
                  >
                    <Text allowFontScaling={false} style={[styles.segmentText, { fontSize: fs(19), color: active ? '#FFFFFF' : NAVY }]}>
                      {option.label}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </View>,
          ),
        ],
      )}

      {renderSection(
        <BellIcon size={s(38)} color={NAVY} />,
        'Notifications',
        'Manage the type of notifications you receive',
        NOTIFICATION_ROWS.map(renderToggle),
      )}

      {renderSection(
        <GridIcon size={s(34)} color={NAVY} />,
        'App Features',
        'Manage app feature settings',
        [
          renderRow(
            'music',
            '#D7EFDD',
            <MusicIcon size={s(30)} color={GREEN} />,
            'Sound & Music',
            'Enable or disable app sounds and background music',
            <Switch value={musicOn} onValueChange={toggleMusic} trackColor={trackColors} thumbColor="#FFFFFF" />,
            toggleMusic,
          ),
          renderToggle({
            key: 'location',
            title: 'Live Location Tracking',
            subtitle: 'Allow location access for task tracking',
            bg: '#FBDADA',
            icon: size => <LocationPinIcon size={size} color={RED} />,
          }),
          renderRow(
            'camera',
            '#DDE8FA',
            <CameraIcon size={s(30)} color={BLUE} />,
            'Camera & Media Access',
            'Allow access to capture and upload photos & videos',
            null,
            () => Linking.openSettings().catch(() => Alert.alert(t('Unable to open link'))),
            true,
          ),
          renderToggle({
            key: 'autoUpload',
            title: 'Auto Upload',
            subtitle: 'Automatically upload photos/videos when connected to internet',
            bg: '#DDE8FA',
            icon: size => <DownloadIcon size={size} color={BLUE} />,
          }),
        ],
      )}

      {renderSection(
        <ShieldCheckIcon size={s(38)} color={NAVY} />,
        'About App',
        'Version and app information',
        [
          renderRow(
            'about',
            '#DDE8FA',
            <InfoIcon size={s(30)} color={BLUE} />,
            'About App',
            `${t('Version 1.0.0')}  |  ${t('A Namo Gange Trust Initiative')}`,
            null,
            () => Alert.alert(t('About Moksha Sewa Volunteer'), `${t('Version 1.0.0')}\n${t('A Namo Gange Trust Initiative')}`),
            true,
          ),
        ],
      )}
    </MainScreenFrame>
  );
};

const styles = StyleSheet.create({
  flex: { flex: 1 },
  sub: { fontFamily: typography.fonts.regular, color: BODY },
  card: { borderWidth: 1, borderColor: '#E1E8F4', backgroundColor: '#FAFBFF', overflow: 'hidden' },
  sectionHead: { flexDirection: 'row', alignItems: 'center', backgroundColor: '#F1F5FC' },
  sectionTitle: { fontFamily: typography.fonts.bold, color: NAVY },
  divider: { height: 1, backgroundColor: '#E8EDF5' },
  row: { flexDirection: 'row', alignItems: 'center' },
  rowIcon: { alignItems: 'center', justifyContent: 'center' },
  rowTitle: { fontFamily: typography.fonts.bold, color: NAVY },
  segments: { flexDirection: 'row', alignItems: 'center' },
  segment: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#EEF3FA',
    borderWidth: 1,
    borderColor: '#E1E8F4',
  },
  segmentActive: { backgroundColor: NAVY, borderColor: NAVY },
  segmentText: { fontFamily: typography.fonts.medium },
});
