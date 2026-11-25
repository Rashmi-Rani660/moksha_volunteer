import React, { useMemo, useState } from 'react';
import { Alert, Linking, StyleSheet, Text, TextInput, TouchableOpacity, View } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { MainScreenFrame } from '../../../components/layout/MainScreenFrame';
import { NavigationProp } from '../../../navigation/types';
import { useDesignScale } from '../../../theme/responsive';
import { useT } from '../../../i18n';
import { typography } from '../../../theme/typography';
import {
  CameraIcon,
  ChevronRightIcon,
  FileTextIcon,
  SearchIcon,
} from '../../tasks/components/TaskIcons';
import {
  ClipboardCheckIcon,
  GearIcon,
  MailIcon,
  PhoneIcon,
  ShieldCheckIcon,
  PersonIcon,
} from '../ProfileIcons';
import {
  ChatBubbleIcon,
  HeadsetIcon,
  PersonHeadsetIcon,
  RupeeCircleIcon,
  WhatsAppIcon,
} from '../HelpIcons';
import { FAQ_TOPICS, FaqKey, SUPPORT } from '../support';

const NAVY = '#082855';
const BLUE = '#1E56A0';
const BODY = '#3C4F6B';
const RED = '#D32F2F';

const FAQ_ICON: Record<FaqKey, { bg: string; icon: (size: number) => React.ReactNode }> = {
  general: { bg: '#FBEBC4', icon: size => <FileTextIcon size={size} color="#B8760A" /> },
  tasks: { bg: '#FBEBC4', icon: size => <ClipboardCheckIcon size={size} color="#B8760A" /> },
  media: { bg: '#E5E0FA', icon: size => <CameraIcon size={size} color="#5B3FC0" /> },
  documents: { bg: '#DDE8FA', icon: size => <FileTextIcon size={size} color={BLUE} /> },
  expenses: { bg: '#D7EFDD', icon: size => <RupeeCircleIcon size={size} color="#1B7F3B" /> },
  sathi: { bg: '#DDE8FA', icon: size => <PersonIcon size={size} color={BLUE} /> },
  app: { bg: '#E8EDF5', icon: size => <GearIcon size={size} color={NAVY} /> },
  privacy: { bg: '#E8EDF5', icon: size => <ShieldCheckIcon size={size} color={NAVY} /> },
};

