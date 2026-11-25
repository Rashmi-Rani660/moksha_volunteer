import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Animated, Image, PanResponder, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { images } from '../../assets';
import { colors, typography } from '../../theme';
import { useDesignScale } from '../../theme/responsive';
import {
  InAppNotification,
  inAppNotificationBus,
} from '../../services/notifications/inAppNotificationBus';
import { pushNotificationService } from '../../services/notifications/pushNotificationService';

const VISIBLE_MS = 7000;

/**
 * Card that slides down from the top while the app is open and a push notification arrives:
 * app logo, title, message and View / Dismiss. Swipe it up, tap Dismiss, or wait a few seconds to close it.
 */
export const InAppNotificationBanner: React.FC = () => {
  const insets = useSafeAreaInsets();
  const { s, fst, width } = useDesignScale();
  const [current, setCurrent] = useState<InAppNotification | null>(null);
  const translateY = useRef(new Animated.Value(-300)).current;
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const clearTimer = () => {
    if (timer.current) {
      clearTimeout(timer.current);
      timer.current = null;
    }
  };

  const hide = useCallback(
    (after?: () => void) => {
      clearTimer();
      Animated.timing(translateY, { toValue: -300, duration: 220, useNativeDriver: true }).start(() => {
        setCurrent(null);
        after?.();
      });
    },
    [translateY],
  );

  useEffect(() => {
    return inAppNotificationBus.subscribe(notification => {
      clearTimer();
      setCurrent(notification);
      translateY.setValue(-300);
      Animated.spring(translateY, { toValue: 0, useNativeDriver: true, bounciness: 6 }).start();
      timer.current = setTimeout(() => hide(), VISIBLE_MS);
    });
  }, [hide, translateY]);

  useEffect(() => clearTimer, []);

  const swipe = useRef(
    PanResponder.create({
      onMoveShouldSetPanResponder: (_e, g) => g.dy < -6 && Math.abs(g.dy) > Math.abs(g.dx),
      onPanResponderRelease: (_e, g) => {
        if (g.dy < -20) {
          hide();
        }
      },
    }),
  ).current;

  if (!current) {
    return null;
  }

  const open = () => hide(() => pushNotificationService.handleNotificationAction(current.data));

  return (
    <Animated.View
      pointerEvents="box-none"
      style={[styles.wrap, { top: insets.top + s(8), transform: [{ translateY }] }]}
      {...swipe.panHandlers}
    >
      <View style={[styles.card, { width: width - s(24), borderRadius: s(18), padding: s(14) }]}>
        <View style={styles.row}>
          <View style={[styles.logoBox, { width: s(46), height: s(46), borderRadius: s(12) }]}>
            <Image source={images.logo} style={{ width: s(36), height: s(30) }} resizeMode="contain" />
          </View>
          <View style={[styles.texts, { marginLeft: s(12) }]}>
            <View style={styles.titleRow}>
              <Text allowFontScaling={false} style={[styles.app, { fontSize: fst(11) }]}>
                MOKSHA SEWA VOLUNTEER
              </Text>
              <Text allowFontScaling={false} style={[styles.now, { fontSize: fst(11) }]}>
                now
              </Text>
            </View>
            <Text allowFontScaling={false} numberOfLines={1} style={[styles.title, { fontSize: fst(16) }]}>
              {current.title}
            </Text>
            {current.body ? (
              <Text allowFontScaling={false} numberOfLines={2} style={[styles.body, { fontSize: fst(13) }]}>
                {current.body}
              </Text>
            ) : null}
          </View>
        </View>
        <View style={[styles.actions, { marginTop: s(12) }]}>
          <TouchableOpacity
            onPress={() => hide()}
            activeOpacity={0.8}
            accessibilityRole="button"
            style={[styles.dismiss, { borderRadius: s(10), paddingVertical: s(9), marginRight: s(10) }]}
          >
            <Text allowFontScaling={false} style={[styles.dismissText, { fontSize: fst(14) }]}>
              Dismiss
            </Text>
          </TouchableOpacity>
          <TouchableOpacity
            onPress={open}
            activeOpacity={0.85}
            accessibilityRole="button"
            style={[styles.view, { borderRadius: s(10), paddingVertical: s(9) }]}
          >
            <Text allowFontScaling={false} style={[styles.viewText, { fontSize: fst(14) }]}>
              View
            </Text>
          </TouchableOpacity>
        </View>
      </View>
    </Animated.View>
  );
};

const styles = StyleSheet.create({
  wrap: { position: 'absolute', left: 0, right: 0, alignItems: 'center', zIndex: 1000, elevation: 30 },
  card: {
    backgroundColor: colors.brand.haze,
    borderWidth: 1,
    borderColor: colors.brand.sandTint,
    borderLeftWidth: 5,
    borderLeftColor: colors.brand.gold,
    shadowColor: colors.brand.navyDeep,
    shadowOpacity: 0.25,
    shadowRadius: 14,
    shadowOffset: { width: 0, height: 6 },
    elevation: 12,
  },
  row: { flexDirection: 'row', alignItems: 'center' },
  logoBox: { backgroundColor: colors.brand.skyTint, alignItems: 'center', justifyContent: 'center' },
  texts: { flex: 1 },
  titleRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  app: { color: colors.brand.mutedBlue, fontFamily: typography.fonts.semibold, letterSpacing: 0.8 },
  now: { color: colors.brand.mutedBlue, fontFamily: typography.fonts.regular },
  title: { color: colors.brand.navy, fontFamily: typography.fonts.bold, marginTop: 1 },
  body: { color: colors.brand.navyMid, fontFamily: typography.fonts.regular, marginTop: 2 },
  actions: { flexDirection: 'row' },
  dismiss: { flex: 1, alignItems: 'center', borderWidth: 1, borderColor: colors.brand.mutedBlue },
  dismissText: { color: colors.brand.navy, fontFamily: typography.fonts.semibold },
  view: { flex: 1, alignItems: 'center', backgroundColor: colors.brand.navy },
  viewText: { color: '#FFFFFF', fontFamily: typography.fonts.bold },
});
