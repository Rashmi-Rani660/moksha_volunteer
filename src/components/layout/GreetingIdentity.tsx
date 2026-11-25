import React, { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { CalendarIcon, GroupIcon } from '../../features/tasks/components/TaskIcons';
import { STAFF, useStaff } from '../../features/profile/staff';
import { useDesignScale } from '../../theme/responsive';
import { useT } from '../../i18n';
import { typography } from '../../theme/typography';

const NAVY = '#082855';

interface GreetingIdentityProps {
  /** Only the "Namo Gange Namaskar" line, without the name, department and designation. */
  greetingOnly?: boolean;
  /** Small icons beside Department and Designation. */
  withIcons?: boolean;
}

/**
 * "Namo Gange Namaskar", the staff name, and Department / Designation.
 * Responsive: when everything fits it is one row; when the name or the department / designation
 * are long, Department and Designation drop under the name, and their text wraps to two lines
 * instead of running off the screen.
 */
export const GreetingIdentity: React.FC<GreetingIdentityProps> = ({ greetingOnly = false, withIcons = false }) => {
  useStaff();
  const { s, fst: fs } = useDesignScale();
  const { t } = useT();
  const [nameHeight, setNameHeight] = useState(0);
  const [groupTop, setGroupTop] = useState(0);
  // The group sits on its own line below the name.
  const wrapped = nameHeight > 0 && groupTop >= nameHeight - 1;

  const cell = (label: string, value: string, Icon: typeof GroupIcon) => (
    <View style={[styles.row, styles.shrink]}>
      {withIcons ? <Icon size={s(34)} color={NAVY} /> : null}
      <View style={[styles.shrink, withIcons && { marginLeft: s(8) }]}>
        <Text allowFontScaling={false} numberOfLines={1} style={[styles.label, { fontSize: fs(20), lineHeight: fs(25) }]}>
          {label}
        </Text>
        <Text allowFontScaling={false} numberOfLines={2} style={[styles.value, { fontSize: fs(23), lineHeight: fs(29) }]}>
          {value}
        </Text>
      </View>
    </View>
  );

  return (
    <View style={styles.full}>
      <Text
        allowFontScaling={false}
        numberOfLines={1}
        adjustsFontSizeToFit
        minimumFontScale={0.75}
        style={[styles.hello, { fontSize: fs(28), lineHeight: fs(35.5) }]}
      >
        {t('Namo Gange Namaskar')}
      </Text>

      {!greetingOnly && (
        <View style={styles.wrapRow}>
          <Text
            allowFontScaling={false}
            numberOfLines={1}
            adjustsFontSizeToFit
            minimumFontScale={0.6}
            onLayout={event => setNameHeight(event.nativeEvent.layout.height)}
            style={[styles.name, { fontSize: fs(45.5), lineHeight: fs(55), marginRight: s(14) }]}
          >
            {STAFF.name}
          </Text>

          <View
            onLayout={event => setGroupTop(event.nativeEvent.layout.y)}
            style={[styles.row, styles.shrink, { marginBottom: s(4), marginTop: wrapped ? s(2) : 0 }]}
          >
            {!wrapped && <View style={[styles.divider, { height: s(44), marginRight: s(12) }]} />}
            {cell(t('Department'), STAFF.department, GroupIcon)}
            <View style={[styles.divider, { height: s(44), marginHorizontal: s(12) }]} />
            {cell(t('Designation'), STAFF.designation, CalendarIcon)}
          </View>
        </View>
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  full: { alignSelf: 'stretch' },
  row: { flexDirection: 'row', alignItems: 'center' },
  shrink: { flexShrink: 1 },
  wrapRow: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'flex-end', maxWidth: '100%' },
  hello: { fontFamily: typography.fonts.bold, color: NAVY },
  name: { fontFamily: typography.fonts.bold, color: NAVY, flexShrink: 1, maxWidth: '100%' },
  divider: { width: 1.5, backgroundColor: NAVY, opacity: 0.55 },
  label: { fontFamily: typography.fonts.bold, color: '#0B1F3F', textShadowColor: 'rgba(255,255,255,0.85)', textShadowRadius: 4 },
  value: { fontFamily: typography.fonts.bold, color: '#041A3D', textShadowColor: 'rgba(255,255,255,0.85)', textShadowRadius: 4 },
});
