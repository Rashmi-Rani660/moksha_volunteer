import React, { useState } from 'react';
import { Alert, Image, Modal, Share, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Video from 'react-native-video';
import { MainScreenFrame } from '../../../components/layout/MainScreenFrame';
import { NavigationProp } from '../../../navigation/types';
import { useDesignScale } from '../../../theme/responsive';
import { useT } from '../../../i18n';
import { typography } from '../../../theme/typography';
import { images } from '../../../assets';
import {
  CalendarIcon,
  CheckCircleIcon,
  ChevronLeftIcon,
  ChevronRightIcon,
  ClockIcon,
  MessageIcon,
  PinIcon,
} from '../../tasks/components/TaskIcons';
import { ClipboardCheckIcon } from '../../profile/ProfileIcons';
import { initialsOf } from '../data';
import { useFamilyCases } from '../store';
import { formatClock, markLiveEventCompleted, useLastLiveEvent } from '../liveStore';
import {
  ArrowShareIcon,
  BarsIcon,
  CloudDownIcon,
  EyeIcon,
  FamilyIcon,
  LayersIcon,
  LiveIcon,
  PlayCircleIcon,
} from '../FamilyIcons';

const NAVY = '#082855';
const BODY = '#3C4F6B';
const BLUE = '#1E56A0';
const GREEN = '#1B7F3B';
const MAX_CONTENT_WIDTH = 760;

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

const timeOf = (at: number) => {
  const date = new Date(at);
  const hours = date.getHours();
  const minutes = date.getMinutes();
  const hour12 = hours % 12 === 0 ? 12 : hours % 12;
  return `${hour12 < 10 ? '0' : ''}${hour12}:${minutes < 10 ? '0' : ''}${minutes} ${hours >= 12 ? 'PM' : 'AM'}`;
};

const dateTimeOf = (at: number) => {
  const date = new Date(at);
  return `${date.getDate()} ${MONTHS[date.getMonth()]} ${date.getFullYear()}, ${timeOf(at)}`;
};

const shortClock = (seconds: number) => {
  const minutes = Math.floor(seconds / 60);
  const rest = seconds % 60;
  return `${minutes < 10 ? '0' : ''}${minutes}:${rest < 10 ? '0' : ''}${rest}`;
};

const AVATAR_COLORS = [
  { bg: '#DDE8FA', fg: '#1E56A0' },
  { bg: '#FBE3EC', fg: '#B83A66' },
  { bg: '#DFF3E6', fg: '#1B7F3B' },
  { bg: '#E5E0FA', fg: '#5B3FC0' },
  { bg: '#FFF1D6', fg: '#B26A00' },
];

export const LiveSummaryScreen: React.FC = () => {
  const navigation = useNavigation<NavigationProp<'LiveSummary'>>();
  const { s, fst: fs, width: screenWidth } = useDesignScale();
  const { t } = useT();
  const insets = useSafeAreaInsets();
  const cases = useFamilyCases();
  const event = useLastLiveEvent();

  const [boxWidth, setBoxWidth] = useState(Math.min(screenWidth, MAX_CONTENT_WIDTH));
  const [allComments, setAllComments] = useState(false);
  const [playing, setPlaying] = useState(false);
  const stacked = boxWidth < 430;
  const compact = boxWidth < 330;

  const newEvent = (
    <TouchableOpacity
      activeOpacity={0.85}
      onPress={() => navigation.replace('LiveStream', event ? { caseId: event.caseId } : undefined)}
      accessibilityRole="button"
      style={[styles.newButton, { height: s(60), borderRadius: s(14), paddingHorizontal: s(14) }]}
    >
      <LiveIcon size={s(28)} color="#FFFFFF" />
      <Text allowFontScaling={false} numberOfLines={1} style={[styles.newText, { fontSize: fs(20), marginLeft: s(8) }]}>
        {t('New Live Event')}
      </Text>
    </TouchableOpacity>
  );

  if (!event) {
    return (
      <MainScreenFrame
        hideGreeting
        onBack={() => navigation.goBack()}
        title={t('Live Event / Streaming')}
        subtitle={t('Share the last rites live with authorized family members')}
        active="home"
        headerRight={newEvent}
      >
        <Text allowFontScaling={false} style={[styles.empty, { fontSize: fs(23), marginTop: s(50) }]}>
          {t('No live event yet. Start one from "New Live Event".')}
        </Text>
      </MainScreenFrame>
    );
  }

  const familyCase = cases.find(item => item.id === event.caseId) ?? cases[0];
  const lastComments = allComments ? event.comments : event.comments.slice(0, 3);

  const shareWithFamily = () =>
    Share.share({
      message: [
        `${event.title} — ${familyCase.caseNo}`,
        `${dateTimeOf(event.startedAt)}`,
        `${t('Duration')}: ${formatClock(event.durationSec)}`,
        `${t('Location')}: ${event.place}`,
        event.shareUrl || `https://mokshasewa.org/live/${encodeURIComponent(familyCase.caseNo)}`,
        t('Moksha Sewa Team'),
      ].join('\n'),
    }).catch(() => undefined);

  // Hands the recorded video to the phone's share sheet (save to gallery, WhatsApp, Drive ...).
  const shareVideo = () => {
    if (!event.recordedUri) {
      Alert.alert(event.title, t('No recording was saved for this event. Turn on "Record" while live to keep a video.'));
      return;
    }
    Share.share({ url: event.recordedUri, message: `${event.title} — ${familyCase.caseNo}` }).catch(() => undefined);
  };

  const watch = () => {
    if (event.recordedUri) {
      setPlaying(true);
    } else {
      Alert.alert(event.title, t('No recording was saved for this event. Turn on "Record" while live to keep a video.'));
    }
  };

  const markCompleted = () => {
    markLiveEventCompleted();
    Alert.alert(t('Mark as Completed'), t('This live event is marked as completed.'));
  };

  const nextSteps = [
    { key: 'video', label: t('Share Video'), icon: <CloudDownIcon size={s(44)} color={NAVY} />, onPress: shareVideo },
    {
      key: 'done',
      label: event.completed ? t('Completed') : t('Mark as Completed'),
      icon: <ClipboardCheckIcon size={s(42)} color={event.completed ? GREEN : NAVY} />,
      onPress: event.completed ? () => undefined : markCompleted,
    },
  ];

  const tiles = [
    { key: 'total', label: 'Total Viewers', value: event.totalViewers, bg: '#E4EEFC', icon: <EyeIcon size={s(38)} color={BLUE} /> },
    { key: 'unique', label: 'Unique Viewers', value: event.uniqueViewers, bg: '#ECEAFB', icon: <FamilyIcon size={s(38)} color="#5B3FC0" /> },
    { key: 'comments', label: 'Comments', value: event.comments.length, bg: '#FFF3E0', icon: <MessageIcon size={s(38)} color="#E8801C" /> },
    { key: 'shares', label: 'Shares', value: event.shares, bg: '#E6F5EA', icon: <ArrowShareIcon size={s(38)} color={GREEN} /> },
  ];

  const info = [
    { key: 'when', label: 'Date & Time', value: dateTimeOf(event.startedAt), icon: <CalendarIcon size={s(28)} color={NAVY} /> },
    { key: 'duration', label: 'Duration', value: formatClock(event.durationSec), icon: <ClockIcon size={s(28)} color={NAVY} /> },
    { key: 'place', label: 'Location', value: event.place, icon: <PinIcon size={s(28)} color={NAVY} /> },
    { key: 'by', label: 'Conducted By', value: 'Moksha Sewa Team', icon: <FamilyIcon size={s(28)} color={NAVY} /> },
  ];

  const card = (children: React.ReactNode, extra?: object) => (
    <View style={[styles.card, { borderRadius: s(18), padding: s(12), marginTop: s(12) }, extra]}>{children}</View>
  );

  const heading = (icon: React.ReactNode, text: string, right?: React.ReactNode) => (
    <View style={[styles.headingRow, { marginBottom: s(8) }]}>
      <View style={styles.headingLeft}>
        {icon}
        <Text allowFontScaling={false} style={[styles.heading, { fontSize: fs(27), marginLeft: s(10) }]}>
          {text}
        </Text>
      </View>
      {right}
    </View>
  );

  return (
    <MainScreenFrame
      hideGreeting
      onBack={() => navigation.goBack()}
      title={t('Live Event / Streaming')}
      subtitle={t('Share the last rites live with authorized family members')}
      active="home"
      headerRight={newEvent}
    >
      <View style={styles.content} onLayout={e => setBoxWidth(e.nativeEvent.layout.width)}>
        {/* Completed banner */}
        <View style={[styles.banner, { borderRadius: s(18), padding: s(14) }]}>
          <CheckCircleIcon size={s(70)} color={GREEN} />
          <View style={[styles.flex, { marginLeft: s(14) }]}>
            <Text allowFontScaling={false} style={[styles.bannerTitle, { fontSize: fs(30) }]}>
              {t('Live Stream Completed')}
            </Text>
            <Text allowFontScaling={false} style={[styles.small, { fontSize: fs(20), marginTop: s(2) }]}>
              {t('Your live event has been successfully ended and saved.')}
            </Text>
          </View>
        </View>

        {/* Event information */}
        {card(
          <>
            {heading(<CalendarIcon size={s(36)} color={NAVY} />, t('Event Information'))}
            <View style={stacked ? undefined : styles.infoRow}>
              <TouchableOpacity
                activeOpacity={0.9}
                onPress={watch}
                accessibilityRole="button"
                accessibilityLabel={t('Play')}
                style={[styles.thumb, { width: stacked ? '100%' : '42%', height: stacked ? s(300) : s(250), borderRadius: s(14) }]}
              >
                <Image source={images.homeScene} style={StyleSheet.absoluteFill} resizeMode="cover" />
                <View style={styles.playWrap}>
                  <View style={[styles.playCircle, { width: s(76), height: s(76), borderRadius: s(38) }]}>
                    <PlayCircleIcon size={s(58)} color="#FFFFFF" />
                  </View>
                </View>
                <View style={[styles.duration, { right: s(8), bottom: s(8), borderRadius: s(8), paddingHorizontal: s(8), paddingVertical: s(3) }]}>
                  <Text allowFontScaling={false} style={[styles.durationText, { fontSize: fs(20) }]}>
                    {shortClock(event.durationSec)}
                  </Text>
                </View>
              </TouchableOpacity>
              <View style={[styles.flex, !stacked && { marginLeft: s(14) }, stacked && { marginTop: s(10) }]}>
                <Text allowFontScaling={false} style={[styles.eventTitle, { fontSize: fs(28) }]}>
                  {event.title}
                </Text>
                {info.map((row, index) => (
                  <View key={row.key} style={[styles.detailRow, index > 0 && styles.divider, { paddingVertical: s(8) }]}>
                    {row.icon}
                    <Text allowFontScaling={false} style={[styles.small, { fontSize: fs(19), marginLeft: s(8), width: '34%' }]}>
                      {t(row.label)}
                    </Text>
                    <Text allowFontScaling={false} style={[styles.detailValue, { fontSize: fs(19), flex: 1 }]}>
                      {row.value}
                    </Text>
                  </View>
                ))}
              </View>
            </View>
          </>,
        )}

        {/* Stream summary */}
        {card(
          <>
            {heading(<BarsIcon size={s(36)} color={NAVY} />, t('Stream Summary'))}
            <View style={[styles.tiles, { columnGap: s(8), rowGap: s(8) }]}>
              {tiles.map(item => (
                <View key={item.key} style={[styles.tile, { width: compact || stacked ? '48.5%' : '24%', backgroundColor: item.bg, borderRadius: s(14), paddingVertical: s(12) }]}>
                  {item.icon}
                  <Text allowFontScaling={false} style={[styles.tileValue, { fontSize: fs(32) }]}>
                    {item.value}
                  </Text>
                  <Text allowFontScaling={false} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.7} style={[styles.small, { fontSize: fs(18) }]}>
                    {t(item.label)}
                  </Text>
                </View>
              ))}
            </View>
          </>,
        )}

        {/* Comments */}
        {card(
          <>
            {heading(
              <MessageIcon size={s(36)} color={NAVY} />,
              `${t('Live Comments')} (${event.comments.length})`,
              event.comments.length > 3 ? (
                <TouchableOpacity onPress={() => setAllComments(value => !value)} activeOpacity={0.8} style={styles.headingLeft} accessibilityRole="button">
                  <Text allowFontScaling={false} style={[styles.viewAll, { fontSize: fs(21) }]}>
                    {allComments ? t('Show Less') : t('View All')}
                  </Text>
                  <ChevronRightIcon size={s(24)} color={BLUE} />
                </TouchableOpacity>
              ) : null,
            )}
            {lastComments.length === 0 ? (
              <Text allowFontScaling={false} style={[styles.small, { fontSize: fs(20), paddingVertical: s(10), textAlign: 'center' }]}>
                {t('No comments were posted during this stream.')}
              </Text>
            ) : (
              lastComments.map((comment, index) => {
                const color = AVATAR_COLORS[comment.name.length % AVATAR_COLORS.length];
                return (
                  <View key={comment.id} style={[styles.commentRow, index > 0 && styles.divider, { paddingVertical: s(8) }]}>
                    <View style={[styles.avatar, { width: s(62), height: s(62), borderRadius: s(31), backgroundColor: color.bg }]}>
                      <Text allowFontScaling={false} style={[styles.initials, { fontSize: fs(22), color: color.fg }]}>
                        {initialsOf(comment.name)}
                      </Text>
                    </View>
                    <View style={[styles.flex, { marginLeft: s(10) }]}>
                      <View style={styles.headingLeft}>
                        <Text allowFontScaling={false} numberOfLines={1} style={[styles.commentName, { fontSize: fs(20), flexShrink: 1 }]}>
                          {comment.name}
                          {comment.role ? ` (${t(comment.role)})` : ''}
                        </Text>
                        <Text allowFontScaling={false} style={[styles.small, { fontSize: fs(17), marginLeft: s(8) }]}>
                          {timeOf(comment.at)}
                        </Text>
                      </View>
                      <Text allowFontScaling={false} style={[styles.small, { fontSize: fs(19), marginTop: s(2) }]}>
                        {comment.text}
                      </Text>
                    </View>
                  </View>
                );
              })
            )}
          </>,
        )}

        {/* Next steps */}
        {card(
          <>
            {heading(<LayersIcon size={s(36)} color={NAVY} />, t('Next Steps'))}
            <View style={[styles.tiles, { columnGap: s(8), rowGap: s(8) }]}>
              {nextSteps.map(item => (
                <TouchableOpacity
                  key={item.key}
                  activeOpacity={0.85}
                  onPress={item.onPress}
                  accessibilityRole="button"
                  style={[styles.step, { width: '48.5%', borderRadius: s(14), minHeight: s(120), padding: s(6) }]}
                >
                  {item.icon}
                  <Text allowFontScaling={false} numberOfLines={3} style={[styles.stepText, { fontSize: fs(19), marginTop: s(6) }]}>
                    {item.label}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>
          </>,
        )}

        {/* Buttons */}
        <View style={[styles.buttons, compact && styles.buttonsStack, { marginTop: s(16), columnGap: s(10), rowGap: s(10) }]}>
          <TouchableOpacity
            activeOpacity={0.85}
            onPress={() => navigation.navigate('Home')}
            accessibilityRole="button"
            style={[styles.outlineButton, { height: s(72), borderRadius: s(16) }]}
          >
            <ChevronLeftIcon size={s(30)} />
            <Text allowFontScaling={false} numberOfLines={1} style={[styles.outlineText, { fontSize: fs(23), marginLeft: s(8) }]}>
              {t('Back to Home')}
            </Text>
          </TouchableOpacity>
          <TouchableOpacity
            activeOpacity={0.85}
            onPress={shareWithFamily}
            accessibilityRole="button"
            style={[styles.solidButton, { height: s(72), borderRadius: s(16) }]}
          >
            <ArrowShareIcon size={s(30)} color="#FFFFFF" />
            <Text allowFontScaling={false} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.7} style={[styles.solidText, { fontSize: fs(23), marginLeft: s(8) }]}>
              {t('Share with Family')}
            </Text>
            <ChevronRightIcon size={s(26)} color="#FFFFFF" />
          </TouchableOpacity>
        </View>
      </View>

      {/* Recording player */}
      <Modal visible={playing} transparent animationType="fade" onRequestClose={() => setPlaying(false)}>
        <View style={styles.viewer}>
          {event.recordedUri ? <Video source={{ uri: event.recordedUri }} style={styles.viewerMedia} resizeMode="contain" controls /> : null}
          <TouchableOpacity
            style={[styles.viewerClose, { top: insets.top + 12 }]}
            onPress={() => setPlaying(false)}
            hitSlop={12}
            accessibilityRole="button"
            accessibilityLabel={t('Close')}
          >
            <Text style={styles.viewerCloseText}>×</Text>
          </TouchableOpacity>
        </View>
      </Modal>
    </MainScreenFrame>
  );
};

const styles = StyleSheet.create({
  flex: { flex: 1 },
  content: { width: '100%', maxWidth: MAX_CONTENT_WIDTH, alignSelf: 'center' },
  empty: { fontFamily: typography.fonts.medium, color: BODY, textAlign: 'center' },
  newButton: { flexDirection: 'row', alignItems: 'center', backgroundColor: NAVY },
  newText: { fontFamily: typography.fonts.semibold, color: '#FFFFFF' },
  banner: { flexDirection: 'row', alignItems: 'center', backgroundColor: '#E6F5EA', borderWidth: 1, borderColor: '#CFE8D7' },
  bannerTitle: { fontFamily: typography.fonts.bold, color: NAVY },
  small: { fontFamily: typography.fonts.regular, color: BODY },
  card: {
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#E1E8F4',
    shadowColor: '#0B2A5B',
    shadowOpacity: 0.06,
    shadowRadius: 6,
    shadowOffset: { width: 0, height: 2 },
    elevation: 2,
  },
  headingRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  headingLeft: { flexDirection: 'row', alignItems: 'center' },
  heading: { fontFamily: typography.fonts.bold, color: NAVY },
  infoRow: { flexDirection: 'row', alignItems: 'center' },
  thumb: { overflow: 'hidden', backgroundColor: '#E1EAFA' },
  playWrap: { ...StyleSheet.absoluteFill, alignItems: 'center', justifyContent: 'center' },
  playCircle: { alignItems: 'center', justifyContent: 'center', backgroundColor: 'rgba(0,0,0,0.5)' },
  duration: { position: 'absolute', backgroundColor: 'rgba(0,0,0,0.6)' },
  durationText: { fontFamily: typography.fonts.semibold, color: '#FFFFFF' },
  eventTitle: { fontFamily: typography.fonts.bold, color: NAVY, marginBottom: 4 },
  detailRow: { flexDirection: 'row', alignItems: 'center' },
  detailValue: { fontFamily: typography.fonts.semibold, color: NAVY },
  divider: { borderTopWidth: 1, borderTopColor: '#EDF1F8' },
  tiles: { flexDirection: 'row', flexWrap: 'wrap' },
  tile: { alignItems: 'center', justifyContent: 'center' },
  tileValue: { fontFamily: typography.fonts.bold, color: NAVY },
  commentRow: { flexDirection: 'row', alignItems: 'center' },
  avatar: { alignItems: 'center', justifyContent: 'center' },
  initials: { fontFamily: typography.fonts.bold },
  commentName: { fontFamily: typography.fonts.bold, color: NAVY },
  viewAll: { fontFamily: typography.fonts.semibold, color: BLUE },
  step: { alignItems: 'center', justifyContent: 'center', backgroundColor: '#F7F9FE', borderWidth: 1, borderColor: '#D6E1F5' },
  stepText: { fontFamily: typography.fonts.medium, color: NAVY, textAlign: 'center' },
  buttons: { flexDirection: 'row' },
  buttonsStack: { flexDirection: 'column' },
  outlineButton: { flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', borderWidth: 1.5, borderColor: NAVY, backgroundColor: '#FFFFFF' },
  outlineText: { fontFamily: typography.fonts.bold, color: NAVY },
  solidButton: { flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', backgroundColor: NAVY },
  solidText: { fontFamily: typography.fonts.bold, color: '#FFFFFF', flexShrink: 1 },
  viewer: { flex: 1, backgroundColor: '#000', alignItems: 'center', justifyContent: 'center' },
  viewerMedia: { width: '100%', height: '100%' },
  viewerClose: { position: 'absolute', right: 16, width: 40, height: 40, borderRadius: 20, backgroundColor: 'rgba(255,255,255,0.9)', alignItems: 'center', justifyContent: 'center' },
  viewerCloseText: { fontSize: 26, lineHeight: 30, color: '#000', fontWeight: '700' },
});
