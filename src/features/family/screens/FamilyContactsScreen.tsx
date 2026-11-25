import { COUNTRY_CODE, isIndianMobile, sanitizeIndianMobile } from '../../../utils/phone';
import React, { useState } from 'react';
import {
  Alert,
  KeyboardAvoidingView,
  Linking,
  Modal,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { useNavigation, useRoute } from '@react-navigation/native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { MainScreenFrame } from '../../../components/layout/MainScreenFrame';
import { NavigationProp, ScreenRouteProp } from '../../../navigation/types';
import { useDesignScale } from '../../../theme/responsive';
import { useT } from '../../../i18n';
import { typography } from '../../../theme/typography';
import { FileTextIcon, MessageIcon, PlusIcon } from '../../tasks/components/TaskIcons';
import { PhoneIcon } from '../../profile/ProfileIcons';
import { CaseSelector } from '../components/CaseSelector';
import { ContactCategory, FamilyContact, initialsOf } from '../data';
import { addContact, removeContact, updateContact, updateNotes, useFamilyCases } from '../store';
import { logOutgoingCall } from '../calls';
import {
  ClockOutlineIcon,
  DotsIcon,
  FamilyIcon,
  PencilIcon,
  StarIcon,
  WhatsAppIcon,
} from '../FamilyIcons';

const NAVY = '#082855';
const BODY = '#3C4F6B';
const BLUE = '#1E56A0';
const GREEN = '#1B7F3B';
const MAX_CONTENT_WIDTH = 720;
const COMPACT_WIDTH = 330;

type FilterKey = 'all' | ContactCategory;

const FILTERS: Array<{ key: FilterKey; label: string }> = [
  { key: 'all', label: 'All Contacts' },
  { key: 'primary', label: 'Primary' },
  { key: 'alternate', label: 'Alternate' },
  { key: 'emergency', label: 'Emergency' },
];

const CATEGORY_OPTIONS: Array<{ key: ContactCategory; label: string }> = [
  { key: 'alternate', label: 'Alternate' },
  { key: 'primary', label: 'Primary' },
  { key: 'emergency', label: 'Emergency' },
];

const FilterIcon: React.FC<{ filter: FilterKey; size: number; color: string }> = ({ filter, size, color }) => {
  switch (filter) {
    case 'primary':
      return <StarIcon size={size} color={color} />;
    case 'alternate':
      return <FamilyIcon size={size} color={color} />;
    case 'emergency':
      return <PhoneIcon size={size} color={color} />;
    default:
      return <FamilyIcon size={size} color={color} />;
  }
};

export const FamilyContactsScreen: React.FC = () => {
  const navigation = useNavigation<NavigationProp<'FamilyContacts'>>();
  const { params } = useRoute<ScreenRouteProp<'FamilyContacts'>>();
  const { s, fst: fs, width: screenWidth } = useDesignScale();
  const { t } = useT();
  const insets = useSafeAreaInsets();
  const cases = useFamilyCases();

  const startIndex = Math.max(
    cases.findIndex(item => item.id === params?.caseId),
    0,
  );
  const [caseIndex, setCaseIndex] = useState(startIndex);
  const [filter, setFilter] = useState<FilterKey>('all');
  const [boxWidth, setBoxWidth] = useState(Math.min(screenWidth, MAX_CONTENT_WIDTH));
  const compact = boxWidth < COMPACT_WIDTH;

  // Add Contact form
  const [formOpen, setFormOpen] = useState(false);
  const [name, setName] = useState('');
  const [relationship, setRelationship] = useState('');
  const [phone, setPhone] = useState('');
  const [category, setCategory] = useState<ContactCategory>('alternate');
  // When set, the same form edits this contact instead of adding a new one.
  const [editingId, setEditingId] = useState<string | null>(null);

  // Contact Notes editor
  const [notesOpen, setNotesOpen] = useState(false);
  const [noteMode, setNoteMode] = useState('');
  const [noteTime, setNoteTime] = useState('');
  const [noteText, setNoteText] = useState('');

  const current = cases[caseIndex];
  const contacts = current.contacts;

  const counts: Record<FilterKey, number> = {
    all: contacts.length,
    primary: contacts.filter(c => c.category === 'primary').length,
    alternate: contacts.filter(c => c.category === 'alternate').length,
    emergency: contacts.filter(c => c.category === 'emergency').length,
  };
  const visible = filter === 'all' ? contacts : contacts.filter(c => c.category === filter);

  const startEdit = (contact: FamilyContact) => {
    setEditingId(contact.id);
    setName(contact.name);
    setRelationship(contact.relationship);
    setPhone(contact.phone);
    setCategory(contact.category);
    setFormOpen(true);
  };

  const startNotes = () => {
    setNoteMode(current.notes.preferredMode);
    setNoteTime(current.notes.bestTime);
    setNoteText(current.notes.note);
    setNotesOpen(true);
  };

  const saveNotes = () => {
    updateNotes(current.id, { preferredMode: noteMode.trim(), bestTime: noteTime.trim(), note: noteText.trim() });
    setNotesOpen(false);
  };
  const open = (url: string) => Linking.openURL(url).catch(() => Alert.alert(t('Unable to open this file.')));

  const resetForm = () => {
    setEditingId(null);
    setName('');
    setRelationship('');
    setPhone('');
    setCategory('alternate');
  };

  const saveContact = () => {
    if (name.trim().length < 2) {
      Alert.alert(t('Name is required'), t('Please enter the contact name.'));
      return;
    }
    if (!isIndianMobile(phone)) {
      Alert.alert(t('Invalid Phone Number'), t('Please enter a valid 10-digit mobile number.'));
      return;
    }
    const details = {
      name: name.trim(),
      relationship: relationship.trim() || 'Family',
      phone: phone.trim(),
      category,
      mainCoordinator: category === 'primary',
    };
    if (editingId) {
      updateContact(current.id, editingId, details);
    } else {
      addContact(current.id, details);
    }
    setFormOpen(false);
    resetForm();
    setFilter('all');
  };

  const confirmRemove = (contact: FamilyContact) =>
    Alert.alert(t('Remove Contact'), `${contact.name}`, [
      { text: t('Cancel'), style: 'cancel' },
      { text: t('Remove'), style: 'destructive', onPress: () => removeContact(current.id, contact.id) },
    ]);

  const openMenu = (contact: FamilyContact) =>
    Alert.alert(contact.name, undefined, [
      { text: t('Edit Contact'), onPress: () => startEdit(contact) },
      { text: t('Remove Contact'), style: 'destructive', onPress: () => confirmRemove(contact) },
      { text: t('Cancel'), style: 'cancel' },
    ]);

  const renderContact = (contact: FamilyContact, index: number) => {
    const primary = contact.category === 'primary';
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
          compact ? styles.flex : { width: s(64) },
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
    const dots = (
      <TouchableOpacity
        hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
        onPress={() => openMenu(contact)}
        accessibilityRole="button"
        accessibilityLabel={t('More options')}
        style={styles.dots}
      >
        <DotsIcon size={s(30)} color={BODY} />
      </TouchableOpacity>
    );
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
              <Text allowFontScaling={false} numberOfLines={1} style={[styles.meta, styles.shrink, { fontSize: fs(20) }]}>
                {t(contact.relationship)}
              </Text>
              {primary ? (
                <View style={[styles.badge, { marginLeft: s(8), borderRadius: s(10), paddingHorizontal: s(8), paddingVertical: s(1) }]}>
                  <Text allowFontScaling={false} numberOfLines={1} style={[styles.badgeText, { fontSize: fs(15) }]}>
                    {t('Primary Contact')}
                  </Text>
                </View>
              ) : null}
            </View>
          </View>
          {!compact ? <View style={[styles.actionsRight, { columnGap: s(8), marginLeft: s(8) }]}>{buttons}</View> : null}
          {dots}
        </View>
        {compact ? <View style={[styles.actions, { marginTop: s(10), columnGap: s(8) }]}>{buttons}</View> : null}
      </View>
    );
  };

  return (
    <MainScreenFrame
      hideGreeting
      onBack={() => navigation.goBack()}
      title={t('Family Contacts')}
      subtitle={`${t('Contacts for Case')} ${current.caseNo}`}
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

        {/* Filter tabs */}
        <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginTop: s(14) }} contentContainerStyle={{ columnGap: s(8) }}>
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
                    height: s(64),
                    borderRadius: s(32),
                    paddingHorizontal: s(18),
                    backgroundColor: selected ? NAVY : '#F1F5FD',
                    borderColor: selected ? NAVY : '#D6E1F5',
                  },
                ]}
              >
                <FilterIcon filter={item.key} size={s(28)} color={color} />
                <Text allowFontScaling={false} numberOfLines={1} style={[styles.tabText, { fontSize: fs(21), color, marginLeft: s(8) }]}>
                  {t(item.label)} ({counts[item.key]})
                </Text>
              </TouchableOpacity>
            );
          })}
        </ScrollView>

        {/* Contacts */}
        {visible.length === 0 ? (
          <Text allowFontScaling={false} style={[styles.empty, { fontSize: fs(23), marginTop: s(30) }]}>
            {t('No contacts in this category.')}
          </Text>
        ) : (
          <View style={[styles.listCard, { borderRadius: s(16), marginTop: s(12) }]}>{visible.map(renderContact)}</View>
        )}

        {/* Add / share */}
        <View style={[styles.bottomRow, compact && styles.stackRow, { marginTop: s(16), columnGap: s(10), rowGap: s(10) }]}>
          <TouchableOpacity
            activeOpacity={0.85}
            onPress={() => setFormOpen(true)}
            accessibilityRole="button"
            style={[styles.outlineButton, { height: s(78), borderRadius: s(16) }]}
          >
            <PlusIcon size={s(32)} color={NAVY} />
            <Text allowFontScaling={false} numberOfLines={1} style={[styles.outlineText, { fontSize: fs(25), marginLeft: s(8) }]}>
              {t('Add Contact')}
            </Text>
          </TouchableOpacity>
        </View>

        {/* Contact notes */}
        <View style={{ marginTop: s(18) }}>
          <View style={[styles.notesHeader, { borderTopLeftRadius: s(16), borderTopRightRadius: s(16), paddingHorizontal: s(14), paddingVertical: s(12) }]}>
            <View style={styles.notesTitleRow}>
              <FileTextIcon size={s(34)} color={NAVY} />
              <Text allowFontScaling={false} style={[styles.notesTitle, { fontSize: fs(29), marginLeft: s(10) }]}>
                {t('Contact Notes')}
              </Text>
            </View>
            <TouchableOpacity onPress={startNotes} activeOpacity={0.8} style={styles.editRow} accessibilityRole="button">
              <PencilIcon size={s(24)} color={BLUE} />
              <Text allowFontScaling={false} style={[styles.editText, { fontSize: fs(21), marginLeft: s(6) }]}>
                {t('Edit')}
              </Text>
            </TouchableOpacity>
          </View>
          <View style={[styles.notesBody, { borderBottomLeftRadius: s(16), borderBottomRightRadius: s(16), paddingHorizontal: s(14) }]}>
            {[
              { key: 'mode', icon: <MessageIcon size={s(28)} color={NAVY} />, label: 'Preferred mode', value: current.notes.preferredMode },
              { key: 'time', icon: <ClockOutlineIcon size={s(28)} color={NAVY} />, label: 'Best time to contact', value: current.notes.bestTime },
              { key: 'note', icon: <FileTextIcon size={s(28)} color={NAVY} />, label: 'Additional note', value: current.notes.note },
            ].map((row, index) => (
              <View key={row.key} style={[styles.noteRow, { paddingVertical: s(12) }, index > 0 && styles.noteDivider]}>
                {row.icon}
                <Text allowFontScaling={false} style={[styles.noteText, { fontSize: fs(21), marginLeft: s(12) }]}>
                  <Text style={styles.noteLabel}>{t(row.label)}: </Text>
                  {t(row.value)}
                </Text>
              </View>
            ))}
          </View>
        </View>
      </View>

      {/* Add Contact form */}
      <Modal visible={formOpen} transparent animationType="slide" onRequestClose={() => setFormOpen(false)}>
        <KeyboardAvoidingView style={styles.modalRoot} behavior="padding">
          <TouchableOpacity style={styles.backdrop} activeOpacity={1} onPress={() => setFormOpen(false)} />
          <View style={[styles.sheet, { borderTopLeftRadius: s(24), borderTopRightRadius: s(24), padding: s(20), paddingBottom: Math.max(insets.bottom, s(20)) }]}>
            <Text allowFontScaling={false} style={[styles.sheetTitle, { fontSize: fs(30) }]}>
              {t(editingId ? 'Edit Contact' : 'Add Contact')}
            </Text>
            <ScrollView keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false}>
              {[
                { key: 'name', label: 'Full Name', value: name, set: setName, placeholder: 'e.g. Mr. Rahul Verma', type: 'default' as const, max: 60 },
                { key: 'rel', label: 'Relationship', value: relationship, set: setRelationship, placeholder: 'e.g. Brother', type: 'default' as const, max: 30 },
                { key: 'phone', label: 'Mobile Number', value: phone, set: (v: string) => setPhone(sanitizeIndianMobile(v)), placeholder: '10-digit number', type: 'phone-pad' as const, max: 10 },
              ].map(field => (
                <View key={field.key} style={{ marginTop: s(14) }}>
                  <Text allowFontScaling={false} style={[styles.fieldLabel, { fontSize: fs(21) }]}>
                    {t(field.label)}
                  </Text>
                  <View style={field.key === 'phone' ? styles.phoneRow : undefined}>
                    {field.key === 'phone' ? (
                      <Text allowFontScaling={false} style={[styles.fieldLabel, { fontSize: fs(23), marginRight: s(10) }]}>
                        {COUNTRY_CODE}
                      </Text>
                    ) : null}
                    <TextInput
                      allowFontScaling={false}
                      value={field.value}
                      onChangeText={field.set}
                      placeholder={field.placeholder}
                      placeholderTextColor="#9AA6B8"
                      keyboardType={field.type}
                      maxLength={field.max}
                      style={[styles.input, field.key === 'phone' && { flex: 1 }, { height: s(64), borderRadius: s(12), paddingHorizontal: s(14), fontSize: fs(23), marginTop: s(6) }]}
                    />
                  </View>
                </View>
              ))}

              <Text allowFontScaling={false} style={[styles.fieldLabel, { fontSize: fs(21), marginTop: s(14) }]}>
                {t('Contact Type')}
              </Text>
              <View style={[styles.chips, { columnGap: s(8), marginTop: s(6) }]}>
                {CATEGORY_OPTIONS.map(option => {
                  const selected = category === option.key;
                  return (
                    <TouchableOpacity
                      key={option.key}
                      activeOpacity={0.85}
                      onPress={() => setCategory(option.key)}
                      accessibilityRole="button"
                      accessibilityState={{ selected }}
                      style={[
                        styles.chip,
                        { height: s(56), borderRadius: s(28), backgroundColor: selected ? NAVY : '#F1F5FD', borderColor: selected ? NAVY : '#D6E1F5' },
                      ]}
                    >
                      <Text allowFontScaling={false} style={[styles.chipText, { fontSize: fs(20), color: selected ? '#FFFFFF' : NAVY }]}>
                        {t(option.label)}
                      </Text>
                    </TouchableOpacity>
                  );
                })}
              </View>

              <View style={[styles.formButtons, { marginTop: s(22), columnGap: s(10) }]}>
                <TouchableOpacity
                  activeOpacity={0.85}
                  onPress={() => {
                    setFormOpen(false);
                    resetForm();
                  }}
                  accessibilityRole="button"
                  style={[styles.outlineButton, { height: s(64), borderRadius: s(14) }]}
                >
                  <Text allowFontScaling={false} style={[styles.outlineText, { fontSize: fs(23) }]}>
                    {t('Cancel')}
                  </Text>
                </TouchableOpacity>
                <TouchableOpacity
                  activeOpacity={0.85}
                  onPress={saveContact}
                  accessibilityRole="button"
                  style={[styles.solidButton, { height: s(64), borderRadius: s(14) }]}
                >
                  <Text allowFontScaling={false} style={[styles.solidText, { fontSize: fs(23) }]}>
                    {t('Save Contact')}
                  </Text>
                </TouchableOpacity>
              </View>
            </ScrollView>
          </View>
        </KeyboardAvoidingView>
      </Modal>

      {/* Contact Notes editor */}
      <Modal visible={notesOpen} transparent animationType="slide" onRequestClose={() => setNotesOpen(false)}>
        <KeyboardAvoidingView style={styles.modalRoot} behavior="padding">
          <TouchableOpacity style={styles.backdrop} activeOpacity={1} onPress={() => setNotesOpen(false)} />
          <View style={[styles.sheet, { borderTopLeftRadius: s(24), borderTopRightRadius: s(24), padding: s(20), paddingBottom: Math.max(insets.bottom, s(20)) }]}>
            <Text allowFontScaling={false} style={[styles.sheetTitle, { fontSize: fs(30) }]}>
              {t('Contact Notes')}
            </Text>
            <ScrollView keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false}>
              {[
                { key: 'mode', label: 'Preferred mode', value: noteMode, set: setNoteMode, lines: 1 },
                { key: 'time', label: 'Best time to contact', value: noteTime, set: setNoteTime, lines: 1 },
                { key: 'note', label: 'Additional note', value: noteText, set: setNoteText, lines: 3 },
              ].map(field => (
                <View key={field.key} style={{ marginTop: s(14) }}>
                  <Text allowFontScaling={false} style={[styles.fieldLabel, { fontSize: fs(21) }]}>
                    {t(field.label)}
                  </Text>
                  <TextInput
                    allowFontScaling={false}
                    value={field.value}
                    onChangeText={field.set}
                    multiline={field.lines > 1}
                    maxLength={field.lines > 1 ? 200 : 60}
                    textAlignVertical={field.lines > 1 ? 'top' : 'center'}
                    style={[styles.input, { minHeight: s(field.lines > 1 ? 120 : 64), borderRadius: s(12), paddingHorizontal: s(14), paddingTop: s(field.lines > 1 ? 12 : 0), fontSize: fs(23), marginTop: s(6) }]}
                  />
                </View>
              ))}
              <View style={[styles.formButtons, { marginTop: s(22), columnGap: s(10) }]}>
                <TouchableOpacity activeOpacity={0.85} onPress={() => setNotesOpen(false)} accessibilityRole="button" style={[styles.outlineButton, { height: s(64), borderRadius: s(14) }]}>
                  <Text allowFontScaling={false} style={[styles.outlineText, { fontSize: fs(23) }]}>
                    {t('Cancel')}
                  </Text>
                </TouchableOpacity>
                <TouchableOpacity activeOpacity={0.85} onPress={saveNotes} accessibilityRole="button" style={[styles.solidButton, { height: s(64), borderRadius: s(14) }]}>
                  <Text allowFontScaling={false} style={[styles.solidText, { fontSize: fs(23) }]}>
                    {t('Save')}
                  </Text>
                </TouchableOpacity>
              </View>
            </ScrollView>
          </View>
        </KeyboardAvoidingView>
      </Modal>
    </MainScreenFrame>
  );
};

