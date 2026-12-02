import React, { useEffect, useMemo, useState } from 'react';
import { ActivityIndicator, Modal, ScrollView, StyleSheet, Text, TextInput, TouchableOpacity, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useDesignScale } from '../../../theme/responsive';
import { useT } from '../../../i18n';
import { typography } from '../../../theme/typography';
import { ChevronLeftIcon, SearchIcon } from '../../tasks/components/TaskIcons';
import { CheckIcon } from '../../family/FamilyIcons';
import { initialsOf } from '../../family/data';
import { TeamPerson, TeamRole, refreshContacts, useTeamContacts } from '../teamChat';

const NAVY = '#082855';
const BODY = '#3C4F6B';
const BLUE = '#1E56A0';
const GREEN = '#1B7F3B';

type RoleTab = 'all' | TeamRole;

const TABS: Array<{ key: RoleTab; label: string }> = [
  { key: 'all', label: 'All' },
  { key: 'staff', label: 'Staff' },
  { key: 'volunteer', label: 'Volunteers' },
];

export const ROLE_TINT: Record<TeamRole, { bg: string; color: string }> = {
  staff: { bg: '#DDE8FA', color: BLUE },
  volunteer: { bg: '#DDF1E2', color: GREEN },
};

interface Props {
  visible: boolean;
  title: string;
  /** Several people (sharing) or one (new chat: picking someone opens the chat at once). */
  multiple?: boolean;
  /** Label of the confirm button when `multiple`, e.g. "Share". */
  confirmLabel?: string;
  onClose: () => void;
  onDone: (people: TeamPerson[]) => void;
}

/**
 * Staff and volunteers to chat with or share to, like a phone's contact list: search, All / Staff /
 * Volunteers, people on my cases first, and tick several when sharing.
 */
export const ContactPicker: React.FC<Props> = ({ visible, title, multiple, confirmLabel, onClose, onDone }) => {
  const { s, fst: fs } = useDesignScale();
  const { t } = useT();
  const insets = useSafeAreaInsets();
  const contacts = useTeamContacts();
  const [query, setQuery] = useState('');
  const [tab, setTab] = useState<RoleTab>('all');
  const [picked, setPicked] = useState<string[]>([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (!visible) {
      return;
    }
    setQuery('');
    setTab('all');
    setPicked([]);
    setLoading(true);
    refreshContacts()
      .catch(() => {})
      .finally(() => setLoading(false));
  }, [visible]);

  const list = useMemo(() => {
    const needle = query.trim().toLowerCase();
    return contacts
      .filter(person => tab === 'all' || person.role === tab)
      .filter(person => !needle || `${person.name} ${person.designation} ${person.department} ${person.phone}`.toLowerCase().includes(needle))
      .sort((a, b) => Number(Boolean(b.onMyCase)) - Number(Boolean(a.onMyCase)) || a.name.localeCompare(b.name));
  }, [contacts, query, tab]);

  const toggle = (person: TeamPerson) => {
    if (!multiple) {
      onDone([person]);
      return;
    }
    setPicked(ids => (ids.includes(person.id) ? ids.filter(id => id !== person.id) : [...ids, person.id]));
  };

  const confirm = () => onDone(contacts.filter(person => picked.includes(person.id)));

  return (
    <Modal visible={visible} animationType="slide" onRequestClose={onClose}>
      <View style={[styles.root, { paddingTop: insets.top }]}>
        <View style={[styles.bar, { height: s(88), paddingHorizontal: s(10) }]}>
          <TouchableOpacity
            onPress={onClose}
            accessibilityRole="button"
            accessibilityLabel={t('Back')}
            style={{ width: s(64), height: s(64), alignItems: 'center', justifyContent: 'center' }}
          >
            <ChevronLeftIcon size={s(38)} />
          </TouchableOpacity>
          <Text allowFontScaling={false} numberOfLines={1} style={[styles.title, { fontSize: fs(30), marginLeft: s(6) }]}>
            {title}
          </Text>
        </View>

        <View style={[styles.search, { height: s(66), borderRadius: s(33), marginHorizontal: s(16), paddingHorizontal: s(20) }]}>
          <SearchIcon size={s(30)} color={BODY} />
          <TextInput
            value={query}
            onChangeText={setQuery}
            placeholder={t('Search by name')}
            placeholderTextColor="#8A99B3"
            allowFontScaling={false}
            style={[styles.searchInput, { fontSize: fs(22), marginLeft: s(12) }]}
          />
        </View>

        <View style={[styles.tabs, { marginHorizontal: s(16), marginTop: s(12), columnGap: s(8) }]}>
          {TABS.map(item => {
            const selected = tab === item.key;
            return (
              <TouchableOpacity
                key={item.key}
                onPress={() => setTab(item.key)}
                accessibilityRole="button"
                accessibilityState={{ selected }}
                style={[styles.tab, { height: s(56), borderRadius: s(28) }, selected && styles.tabOn]}
              >
                <Text allowFontScaling={false} numberOfLines={1} style={[styles.tabText, { fontSize: fs(21) }, selected && styles.tabTextOn]}>
                  {t(item.label)}
                </Text>
              </TouchableOpacity>
            );
          })}
        </View>

        <ScrollView style={styles.flex} contentContainerStyle={{ paddingHorizontal: s(16), paddingBottom: s(120) }} keyboardShouldPersistTaps="handled">
          {loading && contacts.length === 0 ? <ActivityIndicator style={{ marginTop: s(30) }} color={NAVY} /> : null}
          {!loading && list.length === 0 ? (
            <Text allowFontScaling={false} style={[styles.empty, { fontSize: fs(22), marginTop: s(30) }]}>
              {t('No contacts found.')}
            </Text>
          ) : null}
          {list.map((person, index) => {
            const on = picked.includes(person.id);
            const tint = ROLE_TINT[person.role];
            return (
              <TouchableOpacity
                key={person.id}
                activeOpacity={0.85}
                onPress={() => toggle(person)}
                accessibilityRole={multiple ? 'checkbox' : 'button'}
                accessibilityState={multiple ? { checked: on } : undefined}
                style={[styles.row, index > 0 && styles.divider, { paddingVertical: s(12) }]}
              >
                <View style={[styles.avatar, { width: s(72), height: s(72), borderRadius: s(36), backgroundColor: tint.bg }]}>
                  <Text allowFontScaling={false} style={[styles.initials, { fontSize: fs(25), color: tint.color }]}>
                    {initialsOf(person.name)}
                  </Text>
                </View>
                <View style={[styles.flex, { marginLeft: s(14) }]}>
                  <Text allowFontScaling={false} numberOfLines={1} style={[styles.name, { fontSize: fs(25) }]}>
                    {person.name}
                  </Text>
                  <View style={styles.metaRow}>
                    <View style={[styles.badge, { backgroundColor: tint.bg, borderRadius: s(10), paddingHorizontal: s(8), marginRight: s(8) }]}>
                      <Text allowFontScaling={false} style={[styles.badgeText, { fontSize: fs(16), color: tint.color }]}>
                        {t(person.role === 'staff' ? 'Staff' : 'Volunteer')}
                      </Text>
                    </View>
                    <Text allowFontScaling={false} numberOfLines={1} style={[styles.meta, { fontSize: fs(19), flexShrink: 1 }]}>
                      {person.onMyCase ? t('On your case') : person.designation || person.department}
                    </Text>
                  </View>
                </View>
                {multiple ? (
                  <View style={[styles.check, { width: s(44), height: s(44), borderRadius: s(22) }, on && styles.checkOn]}>
                    {on ? <CheckIcon size={s(28)} color="#FFFFFF" /> : null}
                  </View>
                ) : null}
              </TouchableOpacity>
            );
          })}
        </ScrollView>

        {multiple ? (
          <View style={[styles.footer, { paddingBottom: Math.max(insets.bottom, s(16)), paddingTop: s(12), paddingHorizontal: s(16) }]}>
            <TouchableOpacity
              disabled={picked.length === 0}
              onPress={confirm}
              accessibilityRole="button"
              style={[styles.confirm, { height: s(72), borderRadius: s(36) }, picked.length === 0 && styles.confirmOff]}
            >
              <Text allowFontScaling={false} style={[styles.confirmText, { fontSize: fs(25) }]}>
                {`${confirmLabel ?? t('Share')} (${picked.length})`}
              </Text>
            </TouchableOpacity>
          </View>
        ) : null}
      </View>
    </Modal>
  );
};

