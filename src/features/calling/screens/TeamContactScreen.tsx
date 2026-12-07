import React, { useEffect, useState } from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { useNavigation, useRoute } from '@react-navigation/native';
import { MainScreenFrame } from '../../../components/layout/MainScreenFrame';
import { NavigationProp, ScreenRouteProp } from '../../../navigation/types';
import { useDesignScale } from '../../../theme/responsive';
import { typography } from '../../../theme/typography';
import { useT } from '../../../i18n';
import { ArrowInIcon, ArrowOutIcon, MissedCallIcon } from '../../family/FamilyIcons';
import { BuildingIcon, PhoneIcon } from '../../profile/ProfileIcons';
import { MessageIcon } from '../../tasks/components/TaskIcons';
import { HandsetIcon } from '../CallIcons';
import { RoleChip, SmallAvatar } from '../components/PersonBadge';
import { CallRecord, STATUS_LABEL, dayLabelOf, durationLabel, fetchCallsWith, timeOf, typeLabel } from '../callData';

const NAVY = '#082855';
const BODY = '#3C4F6B';
const BLUE = '#1E56A0';
const GREEN = '#1B7F3B';
const RED = '#D32F2F';
const MAX_CONTENT_WIDTH = 720;

/** A staff member's or volunteer's card: who they are, Audio Call, Message, and the calls with them */
export const TeamContactScreen: React.FC = () => {
  const navigation = useNavigation<NavigationProp<'TeamContact'>>();
  const { params } = useRoute<ScreenRouteProp<'TeamContact'>>();
  const { person } = params;
  const { s, fst: fs } = useDesignScale();
  const { t } = useT();
  const [calls, setCalls] = useState<CallRecord[]>([]);
  // The calls with this person, from the server (again on every visit: after a call it is there)
  useEffect(
    () =>
      navigation.addListener('focus', () => {
        fetchCallsWith(person.id)
          .then(setCalls)
          .catch(() => {});
      }),
    [navigation, person.id],
  );
  const canMessage = Boolean(person.id);
  const role = t(person.role === 'volunteer' ? 'Volunteer' : 'Staff');

  const details = [
    person.designation && person.designation !== 'Volunteer' ? { icon: <BuildingIcon size={s(30)} color={BLUE} />, text: person.designation } : null,
    person.department ? { icon: <BuildingIcon size={s(30)} color={BLUE} />, text: person.department } : null,
    person.phone ? { icon: <PhoneIcon size={s(30)} color={BLUE} />, text: `+91 ${person.phone}` } : null,
  ].filter(Boolean) as Array<{ icon: React.ReactNode; text: string }>;

  return (
    <MainScreenFrame hideGreeting onBack={() => navigation.goBack()} title={t('Contact')} subtitle={role} active="home">
      <View style={styles.content}>
        {/* Who */}
        <View style={[styles.card, styles.center, { padding: s(26), borderRadius: s(24) }]}>
          <SmallAvatar person={person} size={s(170)} />
          <Text allowFontScaling={false} numberOfLines={2} style={[styles.name, { fontSize: fs(38), marginTop: s(14) }]}>
            {person.name}
          </Text>
          <View style={{ marginTop: s(8) }}>
            <RoleChip role={person.role} label={role} fontSize={fs(19)} radius={s(8)} />
          </View>

          {details.length > 0 && (
            <View style={[styles.details, { marginTop: s(18), paddingTop: s(14) }]}>
              {details.map(item => (
                <View key={item.text} style={[styles.row, { marginTop: s(6) }]}>
                  {item.icon}
                  <Text allowFontScaling={false} numberOfLines={1} style={[styles.detail, { fontSize: fs(23), marginLeft: s(12) }]}>
                    {item.text}
                  </Text>
                </View>
              ))}
            </View>
          )}

          {/* Actions */}
          <View style={[styles.row, styles.stretch, { marginTop: s(22), columnGap: s(14) }]}>
            <TouchableOpacity
              activeOpacity={0.85}
              onPress={() => navigation.navigate('TeamCall', { person, direction: 'outgoing' })}
              accessibilityRole="button"
              accessibilityLabel={`${t('Audio Call')} ${person.name}`}
              style={[styles.action, styles.callAction, { height: s(84), borderRadius: s(18) }]}
            >
              <HandsetIcon size={s(30)} />
              <Text allowFontScaling={false} numberOfLines={1} style={[styles.actionText, { fontSize: fs(25), marginLeft: s(10) }]}>
                {t('Audio Call')}
              </Text>
            </TouchableOpacity>
            <TouchableOpacity
              activeOpacity={0.85}
              disabled={!canMessage}
              onPress={() => navigation.navigate('Conversation', { userId: person.id })}
              accessibilityRole="button"
              accessibilityLabel={`${t('Message')} ${person.name}`}
              style={[styles.action, styles.messageAction, !canMessage && styles.dimmed, { height: s(84), borderRadius: s(18) }]}
            >
              <MessageIcon size={s(30)} color={NAVY} />
              <Text allowFontScaling={false} numberOfLines={1} style={[styles.actionText, { fontSize: fs(25), marginLeft: s(10), color: NAVY }]}>
                {t('Message')}
              </Text>
            </TouchableOpacity>
          </View>
        </View>

        {/* Calls with this person */}
        <Text allowFontScaling={false} style={[styles.section, { fontSize: fs(25), marginTop: s(26) }]}>
          {t('Recent Calls')}
        </Text>
        {calls.length === 0 ? (
          <Text allowFontScaling={false} style={[styles.empty, { fontSize: fs(22), marginTop: s(12) }]}>
            {t('No calls with this person yet.')}
          </Text>
        ) : (
          <View style={[styles.card, { marginTop: s(10), borderRadius: s(20), paddingHorizontal: s(18) }]}>
            {calls.map((call, index) => {
              const missed = call.status === 'missed';
              const color = missed ? RED : call.direction === 'incoming' ? BLUE : GREEN;
              const duration = durationLabel(call.durationSec, t('min'), t('sec'));
              return (
                <View key={call.id} style={[styles.row, { paddingVertical: s(14) }, index > 0 && styles.divider]}>
                  {missed ? <MissedCallIcon size={s(28)} color={color} /> : call.direction === 'incoming' ? <ArrowInIcon size={s(28)} color={color} /> : <ArrowOutIcon size={s(28)} color={color} />}
                  <View style={[styles.flex, { marginLeft: s(12) }]}>
                    <Text allowFontScaling={false} numberOfLines={1} style={[styles.callType, { fontSize: fs(23) }, missed && { color: RED }]}>
                      {t(typeLabel(call))}
                    </Text>
                    <Text allowFontScaling={false} numberOfLines={1} style={[styles.callMeta, { fontSize: fs(20) }]}>
                      {t(dayLabelOf(call.at))}, {timeOf(call.at)}
                      {duration ? `  •  ${duration}` : ''}
                    </Text>
                  </View>
                  <Text allowFontScaling={false} style={[styles.callStatus, { fontSize: fs(19) }, missed && { color: RED }]}>
                    {t(STATUS_LABEL[call.status])}
                  </Text>
                </View>
              );
            })}
          </View>
        )}
        <View style={{ height: s(40) }} />
      </View>
    </MainScreenFrame>
  );
};