export const HelpSupportScreen: React.FC = () => {
  const navigation = useNavigation<NavigationProp<'HelpSupport'>>();
  const { s, fst: fs } = useDesignScale();
  const { t } = useT();
  const [query, setQuery] = useState('');
  const [open, setOpen] = useState<FaqKey | null>(null);

  const topics = useMemo(() => {
    const needle = query.trim().toLowerCase();
    if (!needle) {
      return FAQ_TOPICS;
    }
    return FAQ_TOPICS.filter(topic =>
      [topic.title, topic.subtitle, ...topic.answers.flatMap(x => [x.q, x.a])].some(text =>
        `${text} ${t(text)}`.toLowerCase().includes(needle),
      ),
    );
  }, [query, t]);

  const openLink = (url: string) => {
    Linking.openURL(url).catch(() => Alert.alert(t('Unable to open link')));
  };

  // Opens the dialer to the manager's number after a confirmation. Nothing is "requested" in the app.
  const callManager = () => {
    Alert.alert(t('Talk to Manager'), t('Call the Central Office manager now?'), [
      { text: t('Cancel'), style: 'cancel' },
      { text: t('Call'), onPress: () => openLink(`tel:${SUPPORT.phoneDial}`) },
    ]);
  };

  const quickCards = [
    {
      key: 'call',
      title: 'Call Support',
      sub: '24x7 Helpline',
      bg: '#EEF8F0',
      border: '#D2EBD8',
      circle: '#D7EFDD',
      button: '#1B7F3B',
      label: SUPPORT.phone,
      icon: <PhoneIcon size={s(34)} color="#1B7F3B" />,
      buttonIcon: <PhoneIcon size={s(22)} color="#FFFFFF" />,
      onPress: () => openLink(`tel:${SUPPORT.phoneDial}`),
    },
    {
      key: 'whatsapp',
      title: 'WhatsApp',
      sub: 'Chat with us',
      bg: '#EEF8F0',
      border: '#D2EBD8',
      circle: '#D7EFDD',
      button: '#1B7F3B',
      label: 'Open WhatsApp',
      icon: <WhatsAppIcon size={s(36)} color="#1B7F3B" />,
      buttonIcon: <WhatsAppIcon size={s(22)} color="#FFFFFF" />,
      onPress: () => openLink(`https://wa.me/${SUPPORT.whatsapp}`),
    },
    {
      key: 'email',
      title: 'Email Support',
      sub: 'Send us an email',
      bg: '#FFF6E8',
      border: '#F6E2BE',
      circle: '#FBEBC4',
      button: '#B8760A',
      label: SUPPORT.email,
      icon: <MailIcon size={s(34)} color="#B8760A" />,
      buttonIcon: <MailIcon size={s(22)} color="#FFFFFF" />,
      onPress: () => openLink(`mailto:${SUPPORT.email}`),
    },
    {
      key: 'manager',
      title: 'Talk to Manager',
      sub: 'Central Office',
      bg: '#F3F0FD',
      border: '#DED8F6',
      circle: '#E5E0FA',
      button: '#5B3FC0',
      label: 'Call Manager',
      icon: <PersonHeadsetIcon size={s(36)} color="#5B3FC0" />,
      buttonIcon: <PhoneIcon size={s(22)} color="#FFFFFF" />,
      onPress: callManager,
    },
  ];

  return (
    <MainScreenFrame
      hideGreeting
      onBack={() => navigation.goBack()}
      title={t('Help & Support')}
      subtitle={t('We are here to help you')}
      active="profile"
    >
      {/* Welcome */}
      <View style={[styles.hero, { borderRadius: s(18), padding: s(16) }]}>
        <View style={[styles.heroIcon, { width: s(84), height: s(84), borderRadius: s(42) }]}>
          <HeadsetIcon size={s(46)} color={NAVY} />
        </View>
        <View style={[styles.flex, { marginLeft: s(16) }]}>
          <Text allowFontScaling={false} style={[styles.heroTitle, { fontSize: fs(34), lineHeight: fs(42) }]}>
            {t('How can we help you?')}
          </Text>
          <Text allowFontScaling={false} style={[styles.sub, { fontSize: fs(20), lineHeight: fs(26) }]}>
            {t('Get quick support, find answers or connect with our team for any assistance.')}
          </Text>
        </View>
      </View>

      {/* Ways to reach us */}
      <View style={[styles.quickRow, { marginTop: s(14) }]}>
        {quickCards.map((card, index) => (
          <View
            key={card.key}
            style={[
              styles.quick,
              {
                backgroundColor: card.bg,
                borderColor: card.border,
                borderRadius: s(16),
                padding: s(8),
                marginLeft: index > 0 ? s(8) : 0,
              },
            ]}
          >
            <View style={[styles.quickIcon, { width: s(62), height: s(62), borderRadius: s(31), backgroundColor: card.circle }]}>
              {card.icon}
            </View>
            <Text
              allowFontScaling={false}
              numberOfLines={2}
              style={[styles.quickTitle, { fontSize: fs(21), lineHeight: fs(26), marginTop: s(8) }]}
            >
              {t(card.title)}
            </Text>
            <Text
              allowFontScaling={false}
              numberOfLines={2}
              style={[styles.quickSub, { fontSize: fs(16), lineHeight: fs(20) }]}
            >
              {t(card.sub)}
            </Text>
            <TouchableOpacity
              activeOpacity={0.85}
              onPress={card.onPress}
              accessibilityRole="button"
              accessibilityLabel={`${t(card.title)} ${t(card.label)}`}
              style={[
                styles.quickButton,
                { backgroundColor: card.button, borderRadius: s(10), height: s(46), marginTop: s(10), paddingHorizontal: s(4) },
              ]}
            >
              {card.buttonIcon}
              <Text
                allowFontScaling={false}
                numberOfLines={1}
                adjustsFontSizeToFit
                minimumFontScale={0.5}
                style={[styles.quickButtonText, { fontSize: fs(16), marginLeft: s(4) }]}
              >
                {t(card.label)}
              </Text>
            </TouchableOpacity>
          </View>
        ))}
      </View>

      {/* FAQ */}
      <View style={[styles.card, { marginTop: s(14), borderRadius: s(18) }]}>
        <View style={[styles.faqHead, { padding: s(14) }]}>
          <View style={styles.flex}>
            <Text allowFontScaling={false} style={[styles.faqTitle, { fontSize: fs(30), lineHeight: fs(37) }]}>
              {t('Frequently Asked Questions')}
            </Text>
            <Text allowFontScaling={false} style={[styles.sub, { fontSize: fs(20), lineHeight: fs(26) }]}>
              {t('Find quick answers to common questions')}
            </Text>
          </View>
        </View>
        <View
          style={[
            styles.search,
            { height: s(54), borderRadius: s(12), marginHorizontal: s(14), marginBottom: s(8), paddingHorizontal: s(12) },
          ]}
        >
          <SearchIcon size={s(26)} color={NAVY} />
          <TextInput
            value={query}
            onChangeText={setQuery}
            placeholder={t('Search your question...')}
            placeholderTextColor="#7C8CA6"
            allowFontScaling={false}
            returnKeyType="search"
            style={[styles.searchInput, { fontSize: fs(20), marginLeft: s(10) }]}
          />
        </View>

        {topics.length === 0 && (
          <Text allowFontScaling={false} style={[styles.sub, { fontSize: fs(20), padding: s(16), textAlign: 'center' }]}>
            {t('No matching questions found.')}
          </Text>
        )}

        {topics.map((topic, index) => {
          const expanded = open === topic.key || query.trim().length > 0;
          const icon = FAQ_ICON[topic.key];
          return (
            <View key={topic.key}>
              <TouchableOpacity
                activeOpacity={0.8}
                onPress={() => setOpen(open === topic.key ? null : topic.key)}
                accessibilityRole="button"
                accessibilityState={{ expanded }}
                accessibilityLabel={t(topic.title)}
                style={[styles.faqRow, { paddingVertical: s(11), paddingHorizontal: s(14) }]}
              >
                <View style={[styles.faqIcon, { width: s(58), height: s(58), borderRadius: s(29), backgroundColor: icon.bg }]}>
                  {icon.icon(s(30))}
                </View>
                <View style={[styles.flex, { marginLeft: s(14) }]}>
                  <Text allowFontScaling={false} numberOfLines={1} style={[styles.faqName, { fontSize: fs(24), lineHeight: fs(30) }]}>
                    {t(topic.title)}
                  </Text>
                  <Text allowFontScaling={false} numberOfLines={2} style={[styles.sub, { fontSize: fs(18), lineHeight: fs(23) }]}>
                    {t(topic.subtitle)}
                  </Text>
                </View>
                <View style={{ transform: [{ rotate: expanded ? '90deg' : '0deg' }] }}>
                  <ChevronRightIcon size={s(26)} color={NAVY} />
                </View>
              </TouchableOpacity>
              {expanded && (
                <View style={[styles.answers, { marginHorizontal: s(14), padding: s(12), borderRadius: s(12), marginBottom: s(8) }]}>
                  {topic.answers.map(item => (
                    <View key={item.q}>
                      <Text allowFontScaling={false} style={[styles.faqName, { fontSize: fs(21), lineHeight: fs(27) }]}>
                        {t(item.q)}
                      </Text>
                      <Text allowFontScaling={false} style={[styles.sub, { fontSize: fs(19), lineHeight: fs(25), marginTop: s(4) }]}>
                        {t(item.a)}
                      </Text>
                    </View>
                  ))}
                </View>
              )}
              {index < topics.length - 1 && (
                <View style={[styles.divider, { marginLeft: s(86), marginRight: s(14) }]} />
              )}
            </View>
          );
        })}
      </View>

      {/* Still need help / emergency */}
      <View style={[styles.bottomRow, { marginTop: s(14) }]}>
        <View style={[styles.help, { borderRadius: s(16), padding: s(12) }]}>
          <View style={styles.helpTop}>
            <View style={[styles.helpIcon, { width: s(58), height: s(58), borderRadius: s(29), backgroundColor: '#DDE8FA' }]}>
              <ChatBubbleIcon size={s(30)} color={NAVY} />
            </View>
            <View style={[styles.flex, { marginLeft: s(10) }]}>
              <Text allowFontScaling={false} style={[styles.faqName, { fontSize: fs(23), lineHeight: fs(29) }]}>
                {t('Still Need Help?')}
              </Text>
              <Text allowFontScaling={false} style={[styles.sub, { fontSize: fs(17), lineHeight: fs(22) }]}>
                {t('Our support team is ready to assist you 24x7 for any query or issue.')}
              </Text>
            </View>
          </View>
          <TouchableOpacity
            activeOpacity={0.85}
            onPress={() => openLink(`mailto:${SUPPORT.email}?subject=${encodeURIComponent(t('Support Request'))}`)}
            accessibilityRole="button"
            accessibilityLabel={t('Email Support')}
            style={[styles.wideButton, { backgroundColor: NAVY, borderRadius: s(12), height: s(54), marginTop: s(12) }]}
          >
            <ChatBubbleIcon size={s(24)} color="#FFFFFF" />
            <Text allowFontScaling={false} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.6} style={[styles.wideText, { fontSize: fs(20), marginLeft: s(8) }]}>
              {t('Email Support')}
            </Text>
          </TouchableOpacity>
        </View>

        <View style={[styles.emergency, { borderRadius: s(16), padding: s(12), marginLeft: s(10) }]}>
          <View style={styles.helpTop}>
            <View style={[styles.helpIcon, { width: s(58), height: s(58), borderRadius: s(29), backgroundColor: '#FBDADA' }]}>
              <PhoneIcon size={s(30)} color={RED} />
            </View>
            <View style={[styles.flex, { marginLeft: s(10) }]}>
              <Text allowFontScaling={false} style={[styles.faqName, { fontSize: fs(23), lineHeight: fs(29), color: RED }]}>
                {t('Emergency Support')}
              </Text>
              <Text allowFontScaling={false} style={[styles.sub, { fontSize: fs(17), lineHeight: fs(22) }]}>
                {t('For urgent assistance related to ongoing services, contact our helpline immediately.')}
              </Text>
            </View>
          </View>
          <TouchableOpacity
            activeOpacity={0.85}
            onPress={() => openLink(`tel:${SUPPORT.helpline}`)}
            accessibilityRole="button"
            accessibilityLabel={t('Call 24x7 Helpline')}
            style={[styles.wideButton, { backgroundColor: RED, borderRadius: s(12), height: s(54), marginTop: s(12) }]}
          >
            <PhoneIcon size={s(24)} color="#FFFFFF" />
            <Text allowFontScaling={false} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.6} style={[styles.wideText, { fontSize: fs(20), marginLeft: s(8) }]}>
              {t('Call 24x7 Helpline')}
            </Text>
          </TouchableOpacity>
        </View>
      </View>
    </MainScreenFrame>
  );
};

