import React, { useMemo, useState } from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import Svg, { Circle, Path } from 'react-native-svg';
import { useNavigation } from '@react-navigation/native';
import { MainScreenFrame } from '../../../components/layout/MainScreenFrame';
import { NavigationProp } from '../../../navigation/types';
import { useDesignScale } from '../../../theme/responsive';
import { useT } from '../../../i18n';
import { typography } from '../../../theme/typography';
import {
  CalendarIcon,
  ChevronLeftIcon,
  ChevronRightIcon,
  ClockIcon,
  FileTextIcon,
  GroupIcon,
  PinIcon,
  CheckCircleIcon,
  AlertCircleIcon,
  TaskKindIcon,
} from '../../tasks/components/TaskIcons';
import { formatDate, formatTime } from '../../tasks/data';
import { useAssignments, useRefreshAssignmentsOnFocus } from '../../volunteer/assignmentsStore';
import { ApiAssignment } from '../../volunteer/services/volunteerApiService';
import { ROLE_LABEL } from '../../volunteer/screens/AssignmentsScreen';
import {
  DOT_COLOR,
  MONTH_NAMES,
  SCHEDULE_STATUS,
  ScheduleItem,
  ScheduleStatus,
  WEEKDAY_LONG,
  WEEKDAY_SHORT,
  sameDay,
} from '../data';

const NAVY = '#082855';
const BLUE = '#1E56A0';
const BODY = '#3C4F6B';
const MUTED = '#7A8AA3';

type FilterKey = 'all' | 'today' | 'upcoming' | 'new';

const FILTER_LABEL: Record<FilterKey, string> = {
  all: 'All',
  today: 'Today',
  upcoming: 'Upcoming',
  new: 'New',
};

const startOfDay = (date: Date | number) => {
  const d = new Date(date);
  return new Date(d.getFullYear(), d.getMonth(), d.getDate());
};

const addDays = (date: Date, days: number) => new Date(date.getFullYear(), date.getMonth(), date.getDate() + days);

/** One case assignment as a schedule row: on the case's scheduled day (or the day it was assigned).
 * Not answered yet = "Pending"; accepted = "Upcoming" for a later day, otherwise "Scheduled". */
const assignmentToItem = (a: ApiAssignment, todayMs: number): ScheduleItem => {
  const at = new Date(a.case?.scheduledAt ?? a.createdAt).getTime();
  const status: ScheduleStatus =
    a.status === 'ASSIGNED' ? 'pending' : startOfDay(at).getTime() > todayMs ? 'upcoming' : 'scheduled';
  return {
    id: a._id,
    at,
    title: 'Case Assignment',
    caseId: a.case?.caseId ?? '-',
    location: a.case?.city || '-',
    person: `${ROLE_LABEL[a.role] ?? a.role} Volunteer`,
    relation: '',
    status,
    deadlineAt: at,
    kind: 'family',
  };
};

const StatusIcon: React.FC<{ status: ScheduleStatus; size: number; color: string }> = ({ status, size, color }) => {
  switch (status) {
    case 'in_progress':
      return (
        <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
          <Circle cx="12" cy="12" r="10" fill={color} />
          <Path d="M10 8l6 4-6 4z" fill="#FFFFFF" />
        </Svg>
      );
    case 'scheduled':
      return <ClockIcon size={size} color={color} />;
    case 'pending':
      return <FileTextIcon size={size} color={color} />;
    case 'upcoming':
      return <CalendarIcon size={size} color={color} />;
    case 'overdue':
      return <AlertCircleIcon size={size} color={color} />;
    case 'completed':
      return <CheckCircleIcon size={size} color={color} />;
  }
};

