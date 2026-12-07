import React, { useEffect, useMemo, useState } from 'react';
import { ActivityIndicator, RefreshControl, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { MainScreenFrame } from '../../../components/layout/MainScreenFrame';
import { NavigationProp } from '../../../navigation/types';
import { useDesignScale } from '../../../theme/responsive';
import { typography } from '../../../theme/typography';
import { useT } from '../../../i18n';
import { ArrowInIcon, ArrowOutIcon, MicIcon, MissedCallIcon } from '../../family/FamilyIcons';
import { ChevronRightIcon } from '../../tasks/components/TaskIcons';
import { ContactPicker } from '../../messages/components/ContactPicker';
import { HandsetIcon, HandsetOutlineIcon } from '../CallIcons';
import { RoleChip, SmallAvatar } from '../components/PersonBadge';
import {
  CALL_FILTERS,
  CallFilter,
  CallPerson,
  CallRecord,
  STATUS_LABEL,
  dayLabelOf,
  durationLabel,
  loadMoreCallHistory,
  refreshCallHistory,
  setVisibleHistory,
  sameDay,
  timeOf,
  toCallPerson,
  typeLabel,
  useCallCounts,
  useCallHistory,
} from '../callData';

const NAVY = '#082855';
const BODY = '#3C4F6B';
const BLUE = '#1E56A0';
const GREEN = '#1B7F3B';
const RED = '#D32F2F';
const MAX_CONTENT_WIDTH = 720;

const STATUS_TONE: Record<CallRecord['status'], { bg: string; fg: string }> = {
  completed: { bg: '#E3F4E8', fg: GREEN },
  missed: { bg: '#FDE7E7', fg: RED },
  declined: { bg: '#FFF1DC', fg: '#B45309' },
  cancelled: { bg: '#EEF2F9', fg: BODY },
  busy: { bg: '#FFF1DC', fg: '#B45309' },
  unavailable: { bg: '#EEF2F9', fg: BODY },
  failed: { bg: '#FDE7E7', fg: RED },
};

/** Team audio calls from the server: All / Incoming / Outgoing / Missed / Rejected, grouped by day. */
export const TeamCallHistoryScreen: React.FC = () => {
  const navigation = useNavigation<NavigationProp<'TeamCallHistory'>>();
  const { s, fst: fs } = useDesignScale();
  const { t } = useT();
  const [filter, setFilter] = useState<CallFilter>('all');
  const list = useCallHistory(filter);
  const counts = useCallCounts();
  const [pickerOpen, setPickerOpen] = useState(false);
  const [pulling, setPulling] = useState(false);

  // Each tab loads when opened (and again on every visit, so a call just made is there)
  useEffect(() => {
    refreshCallHistory(filter).catch(() => {});
  }, [filter]);
  useEffect(() => navigation.addListener('focus', () => refreshCallHistory(filter).catch(() => {})), [navigation, filter]);
  // Which tab is on screen: after a call only that one loads again
  useEffect(() => {
    const show = () => setVisibleHistory(filter);
    const hide = () => setVisibleHistory(null);
    if (navigation.isFocused()) {
      show();
    }
    const offFocus = navigation.addListener('focus', show);
    const offBlur = navigation.addListener('blur', hide);
    return () => {
      offFocus();
      offBlur();
      hide();
    };
  }, [navigation, filter]);

  const onPull = () => {
    setPulling(true);
    refreshCallHistory(filter).finally(() => setPulling(false));
  };

  const groups = useMemo(() => {
    const result: Array<{ at: number; items: CallRecord[] }> = [];
    list.items.forEach(call => {
      const last = result[result.length - 1];
      if (last && sameDay(last.at, call.at)) {
        last.items.push(call);
      } else {
        result.push({ at: call.at, items: [call] });
      }
    });
    return result;
  }, [list.items]);

  const callPerson = (person: CallPerson) => navigation.navigate('TeamCall', { person, direction: 'outgoing' });

  const renderCall = (call: CallRecord) => {
    const missed = call.status === 'missed';
    const tone = STATUS_TONE[call.status];
    const duration = durationLabel(call.durationSec, t('min'), t('sec'));
    const typeColor = missed ? RED : call.direction === 'incoming' ? BLUE : GREEN;
    return (
      <TouchableOpacity
        key={call.id}
        activeOpacity={0.75}
        onPress={() => navigation.navigate('TeamContact', { person: call.person })}
        accessibilityRole="button"
        accessibilityLabel={`${call.person.name}. ${t(typeLabel(call))}`}
        style={[styles.row, styles.card, { padding: s(16), borderRadius: s(20), marginTop: s(12) }]}
      >
        <SmallAvatar person={call.person} size={s(84)} />
        <View style={[styles.flex, { marginLeft: s(16) }]}>
          <View style={styles.nameRow}>
            <Text allowFontScaling={false} numberOfLines={1} style={[styles.name, { fontSize: fs(27), marginRight: s(10) }, missed && { color: RED }]}>
              {call.person.name}
            </Text>
            <RoleChip role={call.person.role} label={t(call.person.role === 'volunteer' ? 'Volunteer' : 'Staff')} fontSize={fs(16)} radius={s(6)} />
          </View>
          <View style={[styles.row, { marginTop: s(4) }]}>
            {missed ? (
              <MissedCallIcon size={s(24)} color={typeColor} />
            ) : call.direction === 'incoming' ? (
              <ArrowInIcon size={s(24)} color={typeColor} />
            ) : (
              <ArrowOutIcon size={s(24)} color={typeColor} />
            )}
            <Text allowFontScaling={false} numberOfLines={1} style={[styles.meta, { fontSize: fs(21), marginLeft: s(8) }]}>
              {t(typeLabel(call))}  •  {timeOf(call.at)}
              {duration ? `  •  ${duration}` : ''}
            </Text>
          </View>
          <View style={[styles.row, { marginTop: s(6), columnGap: s(8) }]}>
            <View style={[styles.status, { backgroundColor: tone.bg, borderRadius: s(8), paddingHorizontal: s(10), paddingVertical: s(2) }]}>
              <Text allowFontScaling={false} style={[styles.statusText, { fontSize: fs(18), color: tone.fg }]}>
                {t(STATUS_LABEL[call.status])}
              </Text>
            </View>
            {call.recording?.status === 'ready' && (
              <View style={[styles.status, styles.recorded, { borderRadius: s(8), paddingHorizontal: s(10), paddingVertical: s(2) }]}>
                <Text allowFontScaling={false} style={[styles.statusText, { fontSize: fs(18), color: BLUE }]}>
                  ● {t('Recorded')}
                </Text>
              </View>
            )}
          </View>
        </View>
        <TouchableOpacity
          activeOpacity={0.8}
          onPress={() => callPerson(call.person)}
          hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
          accessibilityRole="button"
          accessibilityLabel={`${t('Audio Call')} ${call.person.name}`}
          style={[styles.callBack, { width: s(68), height: s(68), borderRadius: s(34), marginLeft: s(10) }]}
        >
          <HandsetOutlineIcon size={s(32)} color={BLUE} />
        </TouchableOpacity>
      </TouchableOpacity>
    );
  };

  return (
    <>
      <MainScreenFrame
        hideGreeting
        onBack={() => navigation.goBack()}
        title={t('Team Calls')}
        subtitle={t('Audio calls with staff and volunteers')}
        active="home"
        refreshControl={<RefreshControl refreshing={pulling} onRefresh={onPull} colors={[BLUE]} />}
        headerRight={
          <TouchableOpacity
            activeOpacity={0.85}
            onPress={() => setPickerOpen(true)}
            accessibilityRole="button"
            accessibilityLabel={t('New Call')}
            style={[styles.newCall, { height: s(60), borderRadius: s(12), paddingHorizontal: s(14) }]}
          >
            <HandsetIcon size={s(24)} />
            <Text allowFontScaling={false} numberOfLines={1} style={[styles.newCallText, { fontSize: fs(22), marginLeft: s(8) }]}>
              {t('New Call')}
            </Text>
          </TouchableOpacity>
        }
      >
        <View style={styles.content}>
          {/* Call recordings */}
          <TouchableOpacity
            activeOpacity={0.8}
            onPress={() => navigation.navigate('CallRecordings')}
            accessibilityRole="button"
            accessibilityLabel={t('Call Recordings')}
            style={[styles.row, styles.card, { padding: s(16), borderRadius: s(20), marginBottom: s(14) }]}
          >
            <View style={[styles.recIcon, { width: s(64), height: s(64), borderRadius: s(32) }]}>
              <MicIcon size={s(32)} color={BLUE} />
            </View>
            <View style={[styles.flex, { marginLeft: s(14) }]}>
              <Text allowFontScaling={false} style={[styles.name, { fontSize: fs(25) }]}>
                {t('Call Recordings')}
              </Text>
              <Text allowFontScaling={false} numberOfLines={1} style={[styles.meta, { fontSize: fs(20) }]}>
                {t('Listen to your recorded calls')}
              </Text>
            </View>
            <ChevronRightIcon size={s(30)} color={BLUE} />
          </TouchableOpacity>

          {/* Filters */}
          <View style={[styles.row, { columnGap: s(6) }]}>
            {CALL_FILTERS.map(item => {
              const selected = filter === item.key;
              return (
                <TouchableOpacity
                  key={item.key}
                  activeOpacity={0.85}
                  onPress={() => setFilter(item.key)}
                  accessibilityRole="button"
                  accessibilityState={{ selected }}
                  style={[
                    styles.tab,
                    {
                      height: s(58),
                      borderRadius: s(29),
                      paddingHorizontal: s(4),
                      backgroundColor: selected ? '#DCE8FA' : '#FFFFFF',
                      borderColor: selected ? BLUE : '#C9D4E6',
                    },
                  ]}
                >
                  <Text
                    allowFontScaling={false}
                    numberOfLines={1}
                    adjustsFontSizeToFit
                    minimumFontScale={0.7}
                    style={[styles.tabText, { fontSize: fs(19), color: selected ? NAVY : BODY }, item.key === 'missed' && counts.missed > 0 && !selected && { color: RED }]}
                  >
                    {t(item.label)} ({counts[item.key]})
                  </Text>
                </TouchableOpacity>
              );
            })}
          </View>

          {/* Calls, grouped by day */}
          {groups.length === 0 ? (
            <View style={[styles.emptyBox, { marginTop: s(40), padding: s(30), borderRadius: s(20) }]}>
              {list.loading || !list.loaded ? (
                <ActivityIndicator color={BLUE} />
              ) : (
                <>
                  <HandsetOutlineIcon size={s(60)} color="#9AAAC4" />
                  <Text allowFontScaling={false} style={[styles.empty, { fontSize: fs(24), marginTop: s(12) }]}>
                    {list.error ? t('Calls could not be loaded. Pull down to try again.') : t('No calls in this category.')}
                  </Text>
                </>
              )}
            </View>
          ) : (
            groups.map(group => (
              <View key={group.at} style={{ marginTop: s(18) }}>
                <Text allowFontScaling={false} style={[styles.dayText, { fontSize: fs(22) }]}>
                  {t(dayLabelOf(group.at))}
                </Text>
                {group.items.map(renderCall)}
              </View>
            ))
          )}

          {/* Older calls, a page at a time */}
          {list.hasMore && groups.length > 0 && (
            <TouchableOpacity
              activeOpacity={0.8}
              disabled={list.loading}
              onPress={() => loadMoreCallHistory(filter)}
              accessibilityRole="button"
              style={[styles.more, { marginTop: s(22), borderRadius: s(16), paddingVertical: s(16) }]}
            >
              {list.loading ? (
                <ActivityIndicator color={BLUE} />
              ) : (
                <Text allowFontScaling={false} style={[styles.moreText, { fontSize: fs(21) }]}>
                  {t('Load older calls')}
                </Text>
              )}
            </TouchableOpacity>
          )}
          <View style={{ height: s(40) }} />
        </View>
      </MainScreenFrame>

      {/* New call: pick a staff member or volunteer */}
      <ContactPicker
        visible={pickerOpen}
        title={t('New Call')}
        onClose={() => setPickerOpen(false)}
        onDone={people => {
          setPickerOpen(false);
          if (people[0]) {
            const person = toCallPerson(people[0]);
            setTimeout(() => callPerson(person), 150);
          }
        }}
      />
    </>
  );
};

const styles = StyleSheet.create({
  flex: { flex: 1 },
  content: { width: '100%', maxWidth: MAX_CONTENT_WIDTH, alignSelf: 'center' },
  row: { flexDirection: 'row', alignItems: 'center' },
  card: {
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#DDE5F2',
    shadowColor: '#0B2A5B',
    shadowOpacity: 0.08,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 3 },
    elevation: 2,
  },
  tab: { flex: 1, alignItems: 'center', justifyContent: 'center', borderWidth: 1 },
  tabText: { fontFamily: typography.fonts.semibold },
  dayText: { fontFamily: typography.fonts.semibold, color: BLUE, marginBottom: 2 },
  nameRow: { flexDirection: 'row', alignItems: 'center' },
  name: { fontFamily: typography.fonts.semibold, color: NAVY, flexShrink: 1 },
  meta: { fontFamily: typography.fonts.regular, color: '#5B6B84', flexShrink: 1 },
  status: { alignSelf: 'flex-start' },
  recorded: { backgroundColor: '#E6EEFB' },
  recIcon: { alignItems: 'center', justifyContent: 'center', backgroundColor: '#EAF0FB' },
  statusText: { fontFamily: typography.fonts.semibold },
  callBack: { alignItems: 'center', justifyContent: 'center', backgroundColor: '#EAF0FB', borderWidth: 1, borderColor: '#D6E1F5' },
  newCall: { flexDirection: 'row', alignItems: 'center', backgroundColor: NAVY },
  newCallText: { fontFamily: typography.fonts.semibold, color: '#FFFFFF' },
  emptyBox: { alignItems: 'center', backgroundColor: '#F4F7FC' },
  empty: { fontFamily: typography.fonts.medium, color: BODY, textAlign: 'center' },
  more: { alignItems: 'center', borderWidth: 1, borderColor: '#B9CDF0', backgroundColor: '#F6F9FF' },
  moreText: { fontFamily: typography.fonts.semibold, color: BLUE },
});
