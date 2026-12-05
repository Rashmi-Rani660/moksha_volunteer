import React, { useEffect, useRef } from 'react';
import { Animated, Easing, StyleSheet, Text, View } from 'react-native';
import { typography } from '../../../theme/typography';
import { UserPhoto } from '../../profile/UserPhoto';
import { toAbsoluteUrl } from '../../profile/staff';
import { initialsOf } from '../../messages/data';
import { ROLE_TINT } from '../../messages/components/ContactPicker';
import type { CallPerson } from '../callData';

interface Props {
  person: CallPerson;
  size: number;
  /** Soft rings going out from the photo while the phone rings */
  pulsing?: boolean;
}

const RINGS = 3;

/** The large round photo of the call screens; initials on the role colour when there is no photo */
export const CallAvatar: React.FC<Props> = ({ person, size, pulsing }) => {
  const progress = useRef(Array.from({ length: RINGS }, () => new Animated.Value(0))).current;

  useEffect(() => {
    if (!pulsing) {
      progress.forEach(value => value.setValue(0));
      return;
    }
    const loops = progress.map((value, index) =>
      Animated.loop(
        Animated.sequence([
          Animated.delay(index * 600),
          Animated.timing(value, { toValue: 1, duration: 1800, easing: Easing.out(Easing.quad), useNativeDriver: true }),
        ]),
      ),
    );
    loops.forEach(loop => loop.start());
    return () => loops.forEach(loop => loop.stop());
  }, [pulsing, progress]);

  const tint = ROLE_TINT[person.role];
  const photo = toAbsoluteUrl(person.avatarUrl ?? '');

  return (
    <View style={{ width: size * 1.7, height: size * 1.7, alignItems: 'center', justifyContent: 'center' }}>
      {pulsing &&
        progress.map((value, index) => (
          <Animated.View
            key={index}
            pointerEvents="none"
            style={[
              styles.ring,
              {
                width: size,
                height: size,
                borderRadius: size / 2,
                opacity: value.interpolate({ inputRange: [0, 1], outputRange: [0.45, 0] }),
                transform: [{ scale: value.interpolate({ inputRange: [0, 1], outputRange: [1, 1.7] }) }],
              },
            ]}
          />
        ))}
      <View style={[styles.photo, { width: size, height: size, borderRadius: size / 2, backgroundColor: tint.bg, borderWidth: Math.max(3, size * 0.03) }]}>
        {photo ? (
          <UserPhoto url={photo} size={size} label={person.name} />
        ) : (
          <Text allowFontScaling={false} style={[styles.initials, { fontSize: size * 0.34, color: tint.color }]}>
            {initialsOf(person.name) || '?'}
          </Text>
        )}
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  ring: { position: 'absolute', backgroundColor: '#F5D36B' },
  photo: { alignItems: 'center', justifyContent: 'center', overflow: 'hidden', borderColor: 'rgba(245, 211, 107, 0.85)' },
  initials: { fontFamily: typography.fonts.bold },
});