const styles = StyleSheet.create({
  flex: { flex: 1 },
  root: { flex: 1, backgroundColor: '#FFFFFF' },
  bar: { flexDirection: 'row', alignItems: 'center' },
  title: { fontFamily: typography.fonts.bold, color: NAVY, flex: 1 },
  search: { flexDirection: 'row', alignItems: 'center', backgroundColor: '#F1F5FD', borderWidth: 1, borderColor: '#D6E1F5' },
  searchInput: { flex: 1, fontFamily: typography.fonts.regular, color: NAVY, paddingVertical: 0 },
  tabs: { flexDirection: 'row' },
  tab: { flex: 1, alignItems: 'center', justifyContent: 'center', borderWidth: 1, borderColor: '#C9D4E6', backgroundColor: '#FFFFFF' },
  tabOn: { backgroundColor: NAVY, borderColor: NAVY },
  tabText: { fontFamily: typography.fonts.semibold, color: BODY },
  tabTextOn: { color: '#FFFFFF' },
  empty: { fontFamily: typography.fonts.medium, color: BODY, textAlign: 'center' },
  row: { flexDirection: 'row', alignItems: 'center' },
  divider: { borderTopWidth: 1, borderTopColor: '#E8EEF7' },
  avatar: { alignItems: 'center', justifyContent: 'center' },
  initials: { fontFamily: typography.fonts.bold },
  name: { fontFamily: typography.fonts.bold, color: NAVY },
  metaRow: { flexDirection: 'row', alignItems: 'center', marginTop: 2 },
  badge: { paddingVertical: 1 },
  badgeText: { fontFamily: typography.fonts.semibold },
  meta: { fontFamily: typography.fonts.regular, color: BODY },
  check: { alignItems: 'center', justifyContent: 'center', borderWidth: 2, borderColor: '#B8C6DD' },
  checkOn: { backgroundColor: GREEN, borderColor: GREEN },
  footer: { borderTopWidth: 1, borderTopColor: '#E8EEF7', backgroundColor: '#FFFFFF' },
  confirm: { alignItems: 'center', justifyContent: 'center', backgroundColor: NAVY },
  confirmOff: { opacity: 0.4 },
  confirmText: { fontFamily: typography.fonts.bold, color: '#FFFFFF' },
});
