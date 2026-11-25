import React, { useState } from 'react';
import { Alert, LayoutAnimation, Linking, Modal, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { MainScreenFrame } from '../../../components/layout/MainScreenFrame';
import { NavigationProp } from '../../../navigation/types';
import { useDesignScale } from '../../../theme/responsive';
import { useT } from '../../../i18n';
import { typography } from '../../../theme/typography';
import {
  ChevronRightIcon,
  FileTextIcon,
  ListIcon,
  MessageIcon,
} from '../../tasks/components/TaskIcons';
import { PhoneIcon } from '../../profile/ProfileIcons';
import { FamilyContact, initialsOf } from '../data';
import { useFamilyCases } from '../store';
import { logOutgoingCall } from '../calls';
import { CaseSelector } from '../components/CaseSelector';
import {
  CaseIcon,
  ChevronDownIcon,
  FamilyIcon,
  HeadsetIcon,
  WhatsAppIcon,
  LiveIcon,
} from '../FamilyIcons';

import { WalletIcon } from '../../profile/SettingsIcons';

const NAVY = '#082855';
const BODY = '#3C4F6B';
const BLUE = '#1E56A0';
const GREEN = '#1B7F3B';

/** Content stays this wide (dp) on tablets and is centred. */
const MAX_CONTENT_WIDTH = 720;
/** Below this content width (small phones) rows stack instead of squeezing. */
const COMPACT_WIDTH = 330;

interface Tile {
  id: string;
  title: string;
  subtitle: string;
  highlight?: boolean;
}

const TILES: Tile[] = [
  { id: 'contacts', title: 'Family Contacts', subtitle: 'View & manage contacts' },
  { id: 'messages', title: 'Messages', subtitle: 'Chat with family' },
  { id: 'calls', title: 'Call History', subtitle: 'Past calls & updates' },
  { id: 'documents', title: 'Documents', subtitle: 'Shared files and my uploads' },
  { id: 'live', title: 'Live Event', subtitle: 'Show the service live to the family' },
  { id: 'expenses', title: 'Account Section', subtitle: 'Sewa and individual expenses' },
  { id: 'tasks', title: 'Tasks', subtitle: 'Complete and submit this case’s tasks' },
];

export const FamilySupportScreen: React.FC = () => {
  const navigation = useNavigation<NavigationProp<'FamilySupport'>>();
  const { s, fst: fs, width: screenWidth } = useDesignScale();
  const { t } = useT();
  // No case is chosen until the staff member picks one; the options below stay locked until then.
  const [caseIndex, setCaseIndex] = useState<number | null>(null);
  const [openSignal, setOpenSignal] = useState(0);
  // Pop-up shown when a locked card is tapped before a Case ID is chosen.
  const [promptOpen, setPromptOpen] = useState(false);
  const hasCase = caseIndex !== null;
  const [contactsOpen, setContactsOpen] = useState(true);
  const cases = useFamilyCases();
  // Real width of the content area, so the grid fits phones and tablets alike.
  const [boxWidth, setBoxWidth] = useState(Math.min(screenWidth, MAX_CONTENT_WIDTH));
  const compact = boxWidth < COMPACT_WIDTH;

  const current = cases[caseIndex ?? 0];

  const open = (url: string) =>
    Linking.openURL(url).catch(() => Alert.alert(t('Unable to open this file.')));

  const renderTileIcon = (id: string, color: string) => {
    const size = s(44);
    switch (id) {
      case 'contacts':
        return <FamilyIcon size={size} color={color} />;
      case 'messages':
        return <MessageIcon size={size} color={color} />;
      case 'calls':
        return <PhoneIcon size={size} color={color} />;
      case 'live':
        return <LiveIcon size={size} color={color} />;
      case 'expenses':
        return <WalletIcon size={size} color={color} />;
      case 'tasks':
        return <ListIcon size={size} color={color} />;
      default:
        return <FileTextIcon size={size} color={color} />;
    }
  };

  const choosePrompt = () => {
    setPromptOpen(false);
    // Open the Case ID list once the pop-up has closed.
    setTimeout(() => setOpenSignal(value => value + 1), 150);
  };

  const onTile = (tile: Tile) => {
    if (!hasCase) {
      setPromptOpen(true);
      return;
    }
    if (tile.id === 'contacts') {
      navigation.navigate('FamilyContacts', { caseId: current.id });
      return;
    }
    if (tile.id === 'messages') {
      navigation.navigate('Messages', { caseId: current.id });
      return;
    }
    if (tile.id === 'calls') {
      navigation.navigate('CallHistory', { caseId: current.id });
      return;
    }
    if (tile.id === 'documents') {
      navigation.navigate('SharedDocuments', { caseId: current.id });
      return;
    }
    if (tile.id === 'live') {
      navigation.navigate('LiveStream', { caseId: current.id });
      return;
    }
    if (tile.id === 'tasks') {
      navigation.navigate('Tasks', { caseId: current.id });
      return;
    }
    if (tile.id === 'expenses') {
      navigation.navigate('Expenses', { caseId: current.id });
      return;
    }
  };

  const gap = s(10);
  // Always a 2 x 2 grid; tiles stretch to the width of the content area on any screen.
  const columns = 2;
  const tilesPerRow = (index: number) => {
    const rowStart = Math.floor(index / columns) * columns;
    return Math.min(columns, TILES.length - rowStart);
  };
  const tileWidthFor = (index: number) => {
    const perRow = tilesPerRow(index);
    return (boxWidth - gap * (perRow - 1)) / perRow;
  };

  const animate = () => LayoutAnimation.configureNext(LayoutAnimation.Presets.easeInEaseOut);

  const toggleContacts = () => {
    animate();
    setContactsOpen(open => !open);
  };

  const renderContact = (contact: FamilyContact, index: number) => {
    const actions = [
      { key: 'call', label: 'Call', color: BLUE, bg: '#EAF0FB', icon: <PhoneIcon size={s(34)} color={BLUE} />, onPress: () => {
          logOutgoingCall(current.id, contact.id, contact.name);
          open(`tel:+91${contact.phone}`);
        } },
      { key: 'message', label: 'Message', color: BLUE, bg: '#EAF0FB', icon: <MessageIcon size={s(34)} color={BLUE} />, onPress: () => navigation.navigate('Conversation', { caseId: current.id, contactId: contact.id }) },
      { key: 'whatsapp', label: 'WhatsApp', color: GREEN, bg: '#E4F5EA', icon: <WhatsAppIcon size={s(34)} />, onPress: () => open(`https://wa.me/91${contact.phone}`) },
    ];
    const buttons = actions.map(action => (
      <TouchableOpacity
        key={action.key}
        activeOpacity={0.8}
        onPress={action.onPress}
        accessibilityRole="button"
        accessibilityLabel={`${t(action.label)} ${contact.name}`}
        style={[
          styles.iconAction,
          { backgroundColor: action.bg, height: s(64), borderRadius: s(32) },
          compact ? styles.iconActionWide : { width: s(64) },
        ]}
      >
        {action.icon}
        {compact ? (
          <Text allowFontScaling={false} numberOfLines={1} style={[styles.actionText, { fontSize: fs(22), marginLeft: s(8), color: action.color }]}>
            {t(action.label)}
          </Text>
        ) : null}
      </TouchableOpacity>
    ));
    return (
      <View key={contact.id} style={[index > 0 && styles.rowDivider, { paddingVertical: s(12), paddingHorizontal: s(14) }]}>
        <View style={styles.contactLine}>
          <View style={[styles.avatar, { width: s(68), height: s(68), borderRadius: s(34), backgroundColor: contact.tint }]}>
            <Text allowFontScaling={false} style={[styles.initials, { fontSize: fs(25), color: contact.tintColor }]}>
              {initialsOf(contact.name)}
            </Text>
          </View>
          {/* Name and relation take the space that is left; the number is not shown */}
          <View style={[styles.flex, { marginLeft: s(12) }]}>
            <Text allowFontScaling={false} numberOfLines={1} style={[styles.name, { fontSize: fs(25) }]}>
              {contact.name}
            </Text>
            <View style={styles.nameRow}>
              <Text allowFontScaling={false} numberOfLines={1} style={[styles.meta, { fontSize: fs(20), flexShrink: 1 }]}>
                {t(contact.relationship)}
              </Text>
              {contact.mainCoordinator ? (
                <View style={[styles.coordinator, { marginLeft: s(8), borderRadius: s(10), paddingHorizontal: s(8), paddingVertical: s(1) }]}>
                  <Text allowFontScaling={false} numberOfLines={1} style={[styles.coordinatorText, { fontSize: fs(15) }]}>
                    {t('Main Coordinator')}
                  </Text>
                </View>
              ) : null}
            </View>
          </View>
          {/* Call, Message and WhatsApp on the right (below the details on very small screens) */}
          {!compact ? <View style={[styles.actionsRight, { columnGap: s(8), marginLeft: s(8) }]}>{buttons}</View> : null}
        </View>
        {compact ? <View style={[styles.actions, { marginTop: s(10), columnGap: s(8) }]}>{buttons}</View> : null}
      </View>
    );
  };

  return (
    <MainScreenFrame
      hideGreeting
      onBack={() => navigation.goBack()}
      title={t('Family Support')}
      subtitle={t('Manage family contacts and support for the case.')}
      active="home"
    >
      <View
        style={styles.content}
        onLayout={event => setBoxWidth(event.nativeEvent.layout.width)}
      >
      {/* Case selector */}
      <CaseSelector cases={cases} selectedIndex={caseIndex ?? 0} onSelect={setCaseIndex} compact={compact} openSignal={openSignal} />
      {!hasCase && (
        <Text allowFontScaling={false} style={[styles.pickHint, { fontSize: fs(21), marginTop: s(10) }]}>
          {t('Select a Case ID to open these options for that case.')}
        </Text>
      )}

      {/* Quick actions */}
      <View style={[styles.grid, { marginTop: s(14), rowGap: gap }]}>
        {TILES.map((tile, tileIndex) => {
          const color = NAVY;
          return (
            <TouchableOpacity
              key={tile.id}
              activeOpacity={0.85}
              onPress={() => onTile(tile)}
              accessibilityRole="button"
              accessibilityLabel={t(tile.title)}
              style={[
                styles.tile,
                {
                  width: tileWidthFor(tileIndex),
                  minHeight: s(118),
                  borderRadius: s(16),
                  paddingVertical: s(10),
                  paddingHorizontal: s(12),
                },
                tile.highlight && styles.tileHighlight,
                !hasCase && styles.tileLocked,
              ]}
            >
              {/* Icon on the left, text on the right */}
              {renderTileIcon(tile.id, color)}
              <View style={[styles.flex, { marginLeft: s(10) }]}>
                <Text allowFontScaling={false} numberOfLines={2} style={[styles.tileTitle, { fontSize: fs(25), lineHeight: fs(30) }]}>
                  {t(tile.title)}
                </Text>
                <Text allowFontScaling={false} numberOfLines={3} style={[styles.tileSub, { fontSize: fs(18), lineHeight: fs(22), marginTop: s(2) }]}>
                  {t(tile.subtitle)}
                </Text>
              </View>
            </TouchableOpacity>
          );
        })}
      </View>

      {hasCase && (
      <>
      {/* Family contacts */}
      <View style={{ marginTop: s(18) }}>
        <TouchableOpacity
          activeOpacity={0.85}
          onPress={toggleContacts}
          accessibilityRole="button"
          accessibilityState={{ expanded: contactsOpen }}
          accessibilityLabel={t('Family Contacts')}
          style={[
            styles.sectionHeader,
            {
              borderTopLeftRadius: s(16),
              borderTopRightRadius: s(16),
              borderBottomLeftRadius: contactsOpen ? 0 : s(16),
              borderBottomRightRadius: contactsOpen ? 0 : s(16),
              paddingHorizontal: s(14),
              paddingVertical: s(11),
            },
          ]}
        >
          <View style={styles.sectionLeft}>
            <FamilyIcon size={s(36)} color={NAVY} />
            <Text allowFontScaling={false} style={[styles.sectionTitle, { fontSize: fs(30), marginLeft: s(10) }]}>
              {t('Family Contacts')}
            </Text>
            <View style={[styles.countBadge, { minWidth: s(40), height: s(35), borderRadius: s(18), marginLeft: s(10) }]}>
              <Text allowFontScaling={false} style={[styles.countText, { fontSize: fs(20) }]}>
                {current.contacts.length}
              </Text>
            </View>
          </View>
          <View style={{ transform: [{ rotate: contactsOpen ? '180deg' : '0deg' }] }}>
            <ChevronDownIcon size={s(34)} color={BLUE} />
          </View>
        </TouchableOpacity>
        {contactsOpen ? (
          <View style={[styles.listCard, { borderBottomLeftRadius: s(16), borderBottomRightRadius: s(16) }]}>
            {current.contacts.map(renderContact)}
            <TouchableOpacity
              activeOpacity={0.85}
              onPress={() => navigation.navigate('FamilyContacts', { caseId: current.id })}
              accessibilityRole="button"
              style={[styles.viewAllRow, styles.rowDivider, { paddingVertical: s(14) }]}
            >
              <Text allowFontScaling={false} style={[styles.viewAllText, { fontSize: fs(23) }]}>
                {t('View all contacts')}
              </Text>
              <ChevronRightIcon size={s(26)} color={BLUE} />
            </TouchableOpacity>
          </View>
        ) : null}
      </View>

      </>
      )}

      {/* Helpline */}
      <View style={[styles.helpline, compact && styles.contactWrap, { marginTop: s(18), borderRadius: s(16), padding: s(14) }]}>
        <View style={[styles.helpIcon, { width: s(58), height: s(58), borderRadius: s(29) }]}>
          <HeadsetIcon size={s(32)} />
        </View>
        <View style={[styles.flex, { marginLeft: s(12) }]}>
          <Text allowFontScaling={false} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.7} style={[styles.helpTitle, { fontSize: fs(24) }]}>
            {t('Need Immediate Assistance?')}
          </Text>
          <Text allowFontScaling={false} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.7} style={[styles.helpSub, { fontSize: fs(19) }]}>
            {t('Talk to the Support Team')}
          </Text>
        </View>
        <TouchableOpacity
          activeOpacity={0.85}
          onPress={() => navigation.navigate('HelpSupport')}
          accessibilityRole="button"
          accessibilityLabel={t('Call Helpline')}
          style={[styles.callButton, compact ? { width: '100%', justifyContent: 'center', marginTop: s(12) } : { marginLeft: s(8) }, { height: s(54), borderRadius: s(27), paddingHorizontal: s(18) }]}
        >
          <PhoneIcon size={s(28)} color={NAVY} />
          <Text allowFontScaling={false} numberOfLines={1} style={[styles.callText, { fontSize: fs(21), marginLeft: s(8) }]}>
            {t('Call Helpline')}
          </Text>
        </TouchableOpacity>
      </View>
      </View>

      {/* Case ID required pop-up */}
      <Modal visible={promptOpen} transparent animationType="fade" onRequestClose={() => setPromptOpen(false)}>
        <View style={styles.promptBackdrop}>
          <View style={[styles.promptCard, { borderRadius: s(22), padding: s(24), marginHorizontal: s(24) }]}>
            <View style={[styles.promptRing, { width: s(104), height: s(104), borderRadius: s(52) }]}>
              <View style={[styles.promptIcon, { width: s(84), height: s(84), borderRadius: s(42) }]}>
                <CaseIcon size={s(46)} />
              </View>
            </View>
            <Text allowFontScaling={false} style={[styles.promptTitle, { fontSize: fs(30), lineHeight: fs(38), marginTop: s(16) }]}>
              {t('Select Case ID First')}
            </Text>
            <View style={[styles.promptRule, { width: s(70), height: s(4), borderRadius: s(2), marginTop: s(12) }]} />
            <Text allowFontScaling={false} style={[styles.promptText, { fontSize: fs(23), lineHeight: fs(31), marginTop: s(12) }]}>
              {t('Please select a Case ID first. This option will be enabled once a case is selected.')}
            </Text>
            <View style={[styles.promptButtons, { marginTop: s(22), columnGap: s(12) }]}>
              <TouchableOpacity
                activeOpacity={0.85}
                onPress={() => setPromptOpen(false)}
                accessibilityRole="button"
                style={[styles.promptSecondary, { height: s(60), borderRadius: s(30) }]}
              >
                <Text allowFontScaling={false} numberOfLines={1} style={[styles.promptSecondaryText, { fontSize: fs(23) }]}>
                  {t('Close')}
                </Text>
              </TouchableOpacity>
              <TouchableOpacity
                activeOpacity={0.85}
                onPress={choosePrompt}
                accessibilityRole="button"
                style={[styles.promptPrimary, { height: s(60), borderRadius: s(30) }]}
              >
                <Text allowFontScaling={false} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.8} style={[styles.promptPrimaryText, { fontSize: fs(23) }]}>
                  {t('Select Case ID')}
                </Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>
    </MainScreenFrame>
  );
};

