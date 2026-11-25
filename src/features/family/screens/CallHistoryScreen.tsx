import React, { useMemo, useState } from 'react';
import { Alert, Linking, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { useNavigation, useRoute } from '@react-navigation/native';
import { MainScreenFrame } from '../../../components/layout/MainScreenFrame';
import { NavigationProp, ScreenRouteProp } from '../../../navigation/types';
import { useDesignScale } from '../../../theme/responsive';
import { useT } from '../../../i18n';
import { typography } from '../../../theme/typography';
import { PersonIcon, PhoneIcon } from '../../profile/ProfileIcons';
import { CaseSelector } from '../components/CaseSelector';
import { useFamilyCases } from '../store';
import { CallLog, CallType, formatDuration, logOutgoingCall, useCallLogs } from '../calls';
import { ArrowInIcon, ArrowOutIcon, MissedCallIcon } from '../FamilyIcons';

const NAVY = '#082855';
const BODY = '#3C4F6B';
const BLUE = '#1E56A0';
const GREEN = '#1B7F3B';
const RED = '#D32F2F';
const MAX_CONTENT_WIDTH = 720;
const COMPACT_WIDTH = 330;
const DAY = 24 * 60 * 60 * 1000;

type FilterKey = 'all' | CallType;

const FILTERS: Array<{ key: FilterKey; label: string }> = [
  { key: 'all', label: 'All' },
  { key: 'missed', label: 'Missed' },
  { key: 'incoming', label: 'Incoming' },
  { key: 'outgoing', label: 'Outgoing' },
];

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

const dayKey = (at: number) => {
  const date = new Date(at);
  return `${date.getFullYear()}-${date.getMonth()}-${date.getDate()}`;
};

const timeOf = (at: number) => {
  const date = new Date(at);
  const hours = date.getHours();
  const minutes = date.getMinutes();
  const hour12 = hours % 12 === 0 ? 12 : hours % 12;
  return `${hour12 < 10 ? '0' : ''}${hour12}:${minutes < 10 ? '0' : ''}${minutes} ${hours >= 12 ? 'PM' : 'AM'}`;
};

const TypeIcon: React.FC<{ type: CallType; size: number; color?: string }> = ({ type, size, color }) => {
  if (type === 'outgoing') {
    return <ArrowOutIcon size={size} color={color} />;
  }
  if (type === 'incoming') {
    return <ArrowInIcon size={size} color={color} />;
  }
  return <MissedCallIcon size={size} color={color} />;
};

const TYPE_COLOR: Record<CallType, string> = { outgoing: GREEN, incoming: BLUE, missed: RED };
const TYPE_LABEL: Record<CallType, string> = { outgoing: 'Outgoing Call', incoming: 'Incoming Call', missed: 'Missed Call' };

export const CallHistoryScreen: React.FC = () => {
  const navigation = useNavigation<NavigationProp<'CallHistory'>>();
  const { params } = useRoute<ScreenRouteProp<'CallHistory'>>();
  const { s, fst: fs, width: screenWidth } = useDesignScale();
  const { t } = useT();
  const cases = useFamilyCases();
  const allCalls = useCallLogs();

  const [caseIndex, setCaseIndex] = useState(Math.max(cases.findIndex(item => item.id === params?.caseId), 0));
  const [filter, setFilter] = useState<FilterKey>('all');
  const [boxWidth, setBoxWidth] = useState(Math.min(screenWidth, MAX_CONTENT_WIDTH));
  const compact = boxWidth < COMPACT_WIDTH;

  const current = cases[caseIndex];
  const calls = useMemo(
    () => allCalls.filter(call => call.caseId === current.id).sort((a, b) => b.at - a.at),
    [allCalls, current.id],
  );

  const visible = filter === 'all' ? calls : calls.filter(c => c.type === filter);

  // Group the visible calls by day (already newest first).
  const groups = useMemo(() => {
    const result: Array<{ key: string; at: number; items: CallLog[] }> = [];
    visible.forEach(call => {
      const key = dayKey(call.at);
      const last = result[result.length - 1];
      if (last && last.key === key) {
        last.items.push(call);
      } else {
        result.push({ key, at: call.at, items: [call] });
      }
    });
    return result;
  }, [visible]);

  const dayLabel = (at: number) => {
    if (dayKey(at) === dayKey(Date.now())) {
      return t('Today');
    }
    if (dayKey(at) === dayKey(Date.now() - DAY)) {
      return t('Yesterday');
    }
    const date = new Date(at);
    return `${date.getDate()} ${MONTHS[date.getMonth()]} ${date.getFullYear()}`;
  };

  const callBack = (call: CallLog) => {
    const contact = current.contacts.find(item => item.id === call.contactId);
    if (!contact) {
      Alert.alert(call.name, t('This contact is no longer available.'));
      return;
    }
    logOutgoingCall(current.id, contact.id, contact.name);
    Linking.openURL(`tel:+91${contact.phone}`).catch(() => Alert.alert(t('Unable to open this file.')));
  };

  const renderCall = (call: CallLog) => {
    const contact = current.contacts.find(item => item.id === call.contactId);
    const missed = call.type === 'missed';
    const duration = formatDuration(call.durationSec, t('min'), t('sec'));
    return (
      <TouchableOpacity
        key={call.id}
        activeOpacity={0.7}
        onPress={() => callBack(call)}
        accessibilityRole="button"
        accessibilityLabel={`${t('Call')} ${call.name}`}
        style={[styles.row, { paddingVertical: s(12) }]}
      >
        <View style={[styles.avatar, { width: s(84), height: s(84), borderRadius: s(42), backgroundColor: contact?.tint ?? '#E1EAFA' }]}>
          <PersonIcon size={s(46)} color={contact?.tintColor ?? BLUE} />
        </View>
        <View style={[styles.flex, { marginLeft: s(16) }]}>
          <Text allowFontScaling={false} numberOfLines={1} style={[styles.name, { fontSize: fs(26) }, missed && { color: RED }]}>
            {call.name}
          </Text>
          <View style={[styles.typeRow, { marginTop: s(4) }]}>
            <TypeIcon type={call.type} size={s(24)} color={missed ? RED : TYPE_COLOR[call.type]} />
            <Text allowFontScaling={false} numberOfLines={1} style={[styles.typeText, { fontSize: fs(21), marginLeft: s(8) }]}>
              {t(TYPE_LABEL[call.type])}  •  {timeOf(call.at)}
              {duration ? `  •  ${duration}` : ''}
            </Text>
          </View>
        </View>
        <View style={[styles.callButton, { width: s(60), height: s(60), borderRadius: s(30), marginLeft: s(8) }]}>
          <PhoneIcon size={s(32)} color={BLUE} />
        </View>
      </TouchableOpacity>
    );
  };

  return (
    <MainScreenFrame
      hideGreeting
      onBack={() => navigation.goBack()}
      title={t('Call History')}
      subtitle={t('Communication log with the family')}
      active="home"
    >
      <View style={styles.content} onLayout={event => setBoxWidth(event.nativeEvent.layout.width)}>
        <CaseSelector initiallyPicked={Boolean(params?.caseId)}
          cases={cases}
          selectedIndex={caseIndex}
          onSelect={index => {
            setCaseIndex(index);
            setFilter('all');
          }}
          compact={compact}
        />

        {/* Filter chips */}
        <View style={[styles.tabRow, { marginTop: s(14), columnGap: s(8) }]}>
          {FILTERS.map(item => {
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
                <Text allowFontScaling={false} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.75} style={[styles.tabText, { fontSize: fs(22), color: selected ? NAVY : BODY }]}>
                  {t(item.label)}
                </Text>
              </TouchableOpacity>
            );
          })}
        </View>

        {/* Calls grouped by day */}
        {groups.length === 0 ? (
          <Text allowFontScaling={false} style={[styles.empty, { fontSize: fs(23), marginTop: s(30) }]}>
            {t('No calls in this category.')}
          </Text>
        ) : (
          groups.map(group => (
            <View key={group.key} style={{ marginTop: s(14) }}>
              <Text allowFontScaling={false} style={[styles.dayText, { fontSize: fs(22) }]}>
                {dayLabel(group.at)}
              </Text>
              {group.items.map(renderCall)}
            </View>
          ))
        )}
      </View>
    </MainScreenFrame>
  );
};

const styles = StyleSheet.create({
  flex: { flex: 1 },
  content: { width: '100%', maxWidth: MAX_CONTENT_WIDTH, alignSelf: 'center' },
  tabRow: { flexDirection: 'row' },
  tab: { flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', borderWidth: 1 },
  tabText: { fontFamily: typography.fonts.semibold },
  empty: { fontFamily: typography.fonts.medium, color: BODY, textAlign: 'center' },
  dayText: { fontFamily: typography.fonts.semibold, color: BLUE, marginBottom: 2 },
  row: { flexDirection: 'row', alignItems: 'center' },
  avatar: { alignItems: 'center', justifyContent: 'center' },
  name: { fontFamily: typography.fonts.semibold, color: NAVY },
  typeRow: { flexDirection: 'row', alignItems: 'center' },
  typeText: { fontFamily: typography.fonts.regular, color: '#5B6B84', flexShrink: 1 },
  callButton: { alignItems: 'center', justifyContent: 'center' },
});
