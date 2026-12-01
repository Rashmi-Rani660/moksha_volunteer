import React, { useCallback, useState } from 'react';
import { ActivityIndicator, RefreshControl, ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { useFocusEffect, useNavigation } from '@react-navigation/native';
import { MainScreenFrame } from '../../../components/layout/MainScreenFrame';
import { NavigationProp } from '../../../navigation/types';
import { useDesignScale } from '../../../theme/responsive';
import { useT } from '../../../i18n';
import { typography } from '../../../theme/typography';
import { ApiAssignment, AssignmentStatus, fetchMyAssignments } from '../services/volunteerApiService';

const NAVY = '#082855';
const BLUE = '#1E56A0';
const MUTED = '#6B7C96';

export const ASSIGNMENT_STATUS_META: Record<AssignmentStatus, { label: string; color: string; bg: string }> = {
  ASSIGNED: { label: 'New', color: BLUE, bg: '#DDE8FA' },
  ACCEPTED: { label: 'Accepted', color: '#1B7F3B', bg: '#D7EFDD' },
  DECLINED: { label: 'Declined', color: '#D32F2F', bg: '#FBDADA' },
  COMPLETED: { label: 'Completed', color: '#3C4F6B', bg: '#E8EDF5' },
  WITHDRAWN: { label: 'Withdrawn', color: '#B8760A', bg: '#FBEBC4' },
};

export const ROLE_LABEL: Record<string, string> = { PRIMARY: 'Primary', SUPPORT: 'Support', DRIVER: 'Driver' };

export const formatDateTime = (value?: string) => {
  if (!value) {
    return '-';
  }
  const d = new Date(value);
  return Number.isNaN(d.getTime())
    ? '-'
    : d.toLocaleString('en-IN', { day: '2-digit', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' });
};

/** Cases the office has assigned to this volunteer (GET /volunteers/me/assignments). */
export const AssignmentsScreen: React.FC = () => {
  const navigation = useNavigation<NavigationProp<'Assignments'>>();
  const { s, fst: fs } = useDesignScale();
  const { t } = useT();
  const [items, setItems] = useState<ApiAssignment[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState('');

  const load = useCallback(async (pull = false) => {
    pull ? setRefreshing(true) : setLoading(true);
    setError('');
    try {
      setItems(await fetchMyAssignments());
    } catch (e: any) {
      setError(e?.message || 'Could not load assignments.');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  // Reload whenever the screen comes back into view (e.g. after accepting one).
  useFocusEffect(
    useCallback(() => {
      load();
    }, [load]),
  );

  return (
    <MainScreenFrame
      hideGreeting
      onBack={() => navigation.goBack()}
      title={t('My Assignments')}
      subtitle={t('Cases assigned to you by the office')}
      active="profile">
      {loading ? (
        <ActivityIndicator color={BLUE} style={{ marginTop: s(40) }} />
      ) : (
        <ScrollView
          refreshControl={<RefreshControl refreshing={refreshing} onRefresh={() => load(true)} />}
          contentContainerStyle={{ paddingBottom: s(24) }}>
          {error ? (
            <View style={{ alignItems: 'center', marginTop: s(30) }}>
              <Text allowFontScaling={false} style={[styles.muted, { fontSize: fs(22), textAlign: 'center' }]}>{t(error)}</Text>
              <TouchableOpacity onPress={() => load()} style={[styles.retry, { marginTop: s(14), borderRadius: s(12), paddingVertical: s(10), paddingHorizontal: s(26) }]}>
                <Text allowFontScaling={false} style={[styles.retryText, { fontSize: fs(21) }]}>{t('Try Again')}</Text>
              </TouchableOpacity>
            </View>
          ) : items.length === 0 ? (
            <Text allowFontScaling={false} style={[styles.muted, { fontSize: fs(22), textAlign: 'center', marginTop: s(40) }]}>
              {t('No assignments yet.')}
            </Text>
          ) : (
            items.map(item => {
              const meta = ASSIGNMENT_STATUS_META[item.status] ?? ASSIGNMENT_STATUS_META.ASSIGNED;
              return (
                <TouchableOpacity
                  key={item._id}
                  activeOpacity={0.85}
                  onPress={() => navigation.navigate('AssignmentDetail', { assignmentId: item._id })}
                  accessibilityRole="button"
                  style={[styles.card, { borderRadius: s(16), padding: s(16), marginTop: s(12) }]}>
                  <View style={styles.rowBetween}>
                    <Text allowFontScaling={false} style={[styles.caseNo, { fontSize: fs(24) }]}>
                      {item.case?.caseId ?? t('Case')}
                    </Text>
                    <View style={[styles.badge, { backgroundColor: meta.bg, borderRadius: s(12), paddingHorizontal: s(10), paddingVertical: s(4) }]}>
                      <Text allowFontScaling={false} style={[styles.badgeText, { color: meta.color, fontSize: fs(17) }]}>{t(meta.label)}</Text>
                    </View>
                  </View>
                  <Text allowFontScaling={false} style={[styles.body, { fontSize: fs(20), marginTop: s(6) }]}>
                    {t('Role')}: {t(ROLE_LABEL[item.role] ?? item.role)}
                    {item.case?.city ? `  ·  ${item.case.city}` : ''}
                  </Text>
                  <Text allowFontScaling={false} style={[styles.muted, { fontSize: fs(18), marginTop: s(4) }]}>
                    {t('Scheduled')}: {formatDateTime(item.case?.scheduledAt)}
                  </Text>
                  {item.note ? (
                    <Text allowFontScaling={false} numberOfLines={2} style={[styles.body, { fontSize: fs(19), marginTop: s(6) }]}>
                      {item.note}
                    </Text>
                  ) : null}
                </TouchableOpacity>
              );
            })
          )}
        </ScrollView>
      )}
    </MainScreenFrame>
  );
};

const styles = StyleSheet.create({
  card: { borderWidth: 1, borderColor: '#E1E8F4', backgroundColor: '#FFFFFF' },
  rowBetween: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  caseNo: { fontFamily: typography.fonts.bold, color: NAVY },
  badge: {},
  badgeText: { fontFamily: typography.fonts.semibold },
  body: { fontFamily: typography.fonts.medium, color: '#3C4F6B' },
  muted: { fontFamily: typography.fonts.medium, color: MUTED },
  retry: { backgroundColor: BLUE },
  retryText: { fontFamily: typography.fonts.semibold, color: '#FFFFFF' },
});
