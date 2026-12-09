import React, { useCallback, useEffect, useState } from 'react';
import { ActivityIndicator, Alert, StyleSheet, Text, TextInput, TouchableOpacity, View } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { MainScreenFrame } from '../../../components/layout/MainScreenFrame';
import { NavigationProp } from '../../../navigation/types';
import { useDesignScale } from '../../../theme/responsive';
import { useT } from '../../../i18n';
import { typography } from '../../../theme/typography';
import { authService } from '../../auth/services/authService';
import { useTaskViews } from '../../tasks/progress/store';
import {
  ApiVolunteerProfile,
  AVAILABILITY_OPTIONS,
  PREFERRED_ROLES,
  SCHEDULE_PREFERENCES,
  VolunteerAvailability,
  fetchVolunteerProfile,
  updateAvailability,
  updateUserAccount,
  updateVolunteerProfile,
} from '../services/volunteerApiService';

const NAVY = '#082855';
const BLUE = '#1E56A0';
const MUTED = '#6B7C96';

export const AVAILABILITY_META: Record<VolunteerAvailability, { label: string; color: string; bg: string }> = {
  AVAILABLE: { label: 'Available', color: '#1B7F3B', bg: '#D7EFDD' },
  BUSY: { label: 'Busy', color: '#B8760A', bg: '#FBEBC4' },
  UNAVAILABLE: { label: 'Unavailable', color: '#D32F2F', bg: '#FBDADA' },
};

const errorText = (e: any) => e?.message || 'Something went wrong. Please try again.';