const styles = StyleSheet.create({
  flex: { flex: 1 },
  sub: { fontFamily: typography.fonts.regular, color: BODY },
  hero: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#EEF3FC',
    borderWidth: 1,
    borderColor: '#E1E8F4',
  },
  heroIcon: {
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#DDE8FA',
  },
  heroTitle: { fontFamily: typography.fonts.bold, color: NAVY },
  quickRow: { flexDirection: 'row', alignItems: 'stretch' },
  quick: { flex: 1, alignItems: 'center', borderWidth: 1 },
  quickIcon: { alignItems: 'center', justifyContent: 'center' },
  quickTitle: { fontFamily: typography.fonts.bold, color: NAVY, textAlign: 'center' },
  quickSub: { fontFamily: typography.fonts.regular, color: BODY, textAlign: 'center' },
  quickButton: {
    alignSelf: 'stretch',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 'auto',
  },
  quickButtonText: { flexShrink: 1, fontFamily: typography.fonts.semibold, color: '#FFFFFF' },
  card: { borderWidth: 1, borderColor: '#E1E8F4', backgroundColor: '#FAFBFF' },
  faqHead: { flexDirection: 'row', alignItems: 'center' },
  faqTitle: { fontFamily: typography.fonts.bold, color: NAVY },
  search: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#D6E1F5',
    backgroundColor: '#FFFFFF',
  },
  searchInput: { flex: 1, padding: 0, fontFamily: typography.fonts.regular, color: NAVY },
  faqRow: { flexDirection: 'row', alignItems: 'center' },
  faqIcon: { alignItems: 'center', justifyContent: 'center' },
  faqName: { fontFamily: typography.fonts.bold, color: NAVY },
  answers: { backgroundColor: '#F1F5FC' },
  divider: { height: 1, backgroundColor: '#E8EDF5' },
  bottomRow: { flexDirection: 'row', alignItems: 'stretch' },
  help: { flex: 1, borderWidth: 1, borderColor: '#E1E8F4', backgroundColor: '#F4F8FE' },
  emergency: { flex: 1, borderWidth: 1, borderColor: '#F5D3D3', backgroundColor: '#FDF0F0' },
  helpTop: { flexDirection: 'row', alignItems: 'flex-start' },
  helpIcon: { alignItems: 'center', justifyContent: 'center' },
  wideButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 6,
    marginTop: 'auto',
  },
  wideText: { flexShrink: 1, fontFamily: typography.fonts.semibold, color: '#FFFFFF' },
});
