import React, { useCallback, useMemo, useState } from 'react';
import { Alert, Image, Linking, Modal, ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { useFocusEffect, useNavigation, useRoute } from '@react-navigation/native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Video from 'react-native-video';
import { MainScreenFrame } from '../../../components/layout/MainScreenFrame';
import { NavigationProp, ScreenRouteProp } from '../../../navigation/types';
import { useDesignScale } from '../../../theme/responsive';
import { useT } from '../../../i18n';
import { typography } from '../../../theme/typography';
import { images } from '../../../assets';
import { FileTextIcon, ImageIcon, PlusIcon } from '../../tasks/components/TaskIcons';
import { InfoIcon } from '../../profile/ProfileIcons';
import { DownloadIcon } from '../../profile/SettingsIcons';
import { pickEvidence } from '../../tasks/uploads';
import { DocumentsSwitch } from '../components/DocumentsSwitch';
import { DocumentSearchBox } from '../components/DocumentSearchBox';
import { matchesFileSearch } from '../documentSearch';
import { useFamilyCases } from '../store';
import { DocKind, clockLabel, sizeLabel } from '../documents';
import { ArrowInIcon, ArrowOutIcon, EyeIcon, FamilyIcon, FolderIcon, PlayCircleIcon } from '../FamilyIcons';
import { SharedItem, TeamPerson, refreshShares, shareFiles, unshareItems, uploadForShare, useShares } from '../../messages/teamChat';
import { ContactPicker } from '../../messages/components/ContactPicker';

const NAVY = '#082855';
const BODY = '#3C4F6B';
const MAX_CONTENT_WIDTH = 720;
const COMPACT_WIDTH = 330;

type FilterKey = 'all' | DocKind;
type DirKey = 'all' | 'sent' | 'received';

const GREEN = '#1B7F3B';
const BLUE = '#1E56A0';

const DIRS: Array<{ key: DirKey; label: string }> = [
  { key: 'all', label: 'All' },
  { key: 'sent', label: 'Sent' },
  { key: 'received', label: 'Received' },
];

/** One file on the screen: received from one person, or sent (to one or more people at once). */
interface SharedDoc {
  id: string;
  dir: 'sent' | 'received';
  source: 'share' | 'chat';
  kind: DocKind;
  name: string;
  size?: number;
  uri?: string;
  durationSec?: number;
  docNo?: string;
  docKind?: string;
  docLabel?: string;
  caseNo?: string;
  at: number;
  /** Who sent it (received) or who it went to (sent). */
  people: TeamPerson[];
  /** The share rows behind it (one per person), for Unshare. */
  shares: SharedItem[];
  demoThumb?: 'ghat' | 'ritual';
}

const toDoc = (dir: 'sent' | 'received', items: SharedItem[]): SharedDoc => {
  const first = items[0];
  return {
    id: `${dir}-${first.id}`,
    dir,
    source: first.source,
    kind: first.file.kind,
    name: first.file.name,
    size: first.file.size,
    uri: first.file.url,
    durationSec: first.file.durationSec,
    docNo: first.file.docNo,
    docKind: first.file.docKind,
    docLabel: first.file.docLabel,
    caseNo: first.caseNo,
    at: first.at,
    people: items.map(item => (dir === 'sent' ? item.sharedWith : item.sharedBy)).filter((p): p is TeamPerson => Boolean(p)),
    shares: items,
  };
};

const dirOf = (doc: SharedDoc): 'sent' | 'received' => doc.dir;

const FILTERS: Array<{ key: FilterKey; label: string }> = [
  { key: 'all', label: 'All' },
  { key: 'document', label: 'Documents' },
  { key: 'photo', label: 'Photos' },
  { key: 'video', label: 'Videos' },
];

const KIND_LABEL: Record<DocKind, string> = { document: 'Document', photo: 'Photo', video: 'Video' };

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

const dateOf = (at: number) => {
  const date = new Date(at);
  return `${date.getDate()} ${MONTHS[date.getMonth()]} ${date.getFullYear()}`;
};

const timeOf = (at: number) => {
  const date = new Date(at);
  const hours = date.getHours();
  const minutes = date.getMinutes();
  const hour12 = hours % 12 === 0 ? 12 : hours % 12;
  return `${hour12 < 10 ? '0' : ''}${hour12}:${minutes < 10 ? '0' : ''}${minutes} ${hours >= 12 ? 'PM' : 'AM'}`;
};

/** File-type colour for the square label on documents (PDF red, Word blue, Excel green). */
const extStyle = (name: string): { label: string; bg: string } => {
  const ext = (name.split('.').pop() ?? 'FILE').toUpperCase();
  if (ext === 'PDF') {
    return { label: 'PDF', bg: '#E53935' };
  }
  if (ext === 'DOC' || ext === 'DOCX') {
    return { label: 'DOC', bg: '#2F6BFF' };
  }
  if (ext === 'XLS' || ext === 'XLSX') {
    return { label: 'XLS', bg: '#1B7F3B' };
  }
  return { label: ext.slice(0, 4), bg: '#5B6B86' };
};

export const SharedDocumentsScreen: React.FC = () => {
  const navigation = useNavigation<NavigationProp<'SharedDocuments'>>();
  const { params } = useRoute<ScreenRouteProp<'SharedDocuments'>>();
  const { s, fst: fs, width: screenWidth } = useDesignScale();
  const { t } = useT();
  const insets = useSafeAreaInsets();
  const cases = useFamilyCases();
  const { received, sent } = useShares();
  useFocusEffect(
    useCallback(() => {
      refreshShares().catch(() => {});
    }, []),
  );

  // Received: one row per share. Sent: the same file sent to several people at once is one row.
  const allDocs = useMemo(() => {
    const groups = new Map<string, SharedItem[]>();
    sent.forEach(item => {
      const key = `${item.file.url}|${item.source}|${Math.floor(item.at / 60000)}`;
      groups.set(key, [...(groups.get(key) ?? []), item]);
    });
    return [...received.map(item => toDoc('received', [item])), ...Array.from(groups.values()).map(items => toDoc('sent', items))];
  }, [received, sent]);

  const caseIndex = Math.max(cases.findIndex(item => item.id === params?.caseId), 0);
  const [filter, setFilter] = useState<FilterKey>('all');
  const [dir, setDir] = useState<DirKey>('all');
  const [query, setQuery] = useState('');
  const [boxWidth, setBoxWidth] = useState(Math.min(screenWidth, MAX_CONTENT_WIDTH));
  const [viewing, setViewing] = useState<SharedDoc | null>(null);
  /** Files uploaded and waiting for the people to share them with. */
  const [pending, setPending] = useState<Awaited<ReturnType<typeof uploadForShare>>[] | null>(null);
  const [busy, setBusy] = useState(false);
  const compact = boxWidth < COMPACT_WIDTH;

  const current = cases[caseIndex];
  // Files that match the search box; the Sent / Received / type counts all follow it.
  const docs = useMemo(
    () => allDocs.filter(doc => matchesFileSearch(doc, query)).sort((a, b) => b.at - a.at),
    [allDocs, query],
  );

  const dirCounts: Record<DirKey, number> = {
    all: docs.length,
    sent: docs.filter(d => dirOf(d) === 'sent').length,
    received: docs.filter(d => dirOf(d) === 'received').length,
  };
  const dirDocs = dir === 'all' ? docs : docs.filter(d => dirOf(d) === dir);
  const counts: Record<FilterKey, number> = {
    all: dirDocs.length,
    document: dirDocs.filter(d => d.kind === 'document').length,
    photo: dirDocs.filter(d => d.kind === 'photo').length,
    video: dirDocs.filter(d => d.kind === 'video').length,
  };
  const visible = filter === 'all' ? dirDocs : dirDocs.filter(d => d.kind === filter);

  const unavailable = (doc: SharedDoc) => Alert.alert(doc.name, t('This file is not available offline.'));

  const openExternally = (doc: SharedDoc) => {
    if (!doc.uri) {
      unavailable(doc);
      return;
    }
    Linking.openURL(doc.uri).catch(() => Alert.alert(t('Unable to open this file.')));
  };

  const view = (doc: SharedDoc) => {
    if (doc.kind === 'document') {
      openExternally(doc);
      return;
    }
    // Photos and videos preview inside the app; demo files show their thumbnail.
    setViewing(doc);
  };

  const failed = (error: unknown) =>
    // Picker errors are Errors; a refusal from the server (e.g. an inappropriate image) is a plain object with its message.
    Alert.alert(t('Upload failed'), (error as { message?: string } | null)?.message || t('Please try again.'));

  /** Picks files, uploads them, then asks who to share them with. */
  const pickAndUpload = (kind: DocKind, source: 'gallery' | 'files' | 'camera-system') => {
    const evidenceKind = kind === 'document' ? 'document' : kind === 'video' ? 'video' : 'photo';
    pickEvidence(evidenceKind, source)
      .then(async files => {
        if (files.length === 0) {
          return;
        }
        setBusy(true);
        const uploaded = [];
        for (const file of files) {
          uploaded.push(
            await uploadForShare({
              uri: file.uri,
              name: file.name,
              type: file.mimeType ?? (kind === 'document' ? 'application/octet-stream' : kind === 'video' ? 'video/mp4' : 'image/jpeg'),
            }),
          );
        }
        setPending(uploaded);
      })
      .catch(failed)
      .finally(() => setBusy(false));
  };

  const shareWith = (people: TeamPerson[]) => {
    const files = pending ?? [];
    setPending(null);
    shareFiles(files, people.map(person => person.id))
      .then(() => {
        setDir('sent');
        setFilter('all');
      })
      .catch(error => Alert.alert(t('Could not share'), error?.message ?? t('Please try again.')));
  };

  /** Takes a sent file back from one person or from everyone it went to. */
  const askUnshare = (doc: SharedDoc) => {
    const run = (items: SharedItem[]) =>
      unshareItems(items.map(item => item.id)).catch(error => Alert.alert(t('Could not unshare'), error?.message ?? t('Please try again.')));
    Alert.alert(t('Unshare'), doc.name, [
      ...(doc.shares.length > 1 ? [{ text: t('Everyone'), style: 'destructive' as const, onPress: () => run(doc.shares) }] : []),
      ...doc.shares.map(item => ({
        text: item.sharedWith?.name ?? t('Unknown'),
        style: 'destructive' as const,
        onPress: () => run([item]),
      })),
      { text: t('Cancel'), style: 'cancel' as const },
    ]);
  };

  const chooseShare = () =>
    Alert.alert(t('Share Document'), undefined, [
      { text: t('Document'), onPress: () => pickAndUpload('document', 'files') },
      { text: t('Photo'), onPress: () => pickAndUpload('photo', 'gallery') },
      { text: t('Video'), onPress: () => pickAndUpload('video', 'gallery') },
      { text: t('Camera'), onPress: () => pickAndUpload('photo', 'camera-system') },
      { text: t('Cancel'), style: 'cancel' },
    ]);

  const thumbSize = s(84);

  const renderThumb = (doc: SharedDoc) => {
    if (doc.kind === 'document') {
      const ext = extStyle(doc.name);
      return (
        <View style={[styles.docThumb, { width: thumbSize, height: thumbSize, borderRadius: s(14) }]}>
          <View style={[styles.docIcon, { width: s(54), height: s(62), borderRadius: s(8), backgroundColor: ext.bg }]}>
            <Text allowFontScaling={false} style={[styles.docIconText, { fontSize: fs(17) }]}>
              {ext.label}
            </Text>
          </View>
        </View>
      );
    }
    const source = doc.uri
      ? { uri: doc.uri }
      : doc.kind === 'video'
      ? images.videoPoster
      : doc.demoThumb === 'ghat'
      ? images.homeScene
      : images.loginScene;
    return (
      <View style={[styles.mediaThumb, { width: thumbSize, height: thumbSize, borderRadius: s(14) }]}>
        <Image source={source} style={StyleSheet.absoluteFill} resizeMode="cover" />
        {doc.kind === 'video' ? (
          <>
            <View style={styles.playBadge}>
              <PlayCircleIcon size={s(34)} color="#FFFFFF" />
            </View>
            {doc.durationSec !== undefined ? (
              <View style={[styles.duration, { right: s(6), bottom: s(5), borderRadius: s(6), paddingHorizontal: s(5) }]}>
                <Text allowFontScaling={false} style={[styles.durationText, { fontSize: fs(15) }]}>
                  {clockLabel(doc.durationSec)}
                </Text>
              </View>
            ) : null}
          </>
        ) : null}
      </View>
    );
  };

  const renderDoc = (doc: SharedDoc) => {
    const details = `${t(KIND_LABEL[doc.kind])}  •  ${sizeLabel(doc.size) || '—'}`;
    const received = dirOf(doc) === 'received';
    return (
      <View key={doc.id} style={[styles.card, { borderRadius: s(16), padding: s(10), marginTop: s(8) }]}>
        <TouchableOpacity activeOpacity={0.85} onPress={() => view(doc)} accessibilityRole="button" accessibilityLabel={doc.name}>
          {renderThumb(doc)}
        </TouchableOpacity>
        <View style={[styles.flex, { marginLeft: s(12) }]}>
          <Text allowFontScaling={false} numberOfLines={2} style={[styles.name, { fontSize: fs(23) }]}>
            {doc.name}
          </Text>
          <Text allowFontScaling={false} numberOfLines={1} style={[styles.meta, { fontSize: fs(18), marginTop: s(3) }]}>
            {details}
          </Text>
          {doc.docNo ? (
            <Text allowFontScaling={false} numberOfLines={1} style={[styles.docId, { fontSize: fs(18), marginTop: s(2) }]}>
              {doc.docLabel ? `${doc.docLabel} • ${doc.docNo}` : doc.docNo}
            </Text>
          ) : null}
          <View
            style={[
              styles.dirBadge,
              { backgroundColor: received ? '#E4F5EA' : '#E3EBFA', borderRadius: s(12), paddingHorizontal: s(10), paddingVertical: s(3), marginTop: s(5) },
            ]}
          >
            {received ? <ArrowInIcon size={s(22)} color={GREEN} /> : <ArrowOutIcon size={s(22)} color={BLUE} />}
            <Text allowFontScaling={false} numberOfLines={1} style={[styles.dirText, { fontSize: fs(17), marginLeft: s(6), color: received ? GREEN : BLUE }]}>
              {received
                ? `${t('From')} ${doc.people.map(p => p.name).join(', ')}`
                : `${t('To')} ${doc.people.map(p => p.name).join(', ')}`}
            </Text>
          </View>
          {doc.source === 'chat' || doc.caseNo ? (
            <Text allowFontScaling={false} numberOfLines={1} style={[styles.meta, { fontSize: fs(17), marginTop: s(3) }]}>
              {[doc.source === 'chat' ? t('From chat') : '', doc.caseNo ?? ''].filter(Boolean).join('  •  ')}
            </Text>
          ) : null}
          {compact ? (
            <Text allowFontScaling={false} style={[styles.meta, { fontSize: fs(17), marginTop: s(2) }]}>
              {dateOf(doc.at)}  {timeOf(doc.at)}
            </Text>
          ) : null}
        </View>
        {!compact ? (
          <View style={[styles.when, { marginHorizontal: s(8) }]}>
            <Text allowFontScaling={false} style={[styles.meta, { fontSize: fs(18) }]}>
              {dateOf(doc.at)}
            </Text>
            <Text allowFontScaling={false} style={[styles.meta, { fontSize: fs(18), marginTop: s(2) }]}>
              {timeOf(doc.at)}
            </Text>
          </View>
        ) : null}
        <View style={[styles.actions, { rowGap: compact ? s(6) : 0, columnGap: s(6), marginLeft: compact ? s(6) : 0 }]}>
          <TouchableOpacity
            activeOpacity={0.85}
            onPress={() => view(doc)}
            accessibilityRole="button"
            accessibilityLabel={t('View')}
            style={[styles.round, { width: s(56), height: s(56), borderRadius: s(28) }]}
          >
            <EyeIcon size={s(30)} color={NAVY} />
          </TouchableOpacity>
          <TouchableOpacity
            activeOpacity={0.85}
            onPress={() => openExternally(doc)}
            accessibilityRole="button"
            accessibilityLabel={t('Download')}
            style={[styles.round, { width: s(56), height: s(56), borderRadius: s(28) }]}
          >
            <DownloadIcon size={s(30)} color={NAVY} />
          </TouchableOpacity>
          {!received ? (
            <TouchableOpacity
              activeOpacity={0.85}
              onPress={() => askUnshare(doc)}
              accessibilityRole="button"
              accessibilityLabel={t('Unshare')}
              style={[styles.round, styles.unshare, { width: s(56), height: s(56), borderRadius: s(28) }]}
            >
              <Text allowFontScaling={false} style={[styles.unshareText, { fontSize: fs(26) }]}>
                ×
              </Text>
            </TouchableOpacity>
          ) : null}
        </View>
      </View>
    );
  };

  return (
    <MainScreenFrame
      hideGreeting
      onBack={() => navigation.goBack()}
      title={t('Documents')}
      subtitle={t('Share documents with staff and volunteers')}
      active="home"
    >
      <View style={styles.content} onLayout={event => setBoxWidth(event.nativeEvent.layout.width)}>
        <DocumentsSwitch active="shared" caseId={current.id} />

        <DocumentSearchBox value={query} onChange={setQuery} />

        {/* Sent / Received */}
        <View style={[styles.dirRow, { marginTop: s(12), columnGap: s(8) }]}>
          {DIRS.map(item => {
            const selected = dir === item.key;
            return (
              <TouchableOpacity
                key={item.key}
                activeOpacity={0.85}
                onPress={() => {
                  setDir(item.key);
                  setFilter('all');
                }}
                accessibilityRole="button"
                accessibilityState={{ selected }}
                style={[
                  styles.dirChip,
                  { height: s(60), borderRadius: s(30), backgroundColor: selected ? '#DCE8FA' : '#FFFFFF', borderColor: selected ? BLUE : '#C9D4E6' },
                ]}
              >
                {item.key === 'sent' ? <ArrowOutIcon size={s(26)} color={BLUE} /> : item.key === 'received' ? <ArrowInIcon size={s(26)} color={GREEN} /> : null}
                <Text allowFontScaling={false} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.75} style={[styles.dirChipText, { fontSize: fs(22), marginLeft: item.key === 'all' ? 0 : s(6), color: selected ? NAVY : BODY }]}>
                  {t(item.label)} ({dirCounts[item.key]})
                </Text>
              </TouchableOpacity>
            );
          })}
        </View>

        {/* Filter tabs */}
        <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginTop: s(10) }} contentContainerStyle={{ columnGap: s(8) }}>
          {FILTERS.map(item => {
            const selected = filter === item.key;
            const color = selected ? '#FFFFFF' : NAVY;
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
                    height: s(62),
                    borderRadius: s(18),
                    paddingHorizontal: s(18),
                    backgroundColor: selected ? NAVY : '#F1F5FD',
                    borderColor: selected ? NAVY : '#D6E1F5',
                  },
                ]}
              >
                {item.key === 'all' ? (
                  <FolderIcon size={s(30)} color={color} />
                ) : item.key === 'document' ? (
                  <FileTextIcon size={s(28)} color={color} />
                ) : item.key === 'photo' ? (
                  <ImageIcon size={s(28)} color={color} />
                ) : (
                  <PlayCircleIcon size={s(30)} color={color} />
                )}
                <Text allowFontScaling={false} numberOfLines={1} style={[styles.tabText, { fontSize: fs(21), color, marginLeft: s(8) }]}>
                  {t(item.label)} ({counts[item.key]})
                </Text>
              </TouchableOpacity>
            );
          })}
        </ScrollView>

        {/* Files */}
        {visible.length === 0 ? (
          <Text allowFontScaling={false} style={[styles.empty, { fontSize: fs(23), marginTop: s(30) }]}>
            {t('No files in this category.')}
          </Text>
        ) : (
          <View style={{ marginTop: s(6) }}>{visible.map(renderDoc)}</View>
        )}

        {/* Share */}
        <View style={[styles.shareWrap, { marginTop: s(20) }]}>
          <TouchableOpacity
            activeOpacity={0.85}
            onPress={chooseShare}
            disabled={busy}
            accessibilityRole="button"
            style={[styles.shareButton, busy && styles.busy, { height: s(70), borderRadius: s(35), paddingHorizontal: s(36) }]}
          >
            <PlusIcon size={s(30)} color="#FFFFFF" />
            <Text allowFontScaling={false} numberOfLines={1} style={[styles.shareText, { fontSize: fs(25), marginLeft: s(10) }]}>
              {busy ? t('Uploading…') : t('Share Document')}
            </Text>
          </TouchableOpacity>
        </View>

        {/* Access info */}
        <View style={[styles.access, { marginTop: s(20), borderRadius: s(16), padding: s(14) }]}>
          <FamilyIcon size={s(48)} color={NAVY} />
          <View style={[styles.flex, { marginLeft: s(12) }]}>
            <Text allowFontScaling={false} style={[styles.accessTitle, { fontSize: fs(25) }]}>
              {t('Document Access')}
            </Text>
            <Text allowFontScaling={false} style={[styles.meta, { fontSize: fs(19), marginTop: s(2) }]}>
              {t('Only the people you share with, and the office, can see these files.')}
            </Text>
          </View>
          <TouchableOpacity
            hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
            onPress={() => Alert.alert(t('Document Access'), t('Only the people you share with, and the office, can see these files.'))}
            accessibilityRole="button"
            accessibilityLabel={t('More options')}
            style={{ marginLeft: s(8) }}
          >
            <InfoIcon size={s(34)} color={NAVY} />
          </TouchableOpacity>
        </View>
      </View>

      {/* Who to share the uploaded files with */}
      <ContactPicker
        visible={pending !== null}
        title={t('Share with')}
        multiple
        confirmLabel={t('Share')}
        onClose={() => setPending(null)}
        onDone={shareWith}
      />

      {/* Photo / video viewer */}
      <Modal visible={viewing !== null} transparent animationType="fade" onRequestClose={() => setViewing(null)}>
        <View style={styles.viewer}>
          {viewing?.kind === 'video' && viewing.uri ? (
            <Video source={{ uri: viewing.uri }} style={styles.viewerMedia} resizeMode="contain" controls />
          ) : viewing ? (
            <Image
              source={
                viewing.uri
                  ? { uri: viewing.uri }
                  : viewing.kind === 'video'
                  ? images.videoPoster
                  : viewing.demoThumb === 'ghat'
                  ? images.homeScene
                  : images.loginScene
              }
              style={styles.viewerMedia}
              resizeMode="contain"
            />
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
    </MainScreenFrame>
  );
};

