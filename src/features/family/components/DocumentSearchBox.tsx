import React from 'react';
import { StyleSheet, TextInput, TouchableOpacity, View, Text } from 'react-native';
import { useDesignScale } from '../../../theme/responsive';
import { useT } from '../../../i18n';
import { typography } from '../../../theme/typography';
import { SearchIcon } from '../../tasks/components/TaskIcons';

const NAVY = '#082855';
const BODY = '#3C4F6B';

interface DocumentSearchBoxProps {
  value: string;
  onChange: (value: string) => void;
}

/**
 * The search box at the top of My Uploads and Shared Documents. What it matches is in
 * ../documentSearch.ts: document ID, name, type (police NOC, driving licence ...), date or month.
 */
export const DocumentSearchBox: React.FC<DocumentSearchBoxProps> = ({ value, onChange }) => {
  const { s, fst: fs } = useDesignScale();
  const { t } = useT();

  return (
    <View style={[styles.box, { height: s(66), borderRadius: s(33), paddingHorizontal: s(20), marginTop: s(12) }]}>
      <SearchIcon size={s(30)} color={BODY} />
      <TextInput
        value={value}
        onChangeText={onChange}
        placeholder={t('Search by ID, name, date, month or type (e.g. Police NOC)')}
        placeholderTextColor="#7C8CA6"
        allowFontScaling={false}
        autoCapitalize="none"
        autoCorrect={false}
        returnKeyType="search"
        accessibilityLabel={t('Search documents')}
        style={[styles.input, { fontSize: fs(21), marginLeft: s(12) }]}
      />
      {value.length > 0 ? (
        <TouchableOpacity
          onPress={() => onChange('')}
          hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
          accessibilityRole="button"
          accessibilityLabel={t('Clear search')}
        >
          <Text allowFontScaling={false} style={[styles.clear, { fontSize: fs(30) }]}>
            ×
          </Text>
        </TouchableOpacity>
      ) : null}
    </View>
  );
};

const styles = StyleSheet.create({
  box: { flexDirection: 'row', alignItems: 'center', backgroundColor: '#EEF2F9' },
  input: { flex: 1, padding: 0, fontFamily: typography.fonts.regular, color: NAVY },
  clear: { color: BODY, fontFamily: typography.fonts.bold, paddingHorizontal: 4 },
});