const styles = StyleSheet.create({
  flex: { flex: 1 },
  content: { width: '100%', maxWidth: MAX_CONTENT_WIDTH, alignSelf: 'center' },
  caseCard: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#E1E8F4',
    backgroundColor: '#FFFFFF',
    shadowColor: '#0B2A5B',
    shadowOpacity: 0.08,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 3 },
    elevation: 3,
  },
  caseSelect: { flex: 1.25, flexDirection: 'row', alignItems: 'center', backgroundColor: '#F1F5FD' },
  caseIconBox: { alignItems: 'center', justifyContent: 'center', backgroundColor: '#E1EAFA' },
  caseLabel: { fontFamily: typography.fonts.regular, color: BODY },
  caseValue: { fontFamily: typography.fonts.bold, color: NAVY },
  caseDivider: { width: 1, backgroundColor: '#D6E1F5' },
  caseDividerH: { height: 1, alignSelf: 'stretch', backgroundColor: '#D6E1F5' },
  stack: { flexDirection: 'column', alignItems: 'stretch' },
  fullWidth: { flex: 0, width: '100%' },
  contactWrap: { flexWrap: 'wrap' },
  familyName: { flex: 1, flexDirection: 'row', alignItems: 'center' },
  familyText: { flex: 1, fontFamily: typography.fonts.bold, color: NAVY },
  picker: { borderWidth: 1, borderColor: '#D6E1F5', backgroundColor: '#FFFFFF', overflow: 'hidden' },
  pickerRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  pickerCase: { fontFamily: typography.fonts.bold, color: NAVY },
  rowDivider: { borderTopWidth: 1, borderTopColor: '#E8EEF8' },
  grid: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between' },
  tile: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#DDE6F5',
    backgroundColor: '#F7F9FE',
    shadowColor: '#0B2A5B',
    shadowOpacity: 0.06,
    shadowRadius: 6,
    shadowOffset: { width: 0, height: 2 },
    elevation: 2,
  },
  tileLocked: { opacity: 0.5 },
  pickHint: { fontFamily: typography.fonts.medium, color: BODY },
  tileHighlight: { backgroundColor: '#FFF3DC', borderColor: '#F2DDB0' },
  tileTitle: { fontFamily: typography.fonts.bold, color: NAVY, textAlign: 'left' },
  tileSub: { fontFamily: typography.fonts.regular, color: BODY, textAlign: 'left' },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: '#EAF0FB',
  },
  sectionTitle: { fontFamily: typography.fonts.bold, color: NAVY },
  viewAll: { flexDirection: 'row', alignItems: 'center' },
  viewAllRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', columnGap: 4 },
  viewAllText: { fontFamily: typography.fonts.medium, color: BLUE },
  listCard: {
    borderWidth: 1,
    borderTopWidth: 0,
    borderColor: '#E1E8F4',
    backgroundColor: '#FFFFFF',
    overflow: 'hidden',
  },
  contactLine: { flexDirection: 'row', alignItems: 'center' },
  actionsRight: { flexDirection: 'row', alignItems: 'center' },
  iconAction: { alignItems: 'center', justifyContent: 'center', flexDirection: 'row' },
  iconActionWide: { flex: 1 },
  contactRow: { flexDirection: 'row', alignItems: 'center' },
  contactDetail: { },
  phoneRow: { flexDirection: 'row', alignItems: 'center', backgroundColor: '#F5F8FE', borderWidth: 1, borderColor: '#E1E8F4' },
  phoneText: { fontFamily: typography.fonts.semibold, color: NAVY },
  sectionLeft: { flexDirection: 'row', alignItems: 'center', flex: 1 },
  countBadge: { alignItems: 'center', justifyContent: 'center', backgroundColor: '#DDE8FA', paddingHorizontal: 8 },
  countText: { fontFamily: typography.fonts.bold, color: NAVY },
  avatar: { alignItems: 'center', justifyContent: 'center' },
  initials: { fontFamily: typography.fonts.bold },
  nameRow: { flexDirection: 'row', alignItems: 'center' },
  name: { fontFamily: typography.fonts.bold, color: NAVY, flexShrink: 1 },
  coordinator: { backgroundColor: '#FFE6B3' },
  coordinatorText: { fontFamily: typography.fonts.medium, color: '#B26A00' },
  meta: { fontFamily: typography.fonts.regular, color: BODY },
  actions: { flexDirection: 'row', alignItems: 'stretch' },
  action: { flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', borderWidth: 1, borderColor: '#D6E1F5' },
  actionText: { fontFamily: typography.fonts.medium, color: NAVY },
  interaction: { flexDirection: 'row', alignItems: 'center' },
  interactionIcon: { alignItems: 'center', justifyContent: 'center' },
  interactionTitle: { fontFamily: typography.fonts.bold, color: NAVY },
  interactionRight: { alignItems: 'flex-end' },
  timeRow: { flexDirection: 'row', alignItems: 'center' },
  dot: { backgroundColor: BLUE },
  status: { alignSelf: 'flex-end' },
  statusText: { fontFamily: typography.fonts.semibold },
  promptBackdrop: { flex: 1, backgroundColor: 'rgba(8,40,85,0.5)', justifyContent: 'center' },
  promptCard: { backgroundColor: '#FFFFFF', alignItems: 'center', shadowColor: '#000', shadowOpacity: 0.25, shadowRadius: 18, shadowOffset: { width: 0, height: 8 }, elevation: 12 },
  promptRing: { alignItems: 'center', justifyContent: 'center', borderWidth: 2, borderColor: '#E6C26A', backgroundColor: '#FFF8E6' },
  promptRule: { backgroundColor: '#D9A93A' },
  promptIcon: { backgroundColor: '#E3EBFA', alignItems: 'center', justifyContent: 'center' },
  promptTitle: { fontFamily: typography.fonts.bold, color: NAVY, textAlign: 'center' },
  promptText: { fontFamily: typography.fonts.regular, color: BODY, textAlign: 'center' },
  promptButtons: { flexDirection: 'row', alignSelf: 'stretch' },
  promptPrimary: { flex: 1, paddingHorizontal: 8, alignItems: 'center', justifyContent: 'center', backgroundColor: '#1E56A0', shadowColor: '#1E56A0', shadowOpacity: 0.35, shadowRadius: 8, shadowOffset: { width: 0, height: 3 }, elevation: 4 },
  promptPrimaryText: { fontFamily: typography.fonts.semibold, color: '#FFFFFF' },
  promptSecondary: { flex: 1, paddingHorizontal: 8, alignItems: 'center', justifyContent: 'center', borderWidth: 1.5, borderColor: '#C9D6EE', backgroundColor: '#F4F7FD' },
  promptSecondaryText: { fontFamily: typography.fonts.semibold, color: NAVY },
  helpline: { flexDirection: 'row', alignItems: 'center', backgroundColor: NAVY },
  helpIcon: { alignItems: 'center', justifyContent: 'center', backgroundColor: '#FFFFFF' },
  helpTitle: { fontFamily: typography.fonts.bold, color: '#FFFFFF' },
  helpSub: { fontFamily: typography.fonts.regular, color: '#DCE6FA' },
  callButton: { flexDirection: 'row', alignItems: 'center', backgroundColor: '#FFE6B3' },
  callText: { fontFamily: typography.fonts.bold, color: NAVY },
});