export const ScheduleScreen: React.FC = () => {
  const navigation = useNavigation<NavigationProp<'Schedule'>>();
  const { s, fst: fs } = useDesignScale();
  const { t } = useT();
  const { items: assignments } = useAssignments();
  useRefreshAssignmentsOnFocus();

  // Real "today" and the volunteer's own case assignments from the backend; nothing is typed in.
  const today = useMemo(() => startOfDay(Date.now()), []);
  const [selected, setSelected] = useState<Date>(today);
  const [filter, setFilter] = useState<FilterKey>('all');
  // Only open work: waiting for an answer or accepted (declined, withdrawn and completed drop off).
  const items: ScheduleItem[] = useMemo(
    () =>
      assignments
        .filter(a => a.status === 'ASSIGNED' || a.status === 'ACCEPTED')
        .map(a => assignmentToItem(a, today.getTime())),
    [assignments, today],
  );

  // The week strip runs Sunday to Saturday around the selected day.
  const weekStart = useMemo(() => addDays(selected, -selected.getDay()), [selected]);
  const weekDays = useMemo(() => Array.from({ length: 7 }, (_, i) => addDays(weekStart, i)), [weekStart]);
  const monthLabel = `${t(MONTH_NAMES[selected.getMonth()])} ${selected.getFullYear()}`;

  const dayItems = useMemo(
    () => items.filter(item => sameDay(item.at, selected)).sort((a, b) => a.at - b.at),
    [items, selected],
  );
  const upcomingItems = useMemo(
    () =>
      items.filter(item => startOfDay(item.at).getTime() > startOfDay(today).getTime() && !sameDay(item.at, selected)).sort(
        (a, b) => a.at - b.at,
      ),
    [items, selected, today],
  );
  const newItems = useMemo(() => items.filter(item => item.status === 'pending'), [items]);

  const counts: Record<FilterKey, number> = {
    all: items.length,
    today: dayItems.length,
    upcoming: items.filter(item => startOfDay(item.at).getTime() > startOfDay(today).getTime()).length,
    new: newItems.length,
  };

  const moveWeek = (weeks: number) => setSelected(addDays(selected, weeks * 7));
  const goToday = () => {
    setSelected(today);
    setFilter('all');
  };

  const isToday = sameDay(selected, today);
  const dateText = `${selected.getDate()} ${t(MONTH_NAMES[selected.getMonth()])} ${selected.getFullYear()}`;
  const dayTitle = isToday ? t('Today, {date}', { date: dateText }) : dateText;

  const showDay = filter === 'all' || filter === 'today';
  const showUpcoming = filter === 'all' || filter === 'upcoming';
  const showNew = filter === 'new';
  const upcomingList = filter === 'upcoming' ? items.filter(item => startOfDay(item.at).getTime() > startOfDay(today).getTime()) : upcomingItems;


  // A row opens its assignment (accept / decline, case details).
  const handleItemPress = (item: ScheduleItem) => {
    navigation.navigate('AssignmentDetail', { assignmentId: item.id });
  };

  const renderCard = (item: ScheduleItem, byDate: boolean) => {
    const meta = SCHEDULE_STATUS[item.status];
    const at = new Date(item.at);
    const [time, meridiem] = formatTime(item.at).split(' ');
    return (
      <TouchableOpacity
        key={item.id}
        activeOpacity={0.85}
        onPress={() => handleItemPress(item)}
        accessibilityRole="button"
        accessibilityLabel={`${t(item.title)}, ${t(meta.label)}`}
        style={[styles.card, { marginTop: s(12), borderRadius: s(18) }]}
      >
        <View style={[styles.timeBlock, { width: s(84), backgroundColor: meta.tint }]}>
          {byDate ? (
            <>
              <Text allowFontScaling={false} style={[styles.dateDay, { fontSize: fs(34), lineHeight: fs(40) }]}>
                {at.getDate()}
              </Text>
              <Text allowFontScaling={false} style={[styles.dateText, { fontSize: fs(22), lineHeight: fs(28) }]}>
                {t(MONTH_NAMES[at.getMonth()].slice(0, 3))}
              </Text>
              <Text allowFontScaling={false} style={[styles.dateWeek, { fontSize: fs(19), lineHeight: fs(24) }]}>
                {t(WEEKDAY_SHORT[at.getDay()])}
              </Text>
            </>
          ) : (
            <>
              <Text allowFontScaling={false} style={[styles.timeText, { fontSize: fs(24), lineHeight: fs(30) }]}>
                {time}
              </Text>
              <Text allowFontScaling={false} style={[styles.timeText, { fontSize: fs(24), lineHeight: fs(30) }]}>
                {t(meridiem)}
              </Text>
            </>
          )}
        </View>

        <View style={[styles.thumb, { width: s(78), height: s(78), borderRadius: s(12), marginLeft: s(6), backgroundColor: meta.tint }]}>
          <TaskKindIcon kind={item.kind} size={s(40)} color={meta.color} />
        </View>

        <View style={[styles.cardMain, { marginLeft: s(8), paddingVertical: s(10) }]}>
          <Text allowFontScaling={false} numberOfLines={2} style={[styles.cardTitle, { fontSize: fs(24), lineHeight: fs(29) }]}>
            {t(item.title)}
          </Text>
          {item.custom ? (
            <View style={[styles.line, { marginTop: s(6) }]}>
              <CalendarIcon size={s(20)} color={BLUE} />
              <Text allowFontScaling={false} numberOfLines={2} style={[styles.lineText, { fontSize: fs(19), lineHeight: fs(24), marginLeft: s(6) }]}>
                {t('Added by you')}
              </Text>
            </View>
          ) : (
            <>
          <View style={[styles.casePill, { paddingHorizontal: s(8), borderRadius: s(8), marginTop: s(3) }]}>
            <Text allowFontScaling={false} numberOfLines={1} style={[styles.caseText, { fontSize: fs(18), lineHeight: fs(24) }]}>
              {t('Case ID')}: {item.caseId}
            </Text>
          </View>
          <View style={[styles.line, { marginTop: s(4) }]}>
            <View style={{ marginTop: s(2) }}>
              <PinIcon size={s(20)} color={BLUE} />
            </View>
            <Text allowFontScaling={false} numberOfLines={1} style={[styles.lineText, { fontSize: fs(19), lineHeight: fs(24), marginLeft: s(6) }]}>
              {t(item.location)}
            </Text>
          </View>
          <View style={[styles.line, { marginTop: s(2) }]}>
            <View style={{ marginTop: s(2) }}>
              <GroupIcon size={s(20)} color={BLUE} />
            </View>
            <Text allowFontScaling={false} numberOfLines={2} style={[styles.lineText, { fontSize: fs(19), lineHeight: fs(24), marginLeft: s(6) }]}>
              {item.relation ? `${t(item.person)}  ·  ${t('Family')}: ${t(item.relation)}` : t(item.person)}
            </Text>
          </View>
            </>
          )}
        </View>

        <View style={[styles.cardSide, { width: s(150), paddingVertical: s(10), paddingRight: s(4) }]}>
          <View
            style={[
              styles.statusPill,
              { height: s(38), borderRadius: s(19), paddingHorizontal: s(10), backgroundColor: meta.background },
            ]}
          >
            <StatusIcon status={item.status} size={s(22)} color={meta.color} />
            <Text allowFontScaling={false} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.75} style={[styles.statusText, { flexShrink: 1 }, { fontSize: fs(19), marginLeft: s(5), color: meta.color }]}>
              {t(meta.label)}
            </Text>
          </View>
          <Text allowFontScaling={false} style={[styles.deadlineLabel, { fontSize: fs(17), lineHeight: fs(22), marginTop: s(8) }]}>
            {t('Date')}
          </Text>
          <Text allowFontScaling={false} style={[styles.deadlineValue, { fontSize: fs(18), lineHeight: fs(23) }]}>
            {formatDate(item.deadlineAt)}
          </Text>
          <Text allowFontScaling={false} style={[styles.deadlineValue, { fontSize: fs(18), lineHeight: fs(23) }]}>
            {formatTime(item.deadlineAt)}
          </Text>
        </View>

        <View style={{ alignSelf: 'center', paddingRight: s(8) }}>
          <ChevronRightIcon size={s(24)} color={NAVY} />
        </View>
      </TouchableOpacity>
    );
  };

  const renderHeading = (title: string, right?: React.ReactNode) => (
    <View style={[styles.sectionRow, { marginTop: s(20) }]}>
      <Text allowFontScaling={false} numberOfLines={1} style={[styles.sectionTitle, { fontSize: fs(30), lineHeight: fs(38) }]}>
        {title}
      </Text>
      {right}
    </View>
  );

  return (
    <MainScreenFrame title={t('Schedule')} subtitle={t('Plan • Track • Complete')} active="schedule">
      {/* Month, week navigation and quick actions */}
      <View style={styles.monthRow}>
        <TouchableOpacity
          onPress={() => moveWeek(-1)}
          hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
          accessibilityRole="button"
          accessibilityLabel={t('Previous week')}
        >
          <ChevronLeftIcon size={s(30)} color={NAVY} />
        </TouchableOpacity>
        <Text
          allowFontScaling={false}
          numberOfLines={1}
          adjustsFontSizeToFit
          style={[styles.monthText, { fontSize: fs(34), lineHeight: fs(42), marginHorizontal: s(6), flexShrink: 1 }]}
        >
          {monthLabel}
        </Text>
        <TouchableOpacity
          onPress={() => moveWeek(1)}
          hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
          accessibilityRole="button"
          accessibilityLabel={t('Next week')}
        >
          <ChevronRightIcon size={s(30)} color={NAVY} />
        </TouchableOpacity>

        <View style={{ flex: 1 }} />

        <TouchableOpacity
          onPress={goToday}
          activeOpacity={0.85}
          accessibilityRole="button"
          style={[styles.outlineButton, { height: s(52), borderRadius: s(12), paddingHorizontal: s(12) }]}
        >
          <CalendarIcon size={s(24)} color={NAVY} />
          <Text allowFontScaling={false} style={[styles.outlineText, { fontSize: fs(19), marginLeft: s(6) }]}>
            {t('Today')}
          </Text>
        </TouchableOpacity>
      </View>

      {/* Week strip */}
      <View style={[styles.weekStrip, { marginTop: s(14), borderRadius: s(16), padding: s(4) }]}>
        {weekDays.map(day => {
          const active = sameDay(day, selected);
          const onDay = items.filter(item => sameDay(item.at, day)).sort((a, b) => a.at - b.at);
          const dot = onDay.length ? DOT_COLOR[onDay[0].status] : null;
          return (
            <TouchableOpacity
              key={day.getTime()}
              activeOpacity={0.85}
              onPress={() => setSelected(day)}
              accessibilityRole="button"
              accessibilityState={{ selected: active }}
              style={[styles.dayCell, { height: s(100), borderRadius: s(12) }, active && styles.dayCellActive]}
            >
              <Text
                allowFontScaling={false}
                style={[styles.dayName, { fontSize: fs(18), lineHeight: fs(24), color: active ? '#FFFFFF' : MUTED }]}
              >
                {t(WEEKDAY_SHORT[day.getDay()])}
              </Text>
              <Text
                allowFontScaling={false}
                style={[styles.dayNumber, { fontSize: fs(30), lineHeight: fs(38), color: active ? '#FFFFFF' : onDay.length ? NAVY : '#B4C0D2' }]}
              >
                {day.getDate()}
              </Text>
              <View
                style={{
                  width: s(10),
                  height: s(10),
                  borderRadius: s(5),
                  marginTop: s(4),
                  backgroundColor: dot ? (active ? '#FFFFFF' : dot) : 'transparent',
                }}
              />
            </TouchableOpacity>
          );
        })}
      </View>

      {/* Filters: four equal cells plus the filter button, all the same height */}
      <View style={[styles.filterRow, { marginTop: s(14), columnGap: s(6) }]}>
        {(Object.keys(FILTER_LABEL) as FilterKey[]).map(key => {
          const on = filter === key;
          const danger = key === 'new';
          const textColor = on ? '#FFFFFF' : danger ? '#D32F2F' : NAVY;
          return (
            <TouchableOpacity
              key={key}
              activeOpacity={0.85}
              onPress={() => setFilter(key)}
              accessibilityRole="button"
              accessibilityState={{ selected: on }}
              accessibilityLabel={`${t(FILTER_LABEL[key])}, ${counts[key]}`}
              style={[
                styles.chip,
                {
                  height: s(84),
                  borderRadius: s(16),
                  paddingHorizontal: s(4),
                  backgroundColor: on ? NAVY : danger ? '#FDF0F0' : '#F1F5FD',
                  borderColor: on ? NAVY : danger ? '#F5D3D3' : '#D6E1F5',
                },
              ]}
            >
              <View
                style={[
                  styles.chipCount,
                  {
                    minWidth: s(40),
                    height: s(32),
                    borderRadius: s(16),
                    backgroundColor: on ? '#FFFFFF' : danger ? '#FBDADA' : '#DDE8FA',
                  },
                ]}
              >
                <Text
                  allowFontScaling={false}
                  style={[styles.chipCountText, { fontSize: fs(20), color: on ? NAVY : danger ? '#D32F2F' : BLUE }]}
                >
                  {counts[key]}
                </Text>
              </View>
              <Text
                allowFontScaling={false}
                numberOfLines={1}
                adjustsFontSizeToFit
                minimumFontScale={0.7}
                style={[styles.chipText, { fontSize: fs(19), marginTop: s(4), color: textColor }]}
              >
                {t(FILTER_LABEL[key])}
              </Text>
            </TouchableOpacity>
          );
        })}
      </View>

      {showDay && (
        <>
          {renderHeading(
            dayTitle,
            <Text allowFontScaling={false} style={[styles.weekdayName, { fontSize: fs(24), marginLeft: s(10) }]}>
              {t(WEEKDAY_LONG[selected.getDay()])}
            </Text>,
          )}
          {dayItems.length === 0 ? (
            <Text allowFontScaling={false} style={[styles.empty, { fontSize: fs(20), paddingVertical: s(30) }]}>
              {t('No assignments on this day.')}
            </Text>
          ) : (
            dayItems.map(item => renderCard(item, false))
          )}
        </>
      )}

      {showUpcoming && upcomingList.length > 0 && (
        <>
          {renderHeading(
            t('Upcoming Assignments'),
            filter === 'all' ? (
              <TouchableOpacity onPress={() => setFilter('upcoming')} accessibilityRole="button">
                <Text allowFontScaling={false} style={[styles.viewAll, { fontSize: fs(21) }]}>
                  {t('View All')}
                </Text>
              </TouchableOpacity>
            ) : null,
          )}
          {upcomingList.map(item => renderCard(item, true))}
        </>
      )}

      {showNew && (
        <>
          {renderHeading(t('Waiting for your reply'))}
          {newItems.map(item => renderCard(item, true))}
        </>
      )}
    </MainScreenFrame>
  );
};

