import React, { useEffect, useRef, useState } from 'react';
import { Animated, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useDesignScale } from '../../theme/responsive';
import { typography } from '../../theme/typography';
import { navigationRef } from '../../navigation/ref';
import { ChatToast, chatToastBus } from '../../services/notifications/chatToastBus';

const NAVY = '#082855';
const VISIBLE_MS = 4000;

/**
 * Small banner at the top for a team chat message that arrives while the app is open (no sound,
 * no popup). Tapping it opens the chat; it is not shown while that chat is already on screen.
 */
export const ChatMessageToast: React.FC = () => {
  const { s, fst: fs } = useDesignScale();
  const insets = useSafeAreaInsets();
  const [toast, setToast] = useState<ChatToast | null>(null);
  const slide = useRef(new Animated.Value(-200)).current;
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    const hide = () =>
      Animated.timing(slide, { toValue: -200, duration: 180, useNativeDriver: true }).start(() => setToast(null));

    const unsubscribe = chatToastBus.subscribe(next => {
      const route = navigationRef.isReady() ? navigationRef.getCurrentRoute() : undefined;
      const params = route?.params as { conversationId?: string } | undefined;
      if (route?.name === 'Conversation' && params?.conversationId === next.conversationId) {
        return;
      }
      setToast(next);
      slide.setValue(-200);
      Animated.spring(slide, { toValue: 0, useNativeDriver: true, friction: 8 }).start();
      if (timer.current) {
        clearTimeout(timer.current);
      }
      timer.current = setTimeout(hide, VISIBLE_MS);
    });
    return () => {
      unsubscribe();
      if (timer.current) {
        clearTimeout(timer.current);
      }
    };
  }, [slide]);

  if (!toast) {
    return null;
  }

  const open = () => {
    const conversationId = toast.conversationId;
    setToast(null);
    if (navigationRef.isReady() && conversationId) {
      navigationRef.navigate('Conversation', { conversationId });
    }
  };

  return (
    <Animated.View pointerEvents="box-none" style={[styles.wrap, { top: insets.top + s(8), transform: [{ translateY: slide }] }]}>
      <TouchableOpacity
        activeOpacity={0.9}
        onPress={open}
        accessibilityRole="button"
        style={[styles.card, { borderRadius: s(16), paddingHorizontal: s(16), paddingVertical: s(12), marginHorizontal: s(12) }]}
      >
        <View style={[styles.dot, { width: s(14), height: s(14), borderRadius: s(7), marginRight: s(12) }]} />
        <View style={styles.flex}>
          <Text allowFontScaling={false} numberOfLines={1} style={[styles.title, { fontSize: fs(23) }]}>
            {toast.title}
          </Text>
          <Text allowFontScaling={false} numberOfLines={2} style={[styles.body, { fontSize: fs(21), marginTop: s(2) }]}>
            {toast.body}
          </Text>
        </View>
      </TouchableOpacity>
    </Animated.View>
  );
};

const styles = StyleSheet.create({
  flex: { flex: 1 },
  wrap: { position: 'absolute', left: 0, right: 0, zIndex: 1000, elevation: 30 },
  card: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#D6E1F5',
    shadowColor: NAVY,
    shadowOpacity: 0.18,
    shadowRadius: 12,
    shadowOffset: { width: 0, height: 4 },
    elevation: 12,
  },
  dot: { backgroundColor: '#1B7F3B' },
  title: { fontFamily: typography.fonts.bold, color: NAVY },
  body: { fontFamily: typography.fonts.regular, color: '#3C4F6B' },
});