const styles = StyleSheet.create({
  flex: { flex: 1 },
  content: { width: '100%', maxWidth: MAX_CONTENT_WIDTH, alignSelf: 'center' },
  tab: { flexDirection: 'row', alignItems: 'center', borderWidth: 1 },
  tabText: { fontFamily: typography.fonts.semibold },
  empty: { fontFamily: typography.fonts.medium, color: BODY, textAlign: 'center' },
  card: {
    borderWidth: 1,
    borderColor: '#E1E8F4',
    backgroundColor: '#FFFFFF',
    shadowColor: '#0B2A5B',
    shadowOpacity: 0.06,
    shadowRadius: 6,
    shadowOffset: { width: 0, height: 2 },
    elevation: 2,
  },
  listCard: { borderWidth: 1, borderColor: '#E1E8F4', backgroundColor: '#FFFFFF', overflow: 'hidden', shadowColor: '#0B2A5B', shadowOpacity: 0.06, shadowRadius: 6, shadowOffset: { width: 0, height: 2 }, elevation: 2 },
  rowDivider: { borderTopWidth: 1, borderTopColor: '#E8EEF8' },
  contactLine: { flexDirection: 'row', alignItems: 'center' },
  actionsRight: { flexDirection: 'row', alignItems: 'center' },
  iconAction: { alignItems: 'center', justifyContent: 'center', flexDirection: 'row' },
  shrink: { flexShrink: 1 },
  cardPrimary: { backgroundColor: '#FFF8E8', borderColor: '#F2DDB0' },
  cardTop: { flexDirection: 'row', alignItems: 'center' },
  avatar: { alignItems: 'center', justifyContent: 'center' },
  initials: { fontFamily: typography.fonts.bold },
  nameRow: { flexDirection: 'row', alignItems: 'center' },
  name: { fontFamily: typography.fonts.bold, color: NAVY, flexShrink: 1 },
  badge: { backgroundColor: '#FFE6B3' },
  badgeText: { fontFamily: typography.fonts.medium, color: '#B26A00' },
  meta: { fontFamily: typography.fonts.regular, color: BODY },
  phoneRow: { flexDirection: 'row', alignItems: 'center' },
  phone: { fontFamily: typography.fonts.semibold, color: NAVY, flexShrink: 1 },
  divider: { width: 1, backgroundColor: '#E1E8F4' },
  actions: { flexDirection: 'row', alignItems: 'stretch' },
  action: { alignItems: 'center', justifyContent: 'center', backgroundColor: '#EAF0FB', borderWidth: 1, borderColor: '#D6E1F5' },
  actionText: { fontFamily: typography.fonts.medium, color: NAVY },
  dots: { alignItems: 'center', justifyContent: 'center', paddingHorizontal: 4 },
  bottomRow: { flexDirection: 'row' },
  stackRow: { flexDirection: 'column' },
  outlineButton: { flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', borderWidth: 1.5, borderColor: NAVY, backgroundColor: '#FFFFFF' },
  outlineText: { fontFamily: typography.fonts.bold, color: NAVY },
  solidButton: { flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', backgroundColor: NAVY },
  solidText: { fontFamily: typography.fonts.bold, color: '#FFFFFF', flexShrink: 1 },
  notesHeader: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', backgroundColor: '#EAF0FB' },
  notesTitleRow: { flexDirection: 'row', alignItems: 'center' },
  notesTitle: { fontFamily: typography.fonts.bold, color: NAVY },
  editRow: { flexDirection: 'row', alignItems: 'center' },
  editText: { fontFamily: typography.fonts.medium, color: BLUE },
  notesBody: { borderWidth: 1, borderTopWidth: 0, borderColor: '#E1E8F4', backgroundColor: '#FFFFFF' },
  noteRow: { flexDirection: 'row', alignItems: 'flex-start' },
  noteDivider: { borderTopWidth: 1, borderTopColor: '#E8EEF8' },
  noteText: { flex: 1, fontFamily: typography.fonts.regular, color: BODY },
  noteLabel: { fontFamily: typography.fonts.bold, color: NAVY },
  modalRoot: { flex: 1, justifyContent: 'flex-end' },
  backdrop: { ...StyleSheet.absoluteFill, backgroundColor: 'rgba(8,40,85,0.45)' },
  sheet: { backgroundColor: '#FFFFFF', maxHeight: '88%' },
  sheetTitle: { fontFamily: typography.fonts.bold, color: NAVY },
  fieldLabel: { fontFamily: typography.fonts.medium, color: BODY },
  input: { borderWidth: 1, borderColor: '#D6E1F5', backgroundColor: '#F7F9FE', color: NAVY, fontFamily: typography.fonts.regular },
  chips: { flexDirection: 'row' },
  chip: { flex: 1, alignItems: 'center', justifyContent: 'center', borderWidth: 1 },
  chipText: { fontFamily: typography.fonts.semibold },
  formButtons: { flexDirection: 'row' },
});
