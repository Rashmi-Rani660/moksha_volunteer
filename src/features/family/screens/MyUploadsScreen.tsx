import React, { useMemo, useState } from 'react';
import {
  Alert,
  Image,
  Linking,
  Modal,
  ScrollView,
  Share,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { useNavigation, useRoute } from '@react-navigation/native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Video from 'react-native-video';
import { MainScreenFrame } from '../../../components/layout/MainScreenFrame';
import { NavigationProp, ScreenRouteProp } from '../../../navigation/types';
import { useDesignScale } from '../../../theme/responsive';
import { useT } from '../../../i18n';
import { typography } from '../../../theme/typography';
import { images } from '../../../assets';
import {
  ChevronRightIcon,
  FileTextIcon,
  ImageIcon,
  RefreshIcon,
} from '../../tasks/components/TaskIcons';
import { InfoIcon } from '../../profile/ProfileIcons';
import { DownloadIcon, GridIcon } from '../../profile/SettingsIcons';
import { DocumentsSwitch } from '../components/DocumentsSwitch';
import { CaseSelector } from '../components/CaseSelector';
import { DocumentSearchBox } from '../components/DocumentSearchBox';
import { matchesFileSearch } from '../documentSearch';
import { useFamilyCases } from '../store';
import { UploadItem, UploadKind, UploadStatus, useUploads } from '../uploads';
import { useRefreshCaseFilesOnFocus } from '../caseFiles';
import { clockLabel, sizeLabel } from '../documents';
import { getMyUserId } from '../../profile/staff';
import { TeamPerson, shareFiles } from '../../messages/teamChat';
import { ContactPicker } from '../../messages/components/ContactPicker';
import { CheckIcon, DotsIcon, EyeIcon, PlayCircleIcon, ShareIcon } from '../FamilyIcons';

const NAVY = '#082855';
const BODY = '#3C4F6B';
const BLUE = '#1E56A0';
const GREEN = '#1B7F3B';
const ORANGE = '#E8801C';
const MAX_CONTENT_WIDTH = 760;

type TabKey = 'all' | UploadKind;

const TABS: Array<{ key: TabKey; label: string }> = [
  { key: 'all', label: 'All Files' },
  { key: 'photo', label: 'Photos' },
  { key: 'video', label: 'Videos' },
  { key: 'document', label: 'Documents' },
];

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

const dateTimeOf = (at: number) => {
  const date = new Date(at);
  const hours = date.getHours();
  const minutes = date.getMinutes();
  const hour12 = hours % 12 === 0 ? 12 : hours % 12;
  return `${date.getDate()} ${MONTHS[date.getMonth()]}, ${hour12 < 10 ? '0' : ''}${hour12}:${minutes < 10 ? '0' : ''}${minutes} ${hours >= 12 ? 'PM' : 'AM'}`;
};

const thumbSource = (item: UploadItem) => {
  if (item.uri && item.kind !== 'document') {
    return { uri: item.uri };
  }
  switch (item.thumb) {
    case 'ambulance':
      return images.ambulance;
    case 'ghat':
      return images.homeScene;
    case 'poster':
      return images.videoPoster;
    default:
      return images.loginScene;
  }
};

interface SheetOption {
  key: string;
  label: string;
  icon?: React.ReactNode;
}

export const MyUploadsScreen: React.FC = () => {
  const navigation = useNavigation<NavigationProp<'MyUploads'>>();
  const { params } = useRoute<ScreenRouteProp<'MyUploads'>>();
  const { s, fst: fs, fsd: fc, width: screenWidth } = useDesignScale();
  const { t } = useT();
  const insets = useSafeAreaInsets();
  const cases = useFamilyCases();
  const allItems = useUploads();
  useRefreshCaseFilesOnFocus();

  const [caseIndex, setCaseIndex] = useState(Math.max(cases.findIndex(item => item.id === params?.caseId), 0));
  const [tab, setTab] = useState<TabKey>('all');
  const [query, setQuery] = useState('');
  const [expanded, setExpanded] = useState<Record<UploadKind, boolean>>({ photo: false, video: false, document: false });
  const [menuItem, setMenuItem] = useState<UploadItem | null>(null);
  const [viewing, setViewing] = useState<UploadItem | null>(null);
  const [boxWidth, setBoxWidth] = useState(Math.min(screenWidth, MAX_CONTENT_WIDTH));

  const current = cases[caseIndex];
  const compact = boxWidth < 330;
  const mediaCols = boxWidth >= 600 ? 4 : boxWidth >= 340 ? 3 : 2;
  const docCols = boxWidth >= 600 ? 2 : 1;
  const gap = s(10);

  // Only the files I uploaded (my task uploads and my own files) on this case.
  const me = getMyUserId();
  const caseItems = useMemo(
    () => allItems.filter(item => (item.caseId === current.id || item.caseId === current.caseNo) && item.uploadedBy === me),
    [allItems, current.id, current.caseNo, me],
  );
  /** The file the person is choosing contacts for. */
  const [sharing, setSharing] = useState<UploadItem | null>(null);

  // What the search box leaves of this case's files; the tab counts and the lists all follow it.
  const matching = useMemo(() => caseItems.filter(item => matchesFileSearch(item, query)), [caseItems, query]);

  const counts: Record<TabKey, number> = {
    all: matching.length,
    photo: matching.filter(i => i.kind === 'photo').length,
    video: matching.filter(i => i.kind === 'video').length,
    document: matching.filter(i => i.kind === 'document').length,
  };

  const shown = useMemo(() => [...matching].sort((a, b) => b.at - a.at), [matching]);

  const failed = (error: unknown) =>
    Alert.alert(t('Upload failed'), error instanceof Error ? error.message : t('Please try again.'));

  const openExternally = (item: UploadItem) => {
    if (!item.uri) {
      Alert.alert(item.name, t('This file is not available offline.'));
      return;
    }
    Linking.openURL(item.uri).catch(() => Alert.alert(t('Unable to open this file.')));
  };

  const viewItem = (item: UploadItem) => {
    if (item.kind === 'document') {
      openExternally(item);
    } else {
      setViewing(item);
    }
  };

  const shareItem = (item: UploadItem) => {
    Share.share({ message: item.uri ? `${item.name}\n${item.uri}` : `${item.name} (${current.caseNo})` }).catch(failed);
  };

  /** Shares the chosen file with the picked staff / volunteers (it shows in their Shared Documents). */
  const shareWith = (people: TeamPerson[]) => {
    const item = sharing;
    setSharing(null);
    if (!item?.uri) {
      return;
    }
    shareFiles(
      [
        {
          documentId: item.id,
          url: item.uri,
          name: item.name,
          kind: item.kind,
          size: item.size,
          durationSec: item.durationSec,
          docNo: item.docNo,
          docKind: item.docKind,
          docLabel: item.docLabel,
          caseId: current.id,
          caseNo: current.caseNo,
        },
      ],
      people.map(person => person.id),
    )
      .then(() => Alert.alert(t('Shared'), t('Shared with {count} people.', { count: String(people.length) })))
      .catch(error => Alert.alert(t('Could not share'), error?.message ?? t('Please try again.')));
  };

  const details = (item: UploadItem) =>
    Alert.alert(
      item.name,
      [
        item.docNo ? `${t('Document ID')}: ${item.docNo}` : '',
        `${t('Type')}: ${t(item.kind === 'photo' ? 'Photo' : item.kind === 'video' ? 'Video' : 'Document')}`,
        item.docLabel && item.kind === 'document' ? `${t('Document Type')}: ${item.docLabel}` : '',
        `${t('Size')}: ${sizeLabel(item.size) || '—'}`,
        `${t('Case ID / Body No.')}: ${current.caseNo}`,
        item.taskId ? `${t('Task ID')}: ${item.taskId}` : '',
        item.taskTitle ? `${t('Task')}: ${item.taskTitle}` : '',
        `${t('Uploaded')}: ${dateTimeOf(item.at)}`,
        `${t('Status')}: ${t(item.status === 'verified' ? 'Verified' : 'Processing')}`,
      ]
        .filter(Boolean)
        .join('\n'),
    );

  const itemActions: SheetOption[] = [
    { key: 'view', label: t('View'), icon: <EyeIcon size={s(34)} color={NAVY} /> },
    { key: 'share_team', label: t('Share with staff / volunteers'), icon: <ShareIcon size={s(34)} color={GREEN} /> },
    { key: 'share', label: t('Share File'), icon: <ShareIcon size={s(34)} color={NAVY} /> },
    { key: 'download', label: t('Download'), icon: <DownloadIcon size={s(34)} color={NAVY} /> },
    { key: 'details', label: t('File Details'), icon: <InfoIcon size={s(34)} color={NAVY} /> },
  ];

  const onItemAction = (key: string) => {
    const item = menuItem;
    setMenuItem(null);
    if (!item) {
      return;
    }
    setTimeout(() => {
      if (key === 'view') {
        viewItem(item);
      } else if (key === 'share_team') {
        setSharing(item);
      } else if (key === 'share') {
        shareItem(item);
      } else if (key === 'download') {
        openExternally(item);
      } else {
        details(item);
      }
    }, 250);
  };

  /* ---------- small pieces ---------- */

  const StatusChip: React.FC<{ value: UploadStatus }> = ({ value }) =>
    value === 'verified' ? (
      <View style={[styles.chip, styles.chipVerified, { borderRadius: s(10), paddingHorizontal: s(8), paddingVertical: s(3) }]}>
        <CheckIcon size={s(20)} color={GREEN} />
        <Text allowFontScaling={false} numberOfLines={1} style={[styles.chipText, { fontSize: fc(17), color: GREEN, marginLeft: s(4) }]}>
          {t('Verified')}
        </Text>
      </View>
    ) : (
      <View style={[styles.chip, styles.chipProcessing, { borderRadius: s(10), paddingHorizontal: s(8), paddingVertical: s(3) }]}>
        <RefreshIcon size={s(20)} color={BLUE} />
        <Text allowFontScaling={false} numberOfLines={1} style={[styles.chipText, { fontSize: fc(17), color: BLUE, marginLeft: s(4) }]}>
          {t('Processing')}
        </Text>
      </View>
    );

  const dots = (item: UploadItem) => (
    <TouchableOpacity
      hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
      onPress={() => setMenuItem(item)}
      accessibilityRole="button"
      accessibilityLabel={t('More options')}
    >
      <DotsIcon size={s(30)} color={BODY} />
    </TouchableOpacity>
  );

  const renderMedia = (item: UploadItem, width: number) => (
    <View key={item.id} style={[styles.mediaCard, { width, borderRadius: s(14), padding: s(6) }]}>
      <TouchableOpacity activeOpacity={0.9} onPress={() => viewItem(item)} accessibilityRole="button" accessibilityLabel={item.name}>
        <View style={[styles.thumb, { width: '100%', height: width * 0.78, borderRadius: s(10) }]}>
          <Image source={thumbSource(item)} style={StyleSheet.absoluteFill} resizeMode="cover" />
          <View style={[styles.typeBadge, { top: s(6), left: s(6), width: s(34), height: s(34), borderRadius: s(8) }]}>
            <ImageIcon size={s(22)} color="#FFFFFF" />
          </View>
          {item.kind === 'video' ? (
            <View style={styles.playWrap}>
              <View style={[styles.playCircle, { width: s(56), height: s(56), borderRadius: s(28) }]}>
                <PlayCircleIcon size={s(40)} color="#FFFFFF" />
              </View>
            </View>
          ) : null}
          <View style={[styles.thumbTag, { right: s(6), bottom: s(5), borderRadius: s(8), paddingHorizontal: s(6), paddingVertical: s(2) }]}>
            <Text allowFontScaling={false} style={[styles.thumbTagText, { fontSize: fc(16) }]}>
              {item.kind === 'video' ? clockLabel(item.durationSec) : sizeLabel(item.size)}
            </Text>
          </View>
        </View>
      </TouchableOpacity>
      <Text allowFontScaling={false} numberOfLines={1} style={[styles.itemName, { fontSize: fc(19), marginTop: s(6) }]}>
        {item.name}
      </Text>
      <Text allowFontScaling={false} numberOfLines={1} style={[styles.meta, { fontSize: fc(16), marginTop: s(1) }]}>
        {item.taskId ? `${item.taskId} • ${current.caseNo}` : current.caseNo}
      </Text>
      {item.docNo ? (
        <Text allowFontScaling={false} numberOfLines={1} style={[styles.docId, { fontSize: fc(16), marginTop: s(1) }]}>
          {item.docNo}
        </Text>
      ) : null}
      <View style={[styles.mediaFoot, { marginTop: s(6) }]}>
        <View style={styles.flex}>
          <View style={styles.chipRow}>
            <StatusChip value={item.status} />
          </View>
        </View>
        {dots(item)}
      </View>
    </View>
  );

  const renderDoc = (item: UploadItem, width: number | string) => (
    <TouchableOpacity
      key={item.id}
      activeOpacity={0.85}
      onPress={() => viewItem(item)}
      accessibilityRole="button"
      accessibilityLabel={item.name}
      style={[styles.docCard, { width: width as number, borderRadius: s(14), padding: s(10) }]}>
      <View style={[styles.pdf, { width: s(56), height: s(66), borderRadius: s(8) }]}>
        <Text allowFontScaling={false} style={[styles.pdfText, { fontSize: fc(17) }]}>
          {(item.name.split('.').pop() ?? 'FILE').slice(0, 4).toUpperCase()}
        </Text>
      </View>
      <View style={[styles.flex, { marginLeft: s(12) }]}>
        <Text allowFontScaling={false} numberOfLines={1} style={[styles.itemName, { fontSize: fc(21) }]}>
          {item.name}
        </Text>
        <Text allowFontScaling={false} numberOfLines={1} style={[styles.meta, { fontSize: fc(17), marginTop: s(1) }]}>
          {item.taskId ? `${item.taskId} • ${current.caseNo}` : current.caseNo}
        </Text>
        {item.docNo ? (
          <Text allowFontScaling={false} numberOfLines={1} style={[styles.docId, { fontSize: fc(17), marginTop: s(1) }]}>
            {item.docLabel ? `${item.docLabel} • ${item.docNo}` : item.docNo}
          </Text>
        ) : null}
        <Text allowFontScaling={false} numberOfLines={1} style={[styles.meta, { fontSize: fc(17), marginTop: s(1) }]}>
          {sizeLabel(item.size) || '—'}  |  {dateTimeOf(item.at)}
        </Text>
        <View style={[styles.chipRow, { marginTop: s(6) }]}>
          <StatusChip value={item.status} />
        </View>
      </View>
      <View style={{ alignSelf: 'flex-end' }}>{dots(item)}</View>
    </TouchableOpacity>
  );

  const renderSection = (kind: UploadKind) => {
    const list = shown.filter(item => item.kind === kind);
    if (list.length === 0) {
      return null;
    }
    const total = matching.filter(item => item.kind === kind).length;
    const isMedia = kind !== 'document';
    const open = tab !== 'all' || expanded[kind];
    const collapsedCount = isMedia ? mediaCols : 3;
    const visible = open ? list : list.slice(0, collapsedCount);
    const title = kind === 'photo' ? 'Photos' : kind === 'video' ? 'Videos' : 'Documents';
    const accent = kind === 'photo' ? ORANGE : kind === 'video' ? ORANGE : BLUE;
    const mediaWidth = (boxWidth - gap * (mediaCols - 1)) / mediaCols;
    const docWidth = docCols === 1 ? '100%' : (boxWidth - gap) / 2;

    return (
      <View key={kind} style={{ marginTop: s(16) }}>
        <View style={[styles.sectionHeader, { borderRadius: s(14), paddingHorizontal: s(12), paddingVertical: s(9) }]}>
          <View style={styles.sectionLeft}>
            {kind === 'photo' ? (
              <ImageIcon size={s(34)} color={accent} />
            ) : kind === 'video' ? (
              <PlayCircleIcon size={s(34)} color={accent} />
            ) : (
              <FileTextIcon size={s(34)} color={accent} />
            )}
            <Text allowFontScaling={false} numberOfLines={1} style={[styles.sectionTitle, { fontSize: fs(26), marginLeft: s(10) }]}>
              {t(title)} ({total})
            </Text>
          </View>
          {tab === 'all' && list.length > collapsedCount ? (
            <TouchableOpacity
              onPress={() => setExpanded(value => ({ ...value, [kind]: !value[kind] }))}
              activeOpacity={0.8}
              style={styles.viewAll}
              accessibilityRole="button"
            >
              <Text allowFontScaling={false} style={[styles.viewAllText, { fontSize: fs(21) }]}>
                {expanded[kind] ? t('Show Less') : t('View All')}
              </Text>
              <ChevronRightIcon size={s(24)} color={BLUE} />
            </TouchableOpacity>
          ) : null}
        </View>
        <View style={[styles.grid, { marginTop: s(8), columnGap: gap, rowGap: gap }]}>
          {visible.map(item => (isMedia ? renderMedia(item, mediaWidth) : renderDoc(item, docWidth)))}
        </View>
      </View>
    );
  };

  const closeSheet = () => setMenuItem(null);

  return (
    <MainScreenFrame
      hideGreeting
      onBack={() => navigation.goBack()}
      title={t('Documents')}
      subtitle={t('Manage, upload and track case-related files, photos and videos.')}
      active="home"
    >
      <View style={styles.content} onLayout={event => setBoxWidth(event.nativeEvent.layout.width)}>
        <DocumentsSwitch active="mine" caseId={current.id} />
        <CaseSelector initiallyPicked={Boolean(params?.caseId)}
          cases={cases}
          selectedIndex={caseIndex}
          onSelect={index => {
            setCaseIndex(index);
            setTab('all');
          }}
          compact={compact}
          showDetail
        />

        <DocumentSearchBox value={query} onChange={setQuery} />

        {/* Tabs */}
        <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginTop: s(12) }} contentContainerStyle={{ columnGap: s(8) }}>
          {TABS.map(item => {
            const selected = tab === item.key;
            const color = selected ? '#FFFFFF' : NAVY;
            return (
              <TouchableOpacity
                key={item.key}
                activeOpacity={0.85}
                onPress={() => setTab(item.key)}
                accessibilityRole="button"
                accessibilityState={{ selected }}
                style={[
                  styles.tab,
                  {
                    height: s(62),
                    borderRadius: s(16),
                    paddingHorizontal: s(16),
                    backgroundColor: selected ? NAVY : '#F1F5FD',
                    borderColor: selected ? NAVY : '#D6E1F5',
                  },
                ]}
              >
                {item.key === 'all' ? (
                  <GridIcon size={s(28)} color={color} />
                ) : item.key === 'photo' ? (
                  <ImageIcon size={s(28)} color={color} />
                ) : item.key === 'video' ? (
                  <PlayCircleIcon size={s(30)} color={color} />
                ) : (
                  <FileTextIcon size={s(28)} color={color} />
                )}
                <Text allowFontScaling={false} numberOfLines={1} style={[styles.tabText, { fontSize: fs(21), color, marginLeft: s(8) }]}>
                  {t(item.label)} ({counts[item.key]})
                </Text>
              </TouchableOpacity>
            );
          })}
        </ScrollView>

        {/* Sections */}
        {shown.length === 0 ? (
          <Text allowFontScaling={false} style={[styles.empty, { fontSize: fs(23), marginTop: s(30) }]}>
            {t('No files found.')}
          </Text>
        ) : (
          (['photo', 'video', 'document'] as UploadKind[])
            .filter(kind => tab === 'all' || tab === kind)
            .map(renderSection)
        )}

        {/* Note */}
        <View style={[styles.note, { marginTop: s(18), borderRadius: s(14), padding: s(12) }]}>
          <InfoIcon size={s(34)} color={NAVY} />
          <Text allowFontScaling={false} style={[styles.noteText, { fontSize: fs(19), marginLeft: s(10) }]}>
            <Text style={styles.noteBold}>{t('Note')}: </Text>
            {t('Please upload clear and relevant photos, videos and documents as per the task guidelines.')}
          </Text>
        </View>
      </View>

      {/* File actions */}
      <Modal visible={menuItem !== null} transparent animationType="slide" onRequestClose={closeSheet}>
        <View style={styles.modalRoot}>
          <TouchableOpacity style={styles.backdrop} activeOpacity={1} onPress={closeSheet} />
          <View style={[styles.sheet, { borderTopLeftRadius: s(24), borderTopRightRadius: s(24) }]}>
            <View style={[styles.grabber, { marginTop: s(10) }]} />
            <ScrollView
              showsVerticalScrollIndicator={false}
              contentContainerStyle={{ padding: s(18), paddingBottom: Math.max(insets.bottom, s(18)) }}
            >
              <Text allowFontScaling={false} numberOfLines={1} style={[styles.sheetTitle, { fontSize: fs(27) }]}>
                {menuItem?.name}
              </Text>
              {itemActions.map((option, index) => (
                <TouchableOpacity
                  key={option.key}
                  activeOpacity={0.85}
                  onPress={() => onItemAction(option.key)}
                  accessibilityRole="button"
                  style={[styles.option, index > 0 && styles.optionDivider, { paddingVertical: s(15) }]}
                >
                  {option.icon ? <View style={{ marginRight: s(14) }}>{option.icon}</View> : null}
                  <Text allowFontScaling={false} style={[styles.optionText, { fontSize: fs(23) }]}>
                    {option.label}
                  </Text>
                </TouchableOpacity>
              ))}
            </ScrollView>
          </View>
        </View>
      </Modal>

      {/* Photo / video viewer */}
      <Modal visible={viewing !== null} transparent animationType="fade" onRequestClose={() => setViewing(null)}>
        <View style={styles.viewer}>
          {viewing?.kind === 'video' && viewing.uri ? (
            <Video source={{ uri: viewing.uri }} style={styles.viewerMedia} resizeMode="contain" controls />
          ) : viewing ? (
            <Image source={thumbSource(viewing)} style={styles.viewerMedia} resizeMode="contain" />
          ) : null}
          {viewing && !viewing.uri ? (
            <Text allowFontScaling={false} style={[styles.viewerNote, { fontSize: fs(20), bottom: insets.bottom + s(30) }]}>
              {viewing.name}
            </Text>
          ) : null}
          <TouchableOpacity
            style={[styles.viewerClose, { top: insets.top + 12 }]}
            onPress={() => setViewing(null)}
            hitSlop={12}
            accessibilityRole="button"
            accessibilityLabel={t('Close')}
          >
            <Text style={styles.viewerCloseText}>×</Text>
          </TouchableOpacity>
        </View>
      </Modal>
      <ContactPicker
        visible={sharing !== null}
        title={t('Share with')}
        multiple
        confirmLabel={t('Share')}
        onClose={() => setSharing(null)}
        onDone={shareWith}
      />
    </MainScreenFrame>
  );
};

