import React, { useCallback, useMemo, useState } from 'react';
import { ActivityIndicator, StyleSheet, Text, TextInput, TouchableOpacity, View } from 'react-native';
import { useFocusEffect, useNavigation } from '@react-navigation/native';
import { MainScreenFrame } from '../../../components/layout/MainScreenFrame';
import { NavigationProp } from '../../../navigation/types';
import { useDesignScale } from '../../../theme/responsive';
import { useT } from '../../../i18n';
import { typography } from '../../../theme/typography';
import { MessageIcon, SearchIcon } from '../../tasks/components/TaskIcons';
import { initialsOf } from '../data';
import { TeamRole, refreshContacts, useTeamContacts } from '../../messages/teamChat';
import { ROLE_TINT } from '../../messages/components/ContactPicker';
import { HandsetIcon } from '../../calling/CallIcons';

const NAVY = '#082855';
const BODY = '#3C4F6B';
const BLUE = '#1E56A0';

/** Content stays this wide (dp) on tablets and is centred. */
const MAX_CONTENT_WIDTH = 720;

type RoleTab = 'all' | TeamRole;

const TABS: Array<{ key: RoleTab; label: string }> = [
  { key: 'all', label: 'All' },
  { key: 'staff', label: 'Staff' },
  { key: 'volunteer', label: 'Volunteers' },
];

/** Volunteer Support → Contacts: every staff member and volunteer, people on my cases first. */
export const FamilyContactsScreen: React.FC = () => {
  const navigation = useNavigation<NavigationProp<'FamilyContacts'>>();
  const { s, fst: fs } = useDesignScale();
  const { t } = useT();
  const contacts = useTeamContacts();
  const [query, setQuery] = useState('');
  const [tab, setTab] = useState<RoleTab>('all');
  const [loading, setLoading] = useState(false);

  useFocusEffect(
    useCallback(() => {
      setLoading(true);
      refreshContacts()
        .catch(() => {})
        .finally(() => setLoading(false));
    }, []),
  );

  const counts: Record<RoleTab, number> = {
    all: contacts.length,
    staff: contacts.filter(p => p.role === 'staff').length,
    volunteer: contacts.filter(p => p.role === 'volunteer').length,
  };

  const list = useMemo(() => {
    const needle = query.trim().toLowerCase();
    return contacts
      .filter(person => tab === 'all' || person.role === tab)
      .filter(person => !needle || `${person.name} ${person.designation} ${person.department} ${person.phone}`.toLowerCase().includes(needle))
      .sort((a, b) => Number(Boolean(b.onMyCase)) - Number(Boolean(a.onMyCase)) || a.name.localeCompare(b.name));
  }, [contacts, query, tab]);

  return (
    <MainScreenFrame
      hideGreeting
      onBack={() => navigation.goBack()}
      title={t('Contacts')}
      subtitle={t('Staff & volunteers')}
      active="home"
    >
      <View style={styles.content}>
        <View style={[styles.search, { height: s(66), borderRadius: s(33), paddingHorizontal: s(20) }]}>
          <SearchIcon size={s(30)} color={BODY} />
          <TextInput
            value={query}
            onChangeText={setQuery}
            placeholder={t('Search by name')}
            placeholderTextColor="#7C8CA6"
            allowFontScaling={false}
            returnKeyType="search"
            style={[styles.searchInput, { fontSize: fs(22), marginLeft: s(12) }]}
          />
        </View>

        <View style={[styles.tabs, { marginTop: s(12), columnGap: s(8) }]}>
          {TABS.map(item => {
            const selected = tab === item.key;
            return (
              <TouchableOpacity
                key={item.key}
                activeOpacity={0.85}
                onPress={() => setTab(item.key)}
                accessibilityRole="button"
                accessibilityState={{ selected }}
                style={[styles.tab, { height: s(58), borderRadius: s(29) }, selected && styles.tabOn]}
              >
                <Text allowFontScaling={false} numberOfLines={1} style={[styles.tabText, { fontSize: fs(21) }, selected && styles.tabTextOn]}>
                  {t(item.label)} ({counts[item.key]})
                </Text>
              </TouchableOpacity>
            );
          })}
        </View>

        {loading && contacts.length === 0 ? <ActivityIndicator style={{ marginTop: s(30) }} color={NAVY} /> : null}
        {!loading && list.length === 0 ? (
          <Text allowFontScaling={false} style={[styles.empty, { fontSize: fs(22), marginTop: s(30) }]}>
            {t('No contacts found.')}
          </Text>
        ) : null}

        {list.length > 0 ? (
          <View style={[styles.card, { borderRadius: s(16), marginTop: s(14) }]}>
            {list.map((person, index) => {
              const tint = ROLE_TINT[person.role];
              return (
                <View key={person.id} style={[styles.row, index > 0 && styles.divider, { paddingVertical: s(12), paddingHorizontal: s(14) }]}>
                  <TouchableOpacity
                    activeOpacity={0.8}
                    onPress={() => navigation.navigate('TeamContact', { person })}
                    accessibilityRole="button"
                    accessibilityLabel={person.name}
                    style={[styles.row, styles.flex]}
                  >
                  <View style={[styles.avatar, { width: s(68), height: s(68), borderRadius: s(34), backgroundColor: tint.bg }]}>
                    <Text allowFontScaling={false} style={[styles.initials, { fontSize: fs(25), color: tint.color }]}>
                      {initialsOf(person.name)}
                    </Text>
                  </View>
                  <View style={[styles.flex, { marginLeft: s(12) }]}>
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
                  </TouchableOpacity>
                  <TouchableOpacity
                    activeOpacity={0.8}
                    onPress={() => navigation.navigate('TeamCall', { person, direction: 'outgoing' })}
                    accessibilityRole="button"
                    accessibilityLabel={`${t('Audio Call')} ${person.name}`}
                    style={[styles.action, styles.callAction, { width: s(64), height: s(64), borderRadius: s(32), marginLeft: s(8) }]}
                  >
                    <HandsetIcon size={s(30)} />
                  </TouchableOpacity>
                  <TouchableOpacity
                    activeOpacity={0.8}
                    onPress={() => navigation.navigate('Conversation', { userId: person.id })}
                    accessibilityRole="button"
                    accessibilityLabel={`${t('Message')} ${person.name}`}
                    style={[styles.action, { width: s(64), height: s(64), borderRadius: s(32), marginLeft: s(8) }]}
                  >
                    <MessageIcon size={s(34)} color={BLUE} />
                  </TouchableOpacity>
                </View>
              );
            })}
          </View>
        ) : null}
      </View>
    </MainScreenFrame>
  );
};

