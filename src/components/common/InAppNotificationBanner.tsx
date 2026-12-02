import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Animated, Easing, Image, Modal, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { images } from '../../assets';
import { colors, typography } from '../../theme';
import { useDesignScale } from '../../theme/responsive';
import { BellIcon } from '../../features/tasks/progress/ProgressIcons';
import {
  InAppNotification,
  inAppNotificationBus,
} from '../../services/notifications/inAppNotificationBus';
import { pushNotificationService } from '../../services/notifications/pushNotificationService';
import { alertSound } from '../../services/notifications/alertSound';

const CATEGORY_LABELS: Record<string, string> = { tasks: 'Task Update', messages: 'New Message', system: 'System Alert' };

/**
 * Alert popup shown in the middle of the screen when a push notification arrives while the app
 * is open: dimmed backdrop, ringing bell, the Moksha Sewa chime and vibration, and View Details.
 * There is no dismiss: the popup, the chime and the tray notification stay until View Details is
 * tapped (also if the app is left meanwhile, see alertSound.play). Notifications that arrive while
 * one is showing wait their turn.
 */
export const InAppNotificationBanner: React.FC = () => {
  const { s, fst, width } = useDesignScale();
  const [current, setCurrent] = useState<InAppNotification | null>(null);
  const queue = useRef<InAppNotification[]>([]);
  const showing = useRef(false);

  const backdrop = useRef(new Animated.Value(0)).current;
  const scale = useRef(new Animated.Value(0.85)).current;
  const ring = useRef(new Animated.Value(0)).current;
  const swing = useRef(new Animated.Value(0)).current;
  const loops = useRef<Animated.CompositeAnimation[]>([]);

  const stopLoops = () => {
    loops.current.forEach(loop => loop.stop());
    loops.current = [];
  };

  const show = useCallback(
    (notification: InAppNotification) => {
      showing.current = true;
      setCurrent(notification);
      backdrop.setValue(0);
      scale.setValue(0.85);
      ring.setValue(0);
      swing.setValue(0);
      Animated.parallel([
        Animated.timing(backdrop, { toValue: 1, duration: 200, useNativeDriver: true }),
        Animated.spring(scale, { toValue: 1, useNativeDriver: true, friction: 6, tension: 90 }),
      ]).start();
      const pulse = Animated.loop(
        Animated.timing(ring, { toValue: 1, duration: 1400, easing: Easing.out(Easing.quad), useNativeDriver: true }),
      );
      const shake = Animated.loop(
        Animated.sequence([
          Animated.timing(swing, { toValue: 1, duration: 90, useNativeDriver: true }),
          Animated.timing(swing, { toValue: -1, duration: 180, useNativeDriver: true }),
          Animated.timing(swing, { toValue: 1, duration: 180, useNativeDriver: true }),
          Animated.timing(swing, { toValue: 0, duration: 90, useNativeDriver: true }),
          Animated.delay(900),
        ]),
      );
      loops.current = [pulse, shake];
      pulse.start();
      shake.start();
      alertSound.play(notification);
    },
    [backdrop, scale, ring, swing],
  );

  const close = useCallback(
    (after?: () => void) => {
      alertSound.stop();
      Animated.parallel([
        Animated.timing(backdrop, { toValue: 0, duration: 160, useNativeDriver: true }),
        Animated.timing(scale, { toValue: 0.9, duration: 160, useNativeDriver: true }),
      ]).start(() => {
        stopLoops();
        setCurrent(null);
        showing.current = false;
        after?.();
        const next = queue.current.shift();
        if (next) {
          show(next);
        }
      });
    },
    [backdrop, scale, show],
  );

  useEffect(
    () =>
      inAppNotificationBus.subscribe(notification => {
        if (showing.current) {
          queue.current.push(notification);
        } else {
          show(notification);
        }
      }),
    [show],
  );

  useEffect(
    () => () => {
      stopLoops();
    },
    [],
  );

  if (!current) {
    return null;
  }

  const open = () => close(() => pushNotificationService.handleNotificationAction(current.data));
  const cardWidth = Math.min(width - s(48), s(420));
  const bell = s(74);
  const category = String(current.data?.badge || CATEGORY_LABELS[current.data?.category] || 'New Alert');
  const rotate = swing.interpolate({ inputRange: [-1, 1], outputRange: ['-16deg', '16deg'] });

  return (
    // Back and taps outside the card do nothing: only View Details closes the alert.
    <Modal transparent visible animationType="none" statusBarTranslucent onRequestClose={() => {}}>
      <Animated.View style={[styles.backdrop, { opacity: backdrop }]}>
        <Animated.View
          accessibilityRole="alert"
          style={[styles.card, { width: cardWidth, borderRadius: s(24), transform: [{ scale }] }]}
        >
          <View style={[styles.topBar, { height: s(6), borderTopLeftRadius: s(24), borderTopRightRadius: s(24) }]} />

          <View style={[styles.brandRow, { paddingHorizontal: s(20), paddingTop: s(16) }]}>
            <Image source={images.logo} style={{ width: s(28), height: s(24) }} resizeMode="contain" />
            <Text allowFontScaling={false} style={[styles.brand, { fontSize: fst(12), marginLeft: s(8) }]}>
              MOKSHA SEWA VOLUNTEER
            </Text>
            <Text allowFontScaling={false} style={[styles.now, { fontSize: fst(12) }]}>
              Just now
            </Text>
          </View>

          <View style={[styles.bellWrap, { width: bell * 1.9, height: bell * 1.9, marginTop: s(10) }]}>
            <Animated.View
              style={[
                styles.ring,
                {
                  width: bell,
                  height: bell,
                  borderRadius: bell / 2,
                  opacity: ring.interpolate({ inputRange: [0, 1], outputRange: [0.55, 0] }),
                  transform: [{ scale: ring.interpolate({ inputRange: [0, 1], outputRange: [1, 1.85] }) }],
                },
              ]}
            />
            <View style={[styles.bellCircle, { width: bell, height: bell, borderRadius: bell / 2 }]}>
              <Animated.View style={{ transform: [{ rotate }] }}>
                <BellIcon size={s(38)} color="#FFFFFF" />
              </Animated.View>
            </View>
          </View>

          <View style={[styles.chip, { borderRadius: s(20), paddingHorizontal: s(12), paddingVertical: s(4) }]}>
            <Text allowFontScaling={false} style={[styles.chipText, { fontSize: fst(12) }]}>
              {category.toUpperCase()}
            </Text>
          </View>

          <Text
            allowFontScaling={false}
            numberOfLines={2}
            style={[styles.title, { fontSize: fst(21), lineHeight: fst(27), marginTop: s(12), paddingHorizontal: s(22) }]}
          >
            {current.title}
          </Text>
          {current.body ? (
            <Text
              allowFontScaling={false}
              numberOfLines={4}
              style={[styles.body, { fontSize: fst(15), lineHeight: fst(22), marginTop: s(8), paddingHorizontal: s(24) }]}
            >
              {current.body}
            </Text>
          ) : null}

          <View style={[styles.actions, { padding: s(18), marginTop: s(12) }]}>
            <TouchableOpacity
              onPress={open}
              activeOpacity={0.85}
              accessibilityRole="button"
              style={[styles.view, { borderRadius: s(14), paddingVertical: s(15) }]}
            >
              <Text allowFontScaling={false} style={[styles.viewText, { fontSize: fst(16) }]}>
                View Details
              </Text>
            </TouchableOpacity>
          </View>
        </Animated.View>
      </Animated.View>
    </Modal>
  );
};

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(1, 32, 74, 0.62)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  card: {
    backgroundColor: colors.brand.haze,
    alignItems: 'center',
    overflow: 'hidden',
    shadowColor: colors.brand.navyDeep,
    shadowOpacity: 0.35,
    shadowRadius: 24,
    shadowOffset: { width: 0, height: 12 },
    elevation: 24,
  },
  topBar: { alignSelf: 'stretch', backgroundColor: colors.brand.gold },
  brandRow: { alignSelf: 'stretch', flexDirection: 'row', alignItems: 'center' },
  brand: { flex: 1, color: colors.brand.navy, fontFamily: typography.fonts.bold, letterSpacing: 1.2 },
  now: { color: colors.brand.mutedBlue, fontFamily: typography.fonts.regular },
  bellWrap: { alignItems: 'center', justifyContent: 'center' },
  ring: { position: 'absolute', backgroundColor: colors.brand.gold },
  bellCircle: {
    backgroundColor: colors.brand.navy,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 3,
    borderColor: colors.brand.goldLight,
  },
  chip: { backgroundColor: colors.brand.cream, borderWidth: 1, borderColor: colors.brand.sandTint },
  chipText: { color: colors.brand.goldDark, fontFamily: typography.fonts.bold, letterSpacing: 0.8 },
  title: { color: colors.brand.navy, fontFamily: typography.fonts.bold, textAlign: 'center' },
  body: { color: colors.brand.navyMid, fontFamily: typography.fonts.regular, textAlign: 'center' },
  actions: { alignSelf: 'stretch', flexDirection: 'row', borderTopWidth: 1, borderTopColor: colors.brand.sandTint },
  view: { flex: 1, alignItems: 'center', backgroundColor: colors.brand.navy },
  viewText: { color: '#FFFFFF', fontFamily: typography.fonts.bold },
});