const styles = StyleSheet.create({
  flex: { flex: 1 },
  content: { width: '100%', maxWidth: MAX_CONTENT_WIDTH, alignSelf: 'center' },
  dirRow: { flexDirection: 'row' },
  dirChip: { flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', borderWidth: 1, paddingHorizontal: 4 },
  dirChipText: { fontFamily: typography.fonts.semibold },
  dirBadge: { flexDirection: 'row', alignItems: 'center', alignSelf: 'flex-start' },
  dirText: { fontFamily: typography.fonts.semibold },
  tab: { flexDirection: 'row', alignItems: 'center', borderWidth: 1 },
  tabText: { fontFamily: typography.fonts.semibold },
  empty: { fontFamily: typography.fonts.medium, color: BODY, textAlign: 'center' },
  docId: { fontFamily: typography.fonts.semibold, color: BLUE },
  card: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#E1E8F4',
    backgroundColor: '#FFFFFF',
    shadowColor: '#0B2A5B',
    shadowOpacity: 0.06,
    shadowRadius: 6,
    shadowOffset: { width: 0, height: 2 },
    elevation: 2,
  },
  docThumb: { alignItems: 'center', justifyContent: 'center', backgroundColor: '#F5F8FE' },
  docIcon: { alignItems: 'center', justifyContent: 'center' },
  docIconText: { fontFamily: typography.fonts.bold, color: '#FFFFFF' },
  mediaThumb: { overflow: 'hidden', backgroundColor: '#E1EAFA', alignItems: 'center', justifyContent: 'center' },
  playBadge: { ...StyleSheet.absoluteFill, alignItems: 'center', justifyContent: 'center', backgroundColor: 'rgba(8,40,85,0.25)' },
  duration: { position: 'absolute', backgroundColor: 'rgba(0,0,0,0.6)' },
  durationText: { fontFamily: typography.fonts.semibold, color: '#FFFFFF' },
  name: { fontFamily: typography.fonts.bold, color: NAVY },
  meta: { fontFamily: typography.fonts.regular, color: BODY },
  when: { alignItems: 'flex-end' },
  actions: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'flex-end', maxWidth: 130 },
  round: { alignItems: 'center', justifyContent: 'center', backgroundColor: '#EAF0FB', borderWidth: 1, borderColor: '#D6E1F5' },
  shareWrap: { alignItems: 'center' },
  shareButton: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', backgroundColor: NAVY },
  shareText: { fontFamily: typography.fonts.bold, color: '#FFFFFF' },
  busy: { opacity: 0.6 },
  unshare: { backgroundColor: '#FDECEC', borderColor: '#F5C2C2' },
  unshareText: { fontFamily: typography.fonts.bold, color: '#D32F2F', lineHeight: 30 },
  access: { flexDirection: 'row', alignItems: 'center', backgroundColor: '#F2F6FC', borderWidth: 1, borderColor: '#E1E8F4' },
  accessTitle: { fontFamily: typography.fonts.bold, color: NAVY },
  viewer: { flex: 1, backgroundColor: '#000', alignItems: 'center', justifyContent: 'center' },
  viewerMedia: { width: '100%', height: '100%' },
  viewerNote: { position: 'absolute', color: '#FFFFFF', fontFamily: typography.fonts.medium, textAlign: 'center', paddingHorizontal: 20 },
  viewerClose: { position: 'absolute', right: 16, width: 40, height: 40, borderRadius: 20, backgroundColor: 'rgba(255,255,255,0.9)', alignItems: 'center', justifyContent: 'center' },
  viewerCloseText: { fontSize: 26, lineHeight: 30, color: '#000', fontWeight: '700' },
});