const styles = StyleSheet.create({
  flex: { flex: 1 },
  content: { width: '100%', maxWidth: MAX_CONTENT_WIDTH, alignSelf: 'center' },
  center: { alignItems: 'center' },
  stretch: { alignSelf: 'stretch' },
  dimmed: { opacity: 0.5 },
  row: { flexDirection: 'row', alignItems: 'center' },
  card: {
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#DDE5F2',
    shadowColor: '#0B2A5B',
    shadowOpacity: 0.08,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 3 },
    elevation: 2,
  },
  name: { fontFamily: typography.fonts.bold, color: NAVY, textAlign: 'center' },
  details: { alignSelf: 'stretch', borderTopWidth: 1, borderTopColor: '#E6ECF5' },
  detail: { fontFamily: typography.fonts.regular, color: BODY, flexShrink: 1 },
  action: { flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center' },
  callAction: { backgroundColor: '#22A45D' },
  messageAction: { backgroundColor: '#EAF0FB', borderWidth: 1, borderColor: '#D6E1F5' },
  actionText: { fontFamily: typography.fonts.bold, color: '#FFFFFF' },
  section: { fontFamily: typography.fonts.semibold, color: NAVY },
  empty: { fontFamily: typography.fonts.regular, color: BODY },
  divider: { borderTopWidth: 1, borderTopColor: '#EEF2F8' },
  callType: { fontFamily: typography.fonts.semibold, color: NAVY },
  callMeta: { fontFamily: typography.fonts.regular, color: '#5B6B84' },
  callStatus: { fontFamily: typography.fonts.semibold, color: BODY, marginLeft: 8 },
});