const styles = StyleSheet.create({
  flex: { flex: 1 },
  content: { width: '100%', maxWidth: MAX_CONTENT_WIDTH, alignSelf: 'center' },
  tab: { flexDirection: 'row', alignItems: 'center', borderWidth: 1 },
  tabText: { fontFamily: typography.fonts.semibold },
  empty: { fontFamily: typography.fonts.medium, color: BODY, textAlign: 'center' },
  sectionHeader: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', backgroundColor: '#EAF0FB' },
  sectionLeft: { flexDirection: 'row', alignItems: 'center', flex: 1 },
  sectionTitle: { fontFamily: typography.fonts.bold, color: NAVY, flexShrink: 1 },
  viewAll: { flexDirection: 'row', alignItems: 'center' },
  viewAllText: { fontFamily: typography.fonts.semibold, color: BLUE },
  grid: { flexDirection: 'row', flexWrap: 'wrap' },
  mediaCard: {
    borderWidth: 1,
    borderColor: '#E1E8F4',
    backgroundColor: '#FFFFFF',
    shadowColor: '#0B2A5B',
    shadowOpacity: 0.06,
    shadowRadius: 5,
    shadowOffset: { width: 0, height: 2 },
    elevation: 2,
  },
  thumb: { overflow: 'hidden', backgroundColor: '#E1EAFA' },
  typeBadge: { position: 'absolute', alignItems: 'center', justifyContent: 'center', backgroundColor: 'rgba(0,0,0,0.45)' },
  playWrap: { ...StyleSheet.absoluteFill, alignItems: 'center', justifyContent: 'center' },
  playCircle: { alignItems: 'center', justifyContent: 'center', backgroundColor: 'rgba(0,0,0,0.45)' },
  thumbTag: { position: 'absolute', backgroundColor: 'rgba(0,0,0,0.55)' },
  thumbTagText: { fontFamily: typography.fonts.semibold, color: '#FFFFFF' },
  itemName: { fontFamily: typography.fonts.bold, color: NAVY },
  meta: { fontFamily: typography.fonts.regular, color: BODY },
  docId: { fontFamily: typography.fonts.semibold, color: BLUE },
  mediaFoot: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  chipRow: { flexDirection: 'row' },
  chip: { flexDirection: 'row', alignItems: 'center', alignSelf: 'flex-start' },
  chipVerified: { backgroundColor: '#DFF3E6' },
  chipProcessing: { backgroundColor: '#EAF0FB', borderWidth: 1, borderColor: '#C5D9F3' },
  chipText: { fontFamily: typography.fonts.semibold },
  docCard: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#E1E8F4',
    backgroundColor: '#FFFFFF',
    shadowColor: '#0B2A5B',
    shadowOpacity: 0.06,
    shadowRadius: 5,
    shadowOffset: { width: 0, height: 2 },
    elevation: 2,
  },
  pdf: { alignItems: 'center', justifyContent: 'center', backgroundColor: '#E53935' },
  pdfText: { fontFamily: typography.fonts.bold, color: '#FFFFFF' },
  note: { flexDirection: 'row', alignItems: 'center', backgroundColor: '#F2F6FC', borderWidth: 1, borderColor: '#E1E8F4' },
  noteText: { flex: 1, fontFamily: typography.fonts.regular, color: BODY },
  noteBold: { fontFamily: typography.fonts.bold, color: NAVY },
  modalRoot: { flex: 1, justifyContent: 'flex-end' },
  backdrop: { ...StyleSheet.absoluteFill, backgroundColor: 'rgba(8,40,85,0.45)' },
  sheet: { width: '100%', maxWidth: 560, maxHeight: '80%', alignSelf: 'center', backgroundColor: '#FFFFFF' },
  grabber: { alignSelf: 'center', width: 44, height: 5, borderRadius: 3, backgroundColor: '#D6E1F5' },
  sheetTitle: { fontFamily: typography.fonts.bold, color: NAVY, marginBottom: 4 },
  option: { flexDirection: 'row', alignItems: 'center' },
  optionDivider: { borderTopWidth: 1, borderTopColor: '#E8EEF8' },
  optionText: { flex: 1, fontFamily: typography.fonts.medium, color: NAVY },
  viewer: { flex: 1, backgroundColor: '#000', alignItems: 'center', justifyContent: 'center' },
  viewerMedia: { width: '100%', height: '100%' },
  viewerNote: { position: 'absolute', color: '#FFFFFF', fontFamily: typography.fonts.medium, textAlign: 'center', paddingHorizontal: 20 },
  viewerClose: { position: 'absolute', right: 16, width: 40, height: 40, borderRadius: 20, backgroundColor: 'rgba(255,255,255,0.9)', alignItems: 'center', justifyContent: 'center' },
  viewerCloseText: { fontSize: 26, lineHeight: 30, color: '#000', fontWeight: '700' },
});