const styles = StyleSheet.create({
  flex: { flex: 1 },
  content: { width: '100%', maxWidth: MAX_CONTENT_WIDTH, alignSelf: 'center' },
  search: { flexDirection: 'row', alignItems: 'center', backgroundColor: '#FFFFFF', borderWidth: 1, borderColor: '#D6E1F5' },
  searchInput: { flex: 1, fontFamily: typography.fonts.regular, color: NAVY, paddingVertical: 0 },
  tabs: { flexDirection: 'row' },
  tab: { flex: 1, alignItems: 'center', justifyContent: 'center', borderWidth: 1, borderColor: '#C9D4E6', backgroundColor: '#FFFFFF', paddingHorizontal: 4 },
  tabOn: { backgroundColor: NAVY, borderColor: NAVY },
  tabText: { fontFamily: typography.fonts.semibold, color: BODY },
  tabTextOn: { color: '#FFFFFF' },
  empty: { fontFamily: typography.fonts.medium, color: BODY, textAlign: 'center' },
  card: { backgroundColor: '#FFFFFF', borderWidth: 1, borderColor: '#E1E8F4', overflow: 'hidden' },
  row: { flexDirection: 'row', alignItems: 'center' },
  divider: { borderTopWidth: 1, borderTopColor: '#E8EEF7' },
  avatar: { alignItems: 'center', justifyContent: 'center' },
  initials: { fontFamily: typography.fonts.bold },
  name: { fontFamily: typography.fonts.bold, color: NAVY },
  metaRow: { flexDirection: 'row', alignItems: 'center', marginTop: 2 },
  badge: { paddingVertical: 1 },
  badgeText: { fontFamily: typography.fonts.semibold },
  meta: { fontFamily: typography.fonts.regular, color: BODY },
  action: { alignItems: 'center', justifyContent: 'center', backgroundColor: '#EAF0FB' },
  callAction: { backgroundColor: '#22A45D' },
});