const styles = StyleSheet.create({
  monthRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    rowGap: 8,
  },
  monthText: {
    fontFamily: typography.fonts.bold,
    color: NAVY,
  },
  outlineButton: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#C9D6EA',
    backgroundColor: '#FFFFFF',
  },
  outlineText: {
    fontFamily: typography.fonts.semibold,
    color: NAVY,
  },
  solidButton: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: NAVY,
  },
  solidText: {
    fontFamily: typography.fonts.semibold,
    color: '#FFFFFF',
  },
  weekStrip: {
    flexDirection: 'row',
    borderWidth: 1,
    borderColor: '#E1E8F4',
    backgroundColor: '#FFFFFF',
  },
  dayCell: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  dayCellActive: {
    backgroundColor: NAVY,
  },
  dayName: {
    fontFamily: typography.fonts.medium,
  },
  dayNumber: {
    fontFamily: typography.fonts.bold,
  },
  filterRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  chip: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
  },
  chipText: {
    maxWidth: '100%',
    fontFamily: typography.fonts.semibold,
  },
  chipCount: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 4,
  },
  chipCountText: {
    fontFamily: typography.fonts.bold,
  },
  filterButton: {
    alignItems: 'center',
    justifyContent: 'center',
    flexDirection: 'row',
    borderWidth: 1,
    borderColor: '#C9D6EA',
    backgroundColor: '#FFFFFF',
  },
  sectionRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  sectionTitle: {
    flexShrink: 1,
    fontFamily: typography.fonts.bold,
    color: NAVY,
  },
  weekdayName: {
    fontFamily: typography.fonts.semibold,
    color: NAVY,
  },
  viewAll: {
    fontFamily: typography.fonts.semibold,
    color: BLUE,
    textDecorationLine: 'underline',
  },
  empty: {
    fontFamily: typography.fonts.regular,
    color: BODY,
    textAlign: 'center',
  },
  card: {
    flexDirection: 'row',
    alignItems: 'stretch',
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: '#E1E8F4',
    backgroundColor: '#FFFFFF',
  },
  timeBlock: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  timeText: {
    fontFamily: typography.fonts.bold,
    color: NAVY,
    textAlign: 'center',
  },
  dateDay: {
    fontFamily: typography.fonts.bold,
    color: NAVY,
  },
  dateText: {
    fontFamily: typography.fonts.semibold,
    color: NAVY,
  },
  dateWeek: {
    fontFamily: typography.fonts.regular,
    color: BODY,
  },
  thumb: {
    alignSelf: 'center',
    alignItems: 'center',
    justifyContent: 'center',
  },
  cardMain: {
    flex: 1,
  },
  cardTitle: {
    fontFamily: typography.fonts.bold,
    color: NAVY,
  },
  casePill: {
    alignSelf: 'flex-start',
    backgroundColor: '#EAF1FD',
  },
  caseText: {
    fontFamily: typography.fonts.medium,
    color: BLUE,
  },
  line: {
    flexDirection: 'row',
    alignItems: 'flex-start',
  },
  lineText: {
    flex: 1,
    fontFamily: typography.fonts.regular,
    color: BODY,
  },
  cardSide: {
    alignItems: 'flex-end',
    justifyContent: 'center',
  },
  statusPill: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  statusText: {
    fontFamily: typography.fonts.semibold,
  },
  deadlineLabel: {
    fontFamily: typography.fonts.regular,
    color: MUTED,
  },
  deadlineValue: {
    fontFamily: typography.fonts.medium,
    color: NAVY,
    textAlign: 'right',
  },
});
