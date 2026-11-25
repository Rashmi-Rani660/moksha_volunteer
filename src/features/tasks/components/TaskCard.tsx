import React from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { useDesignScale } from '../../../theme/responsive';
import { useT } from '../../../i18n';
import { typography } from '../../../theme/typography';
import { formatDate, formatTimeGap, KIND_META, STATUS_META, Task } from '../data';
import {
  ChevronRightIcon,
  StatusIcon,
  TaskKindIcon,
} from './TaskIcons';

const NAVY = '#082855';
const TITLE_NAVY = '#0B2A5B';

interface TaskCardProps {
  task: Task & { percent?: number; submitted?: boolean };
  onPress: (task: Task) => void;
}

export const TaskCard: React.FC<TaskCardProps> = ({ task, onPress }) => {
  const { s, fs } = useDesignScale();
  const { t } = useT();
  const status = STATUS_META[task.status];
  const kind = KIND_META[task.kind];
  // "Due: 23 Oct 2026" with a short note under it: how late it is, or how long is left.
  const dueDate = t('Due: {date}', { date: formatDate(task.dueAt) });
  const gap = formatTimeGap(task.dueAt);
  const dueNote = task.submitted
    ? t('Under review')
    : task.status === 'completed'
      ? null
      : task.status === 'overdue'
      ? null
      : t('Due in {gap}', { gap });
  const pillLabel = task.status === 'overdue' && !task.submitted ? `${status.label} • ${gap}` : status.label;
  const dueLabel = dueNote ? `${dueDate}, ${dueNote}` : dueDate;
  const percent = Math.round(task.percent ?? 0);
  // Only tasks that have been started (or submitted) show a progress line.
  const showProgress = percent > 0 || !!task.submitted;

  return (
    <TouchableOpacity
      activeOpacity={0.85}
      onPress={() => onPress(task)}
      accessibilityRole="button"
      accessibilityLabel={`${task.title}, ${status.label}, ${dueLabel}`}
      style={[
        styles.card,
        {
          minHeight: s(116),
          borderRadius: s(14),
          paddingVertical: s(12),
          paddingLeft: s(14),
          paddingRight: s(8),
        },
      ]}
    >
      <View
        style={[
          styles.kindCircle,
          { width: s(68), height: s(68), borderRadius: s(34), backgroundColor: kind.background },
        ]}
      >
        <TaskKindIcon kind={task.kind} size={s(34)} color={kind.color} />
      </View>

      <View style={[styles.body, { marginLeft: s(16) }]}>
        <Text
          allowFontScaling={false}
          numberOfLines={1}
          style={[styles.title, { fontSize: fs(27), lineHeight: fs(33.5) }]}
        >
          {task.title}
        </Text>
        <Text
          allowFontScaling={false}
          numberOfLines={2}
          style={[styles.description, { fontSize: fs(22), lineHeight: fs(29) }]}
        >
          {task.description}
        </Text>
        {showProgress ? (
          <View style={[styles.progressRow, { marginTop: s(8) }]}>
            <View style={[styles.progressTrack, { height: s(9), borderRadius: s(5) }]}>
              <View
                style={[
                  styles.progressFill,
                  { width: `${percent}%`, borderRadius: s(5), backgroundColor: task.submitted || percent === 100 ? '#2E9D5B' : '#14407F' },
                ]}
              />
            </View>
            <Text
              allowFontScaling={false}
              style={[styles.progressText, { fontSize: fs(18), lineHeight: fs(24), marginLeft: s(8) }]}
            >
              {task.submitted ? t('Submitted') : `${percent}%`}
            </Text>
          </View>
        ) : null}
      </View>

      <View style={[styles.columnDivider, { marginHorizontal: s(10) }]} />

      <View style={[styles.statusColumn, { width: s(222) }]}>
        <View
          style={[
            styles.pill,
            {
              height: s(38),
              borderRadius: s(19),
              paddingHorizontal: s(12),
              backgroundColor: status.background,
            },
          ]}
        >
          <StatusIcon status={task.status} size={s(24)} color={status.color} />
          <Text
            allowFontScaling={false}
            numberOfLines={1}
            style={[styles.pillText, { fontSize: fs(20.5), marginLeft: s(7), color: status.color }]}
          >
            {pillLabel}
          </Text>
        </View>

        <View style={[styles.dueTextWrap, styles.dueCentered, { marginTop: s(8) }]}>
          <Text
            allowFontScaling={false}
            numberOfLines={1}
            style={[
              styles.dueText,
              {
                fontSize: fs(19),
                lineHeight: fs(25),
                color: task.status === 'overdue' || task.status === 'completed' ? status.color : TITLE_NAVY,
              },
            ]}
          >
            {dueDate}
          </Text>
          {dueNote ? (
            <Text
              allowFontScaling={false}
              numberOfLines={1}
              style={[styles.dueNote, { fontSize: fs(17), lineHeight: fs(22), color: status.color }]}
            >
              {dueNote}
            </Text>
          ) : null}
        </View>
      </View>

      <View style={{ marginLeft: s(2) }}>
        <ChevronRightIcon size={s(22)} color={NAVY} />
      </View>
    </TouchableOpacity>
  );
};

const styles = StyleSheet.create({
  card: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#E4EAF3',
    shadowColor: NAVY,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.06,
    shadowRadius: 5,
    elevation: 2,
  },
  kindCircle: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  body: {
    flex: 1,
    minWidth: 0,
  },
  title: {
    fontFamily: typography.fonts.bold,
    color: TITLE_NAVY,
  },
  description: {
    fontFamily: typography.fonts.regular,
    color: '#5B6B84',
  },
  metaRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
  },
  metaItem: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  locationItem: {
    flexShrink: 1,
  },
  metaText: {
    fontFamily: typography.fonts.regular,
    color: '#4B5A73',
  },
  metaStrong: {
    fontFamily: typography.fonts.bold,
    color: TITLE_NAVY,
  },
  locationText: {
    flexShrink: 1,
  },
  progressRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  progressTrack: {
    flex: 1,
    backgroundColor: '#DCE7F6',
    overflow: 'hidden',
  },
  progressFill: {
    height: '100%',
  },
  progressText: {
    fontFamily: typography.fonts.medium,
    color: '#14407F',
  },
  columnDivider: {
    alignSelf: 'stretch',
    width: 1,
    backgroundColor: '#E4EAF3',
  },
  statusColumn: {
    alignItems: 'center',
  },
  sewaIdRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
  },
  pill: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  pillText: {
    fontFamily: typography.fonts.medium,
  },
  dueTextWrap: {
    flexShrink: 1,
    minWidth: 0,
  },
  dueCentered: {
    alignSelf: 'stretch',
    alignItems: 'center',
  },
  dueText: {
    fontFamily: typography.fonts.bold,
    textAlign: 'center',
  },
  dueNote: {
    fontFamily: typography.fonts.medium,
    textAlign: 'center',
  },
});
