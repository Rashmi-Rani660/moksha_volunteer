import React from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { NavigationProp } from '../../../navigation/types';
import { useDesignScale } from '../../../theme/responsive';
import { useT } from '../../../i18n';
import { typography } from '../../../theme/typography';

const NAVY = '#082855';

interface DocumentsSwitchProps {
  active: 'shared' | 'mine';
  caseId?: string;
}

/**
 * Two tabs at the top of the Documents screens: files shared with the family, and files uploaded
 * from the field. They are two views of the same case files, so the staff sees one "Documents" place.
 */
export const DocumentsSwitch: React.FC<DocumentsSwitchProps> = ({ active, caseId }) => {
  const navigation = useNavigation<NavigationProp<'SharedDocuments'>>();
  const { s, fst: fs } = useDesignScale();
  const { t } = useT();

  const tabs = [
    { key: 'shared' as const, label: 'Shared Documents' },
    { key: 'mine' as const, label: 'My Uploads' },
  ];

  const go = (key: 'shared' | 'mine') => {
    if (key === active) {
      return;
    }
    if (key === 'mine') {
      // Opened on top, so Back from My Uploads returns to Shared Documents.
      navigation.navigate('MyUploads', { caseId });
      return;
    }
    // Back to Shared Documents: go back to it if it is right below, otherwise open it.
    const state = navigation.getState();
    const previous = state.routes[state.index - 1];
    if (previous?.name === 'SharedDocuments') {
      navigation.goBack();
    } else {
      navigation.replace('SharedDocuments', { caseId });
    }
  };

  return (
    <View style={[styles.row, { borderRadius: s(16), padding: s(4), marginBottom: s(12) }]}>
      {tabs.map(tab => {
        const on = tab.key === active;
        return (
          <TouchableOpacity
            key={tab.key}
            activeOpacity={0.85}
            onPress={() => go(tab.key)}
            accessibilityRole="button"
            accessibilityState={{ selected: on }}
            style={[styles.tab, { height: s(60), borderRadius: s(12), backgroundColor: on ? NAVY : 'transparent' }]}
          >
            <Text allowFontScaling={false} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.75} style={[styles.text, { fontSize: fs(23), color: on ? '#FFFFFF' : NAVY }]}>
              {t(tab.label)}
            </Text>
          </TouchableOpacity>
        );
      })}
    </View>
  );
};

const styles = StyleSheet.create({
  row: { flexDirection: 'row', backgroundColor: '#EEF3FB', borderWidth: 1, borderColor: '#D6E1F5' },
  tab: { flex: 1, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 8 },
  text: { fontFamily: typography.fonts.semibold },
});