/** The volunteer's own record: availability toggle plus editable account and volunteer details. */
export const VolunteerProfileScreen: React.FC = () => {
  const navigation = useNavigation<NavigationProp<'VolunteerProfile'>>();
  const { s, fst: fs } = useDesignScale();
  const { t } = useT();
  const tasks = useTaskViews();

  const [profile, setProfile] = useState<ApiVolunteerProfile | null>(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');
  const [saving, setSaving] = useState(false);
  const [availabilityBusy, setAvailabilityBusy] = useState(false);

  const [form, setForm] = useState({
    name: '',
    email: '',
    city: '',
    state: '',
    address: '',
    pincode: '',
    skills: '',
    schedulePreference: '',
    preferredRole: '',
  });

  const fillForm = (p: ApiVolunteerProfile) =>
    setForm({
      name: p.name ?? '',
      email: p.email ?? '',
      city: p.city ?? '',
      state: p.state ?? '',
      address: p.address ?? '',
      pincode: p.pincode ?? '',
      skills: (p.skills ?? []).join(', '),
      schedulePreference: p.schedulePreference ?? '',
      preferredRole: p.preferredRole ?? '',
    });

  const load = useCallback(async () => {
    setLoading(true);
    setLoadError('');
    try {
      const p = await fetchVolunteerProfile();
      setProfile(p);
      fillForm(p);
    } catch (e) {
      setLoadError(errorText(e));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const changeAvailability = async (value: VolunteerAvailability) => {
    if (!profile || profile.availability === value) {
      return;
    }
    setAvailabilityBusy(true);
    try {
      const updated = await updateAvailability(value);
      setProfile(prev => (prev ? { ...prev, availability: updated?.availability ?? value } : prev));
    } catch (e) {
      Alert.alert(t('Could not update'), t(errorText(e)));
    } finally {
      setAvailabilityBusy(false);
    }
  };

  const save = async () => {
    if (!profile) {
      return;
    }
    if (form.pincode && !/^\d{6}$/.test(form.pincode.trim())) {
      Alert.alert(t('Check details'), t('Enter a valid 6-digit pincode'));
      return;
    }
    setSaving(true);
    try {
      const account: { name?: string; email?: string } = {};
      if (form.name.trim() && form.name.trim() !== (profile.name ?? '')) {
        account.name = form.name.trim();
      }
      if (form.email.trim() && form.email.trim() !== (profile.email ?? '')) {
        account.email = form.email.trim();
      }
      if (Object.keys(account).length) {
        await updateUserAccount(account);
      }

      const details: Record<string, any> = {};
      const setIfChanged = (key: keyof typeof form, current?: string) => {
        const v = form[key].trim();
        if (v && v !== (current ?? '')) {
          details[key] = v;
        }
      };
      setIfChanged('city', profile.city);
      setIfChanged('state', profile.state);
      setIfChanged('address', profile.address);
      setIfChanged('pincode', profile.pincode);
      setIfChanged('schedulePreference', profile.schedulePreference);
      setIfChanged('preferredRole', profile.preferredRole);
      const skills = form.skills.split(',').map(x => x.trim()).filter(Boolean);
      if (skills.join(',') !== (profile.skills ?? []).join(',')) {
        details.skills = skills;
      }
      if (Object.keys(details).length) {
        await updateVolunteerProfile(details);
      }

      if (!Object.keys(account).length && !Object.keys(details).length) {
        Alert.alert(t('No changes'), t('Nothing to save.'));
        return;
      }
      await load();
      // Name / email are shown in the greeting and Personal Information: refresh them too.
      authService.fetchProfile?.();
      Alert.alert(t('Saved'), t('Your profile has been updated.'));
    } catch (e) {
      Alert.alert(t('Could not save'), t(errorText(e)));
    } finally {
      setSaving(false);
    }
  };

  const field = (key: keyof typeof form, label: string, extra?: Partial<React.ComponentProps<typeof TextInput>>) => (
    <View key={key} style={{ marginBottom: s(14) }}>
      <Text allowFontScaling={false} style={[styles.label, { fontSize: fs(20), marginBottom: s(6) }]}>
        {t(label)}
      </Text>
      <TextInput
        value={form[key]}
        onChangeText={v => setForm(prev => ({ ...prev, [key]: v }))}
        placeholder={t(label)}
        placeholderTextColor="#A3B0C4"
        style={[styles.input, { fontSize: fs(23), borderRadius: s(12), paddingHorizontal: s(14), paddingVertical: s(12) }]}
        {...extra}
      />
    </View>
  );

  const chips = (key: 'schedulePreference' | 'preferredRole', label: string, options: readonly string[]) => (
    <View style={{ marginBottom: s(14) }}>
      <Text allowFontScaling={false} style={[styles.label, { fontSize: fs(20), marginBottom: s(8) }]}>
        {t(label)}
      </Text>
      <View style={styles.chipWrap}>
        {options.map(option => {
          const selected = form[key] === option;
          return (
            <TouchableOpacity
              key={option}
              onPress={() => setForm(prev => ({ ...prev, [key]: option }))}
              style={[
                styles.chip,
                { borderRadius: s(20), paddingHorizontal: s(14), paddingVertical: s(8), marginRight: s(8), marginBottom: s(8) },
                selected && styles.chipSelected,
              ]}
              accessibilityRole="button"
              accessibilityState={{ selected }}>
              <Text allowFontScaling={false} style={[styles.chipText, { fontSize: fs(19) }, selected && styles.chipTextSelected]}>
                {t(option)}
              </Text>
            </TouchableOpacity>
          );
        })}
      </View>
    </View>
  );

  return (
    <MainScreenFrame
      hideGreeting
      onBack={() => navigation.goBack()}
      title={t('Volunteer Profile')}
      subtitle={t('Availability and your volunteer details')}
      active="profile">
      {loading ? (
        <ActivityIndicator color={BLUE} style={{ marginTop: s(40) }} />
      ) : loadError ? (
        <View style={{ alignItems: 'center', marginTop: s(40) }}>
          <Text allowFontScaling={false} style={[styles.muted, { fontSize: fs(22), textAlign: 'center' }]}>
            {t(loadError)}
          </Text>
          <TouchableOpacity onPress={load} style={[styles.primaryBtn, { marginTop: s(16), borderRadius: s(12), paddingVertical: s(12), paddingHorizontal: s(28) }]}>
            <Text allowFontScaling={false} style={[styles.primaryText, { fontSize: fs(22) }]}>{t('Try Again')}</Text>
          </TouchableOpacity>
        </View>
      ) : profile ? (
        <>
          <View style={[styles.card, { borderRadius: s(16), padding: s(16), marginTop: s(8) }]}>
            <Text allowFontScaling={false} style={[styles.cardTitle, { fontSize: fs(25) }]}>{t('My Availability')}</Text>
            <Text allowFontScaling={false} style={[styles.muted, { fontSize: fs(19), marginTop: s(2), marginBottom: s(12) }]}>
              {t('The office sees this before assigning a case')}
            </Text>
            <View style={styles.row}>
              {AVAILABILITY_OPTIONS.map(option => {
                const meta = AVAILABILITY_META[option];
                const selected = profile.availability === option;
                return (
                  <TouchableOpacity
                    key={option}
                    disabled={availabilityBusy}
                    onPress={() => changeAvailability(option)}
                    accessibilityRole="button"
                    accessibilityState={{ selected }}
                    style={[
                      styles.availBtn,
                      { borderRadius: s(12), paddingVertical: s(12), marginHorizontal: s(4) },
                      selected ? { backgroundColor: meta.bg, borderColor: meta.color } : null,
                    ]}>
                    <Text allowFontScaling={false} style={[styles.availText, { fontSize: fs(20) }, selected && { color: meta.color }]}>
                      {t(meta.label)}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </View>
            <View style={[styles.row, { marginTop: s(14) }]}>
              <Stat label="Volunteer Code" value={profile.code || '-'} s={s} fs={fs} t={t} />
              <Stat label="Status" value={profile.status || '-'} s={s} fs={fs} t={t} />
              <Stat label="Tasks" value={String(tasks.length)} s={s} fs={fs} t={t} />
            </View>
          </View>

          <View style={[styles.card, { borderRadius: s(16), padding: s(16), marginTop: s(14) }]}>
            <Text allowFontScaling={false} style={[styles.cardTitle, { fontSize: fs(25), marginBottom: s(12) }]}>{t('Edit Details')}</Text>
            {field('name', 'Full Name')}
            {field('email', 'Email', { keyboardType: 'email-address', autoCapitalize: 'none' })}
            {field('city', 'City')}
            {field('state', 'State')}
            {field('address', 'Address', { multiline: true })}
            {field('pincode', 'Pincode', { keyboardType: 'number-pad', maxLength: 6 })}
            {field('skills', 'Skills (comma separated)')}
            {chips('schedulePreference', 'Schedule Preference', SCHEDULE_PREFERENCES)}
            {chips('preferredRole', 'Preferred Role', PREFERRED_ROLES)}
            <TouchableOpacity
              disabled={saving}
              onPress={save}
              style={[styles.primaryBtn, { borderRadius: s(12), paddingVertical: s(14), marginTop: s(6) }, saving && { opacity: 0.6 }]}
              accessibilityRole="button">
              {saving ? <ActivityIndicator color="#FFFFFF" /> : (
                <Text allowFontScaling={false} style={[styles.primaryText, { fontSize: fs(23) }]}>{t('Save Changes')}</Text>
              )}
            </TouchableOpacity>
          </View>
        </>
      ) : null}
    </MainScreenFrame>
  );
};

const Stat: React.FC<{ label: string; value: string; s: (n: number) => number; fs: (n: number) => number; t: (x: string) => string }> = ({ label, value, s, fs, t }) => (
  <View style={{ flex: 1, alignItems: 'center', paddingHorizontal: s(4) }}>
    <Text allowFontScaling={false} numberOfLines={1} style={[styles.statValue, { fontSize: fs(22) }]}>{value}</Text>
    <Text allowFontScaling={false} numberOfLines={1} style={[styles.muted, { fontSize: fs(17), marginTop: s(2) }]}>{t(label)}</Text>
  </View>
);

const styles = StyleSheet.create({
  card: { borderWidth: 1, borderColor: '#E1E8F4', backgroundColor: '#FFFFFF' },
  cardTitle: { fontFamily: typography.fonts.bold, color: NAVY },
  muted: { fontFamily: typography.fonts.medium, color: MUTED },
  label: { fontFamily: typography.fonts.medium, color: MUTED },
  input: { borderWidth: 1, borderColor: '#D5DFEE', backgroundColor: '#F8FAFD', color: NAVY, fontFamily: typography.fonts.medium },
  row: { flexDirection: 'row' },
  availBtn: { flex: 1, alignItems: 'center', borderWidth: 1, borderColor: '#D5DFEE', backgroundColor: '#F8FAFD' },
  availText: { fontFamily: typography.fonts.semibold, color: MUTED },
  statValue: { fontFamily: typography.fonts.bold, color: NAVY },
  chipWrap: { flexDirection: 'row', flexWrap: 'wrap' },
  chip: { borderWidth: 1, borderColor: '#D5DFEE', backgroundColor: '#F8FAFD' },
  chipSelected: { backgroundColor: '#DDE8FA', borderColor: BLUE },
  chipText: { fontFamily: typography.fonts.medium, color: MUTED },
  chipTextSelected: { color: BLUE, fontFamily: typography.fonts.semibold },
  primaryBtn: { backgroundColor: BLUE, alignItems: 'center' },
  primaryText: { fontFamily: typography.fonts.semibold, color: '#FFFFFF' },
});
