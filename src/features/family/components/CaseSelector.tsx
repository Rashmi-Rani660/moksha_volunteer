import React, { useEffect, useState } from 'react';
import Svg, { Defs, LinearGradient, Rect, Stop } from 'react-native-svg';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { useDesignScale } from '../../../theme/responsive';
import { useT } from '../../../i18n';
import { typography } from '../../../theme/typography';
import { FamilyCase } from '../data';
import { CalendarIcon, CheckCircleIcon, PinIcon } from '../../tasks/components/TaskIcons';
import { CaseIcon, ChevronDownIcon, FamilyIcon } from '../FamilyIcons';

const NAVY = '#082855';
const BODY = '#3C4F6B';
const BLUE = '#1E56A0';

interface CaseSelectorProps {
  cases: FamilyCase[];
  selectedIndex: number;
  onSelect: (index: number) => void;
  /** Kept for the callers; the dropdown is full width so it fits small screens as it is. */
  compact?: boolean;
  /** Adds a strip with the service date and place under the dropdown. */
  showDetail?: boolean;
  /** Show the case as already chosen (the screen was opened for a specific case). */
  initiallyPicked?: boolean;
  /** Opens the list each time this number goes up (used to prompt for a case). */
  openSignal?: number;
}

/**
 * "Select Case ID" dropdown. The closed field shows the chosen Case ID and its family; opening it
 * lists every case with its Case ID and family. Shared by the Family screens.
 */
export const CaseSelector: React.FC<CaseSelectorProps> = ({ cases, selectedIndex, onSelect, showDetail, initiallyPicked = false, openSignal = 0 }) => {
  const { s, fst: fs } = useDesignScale();
  const { t } = useT();
  const [open, setOpen] = useState(false);
  // The field reads "Select Case ID" until a case is picked from the list.
  const [picked, setPicked] = useState(initiallyPicked);
  useEffect(() => {
    if (openSignal > 0) {
      setOpen(true);
    }
  }, [openSignal]);
  const current = cases[selectedIndex];

  return (
    <View>
      <TouchableOpacity
        activeOpacity={0.9}
        onPress={() => setOpen(value => !value)}
        accessibilityRole="button"
        accessibilityState={{ expanded: open }}
        accessibilityLabel={t('Select Case ID')}
        style={[styles.field, styles.fieldPending, open && styles.fieldOpen, { borderRadius: s(14), paddingVertical: s(10), paddingLeft: s(10), paddingRight: s(14) }]}
      >
        {true ? (
          <View pointerEvents="none" style={[StyleSheet.absoluteFill, { top: 0, left: 0, right: 0, bottom: 0 }]}>
          <Svg width="100%" height="100%" style={StyleSheet.absoluteFill} viewBox="0 0 100 100" preserveAspectRatio="none">
            <Defs>
              <LinearGradient id="caseGrad" x1="0" y1="0" x2="1" y2="1">
                <Stop offset="0" stopColor="#2F6BC2" />
                <Stop offset="1" stopColor="#123F82" />
              </LinearGradient>
            </Defs>
            <Rect x="0" y="0" width="100" height="100" fill="url(#caseGrad)" />
          </Svg>
          </View>
        ) : null}
        <View style={[styles.iconBox, styles.iconBoxPending, { width: s(54), height: s(54), borderRadius: s(27) }]}>
          <CaseIcon size={s(30)} />
        </View>
        {picked ? (
          <>
            <View style={[styles.flex, { marginLeft: s(12) }]}>
              <Text allowFontScaling={false} numberOfLines={1} style={[styles.caption, { fontSize: fs(19) }]}>
                {t('Select Case ID')}
              </Text>
              <Text allowFontScaling={false} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.75} style={[styles.value, { fontSize: fs(27), marginTop: s(1) }]}>
                {current.caseNo}
              </Text>
            </View>
            <View style={[styles.chip, { borderRadius: s(20), paddingVertical: s(6), paddingHorizontal: s(12), marginLeft: s(8) }]}>
              <FamilyIcon size={s(24)} color="#FFFFFF" />
              <Text allowFontScaling={false} numberOfLines={1} style={[styles.chipText, { fontSize: fs(20), marginLeft: s(6) }]}>
                {t(current.family)}
              </Text>
            </View>
          </>
        ) : (
          <View style={[styles.flex, { marginLeft: s(12), minHeight: s(54), justifyContent: 'center' }]}>
            <Text allowFontScaling={false} numberOfLines={1} style={[styles.placeholder, { fontSize: fs(28) }]}>
              {t('Select Case ID')}
            </Text>
            <Text allowFontScaling={false} numberOfLines={1} style={[styles.placeholderHint, { fontSize: fs(19) }]}>
              {t('Choose a case to continue')}
            </Text>
          </View>
        )}
        <View style={{ marginLeft: s(8), transform: [{ rotate: open ? '180deg' : '0deg' }] }}>
          <ChevronDownIcon size={s(28)} color="#FFFFFF" />
        </View>
      </TouchableOpacity>

      {open ? (
        <View style={[styles.picker, { borderRadius: s(16), marginTop: s(8) }]}>
          {/* List header */}
          <View style={[styles.pickerHeader, { paddingVertical: s(10), paddingHorizontal: s(16) }]}>
            <Text allowFontScaling={false} style={[styles.pickerHeaderText, { fontSize: fs(18) }]}>
              {t('Available Cases').toUpperCase()} ({cases.length})
            </Text>
            <Text allowFontScaling={false} style={[styles.pickerHeaderHint, { fontSize: fs(17) }]}>
              {t('Tap to select')}
            </Text>
          </View>
          {cases.map((item, index) => {
            const selected = picked && index === selectedIndex;
            return (
              <TouchableOpacity
                key={item.id}
                activeOpacity={0.85}
                onPress={() => {
                  onSelect(index);
                  setPicked(true);
                  setOpen(false);
                }}
                accessibilityRole="button"
                accessibilityState={{ selected }}
                style={[styles.pickerRow, { paddingVertical: s(13), paddingLeft: s(14), paddingRight: s(14) }, styles.rowDivider, selected && styles.rowSelected]}
              >
                {selected ? <View style={[styles.accent, { width: s(4) }]} /> : null}
                <View style={[styles.iconBox, selected && styles.iconBoxSelected, { width: s(52), height: s(52), borderRadius: s(26) }]}>
                  <CaseIcon size={s(28)} />
                </View>
                <View style={[styles.flex, { marginLeft: s(12) }]}>
                  <Text allowFontScaling={false} numberOfLines={1} style={[styles.pickerCase, { fontSize: fs(26) }, selected && { color: BLUE }]}>
                    {item.caseNo}
                  </Text>
                  <View style={[styles.row, { marginTop: s(2) }]}>
                    <FamilyIcon size={s(22)} color={BODY} />
                    <Text allowFontScaling={false} numberOfLines={1} style={[styles.meta, { fontSize: fs(21), marginLeft: s(6), flexShrink: 1 }]}>
                      {t(item.family)}
                    </Text>
                  </View>
                  <Text allowFontScaling={false} numberOfLines={1} style={[styles.date, { fontSize: fs(18), marginTop: s(2) }]}>
                    {item.date}  •  {t(item.place)}
                  </Text>
                </View>
                <View style={[styles.radio, { width: s(34), height: s(34), borderRadius: s(17), marginLeft: s(10) }, selected && styles.radioOn]}>
                  {selected ? <CheckCircleIcon size={s(34)} color={BLUE} /> : null}
                </View>
              </TouchableOpacity>
            );
          })}
        </View>
      ) : null}

      {showDetail ? (
        <View style={[styles.detail, { borderRadius: s(12), marginTop: s(8), paddingVertical: s(10), paddingHorizontal: s(12), columnGap: s(16), rowGap: s(4) }]}>
          <View style={styles.row}>
            <CalendarIcon size={s(28)} color={NAVY} />
            <Text allowFontScaling={false} numberOfLines={1} style={[styles.detailText, { fontSize: fs(21), marginLeft: s(8) }]}>
              {current.date}
            </Text>
          </View>
          <View style={[styles.row, styles.flex]}>
            <PinIcon size={s(28)} color={NAVY} />
            <Text allowFontScaling={false} numberOfLines={1} style={[styles.detailText, { fontSize: fs(21), marginLeft: s(8), flexShrink: 1 }]}>
              {current.place}
            </Text>
          </View>
        </View>
      ) : null}
    </View>
  );
};

const styles = StyleSheet.create({
  flex: { flex: 1 },
  row: { flexDirection: 'row', alignItems: 'center' },
  field: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#D3DEF0',
    backgroundColor: '#FFFFFF',
    shadowColor: '#0B2A5B',
    shadowOpacity: 0.07,
    shadowRadius: 6,
    shadowOffset: { width: 0, height: 2 },
    elevation: 2,
  },
  fieldPending: { borderWidth: 1.5, borderColor: '#2F6BC2', backgroundColor: '#2150A0', overflow: 'hidden', shadowColor: '#1E56A0', shadowOpacity: 0.5, shadowRadius: 14, shadowOffset: { width: 0, height: 6 }, elevation: 10 },
  iconBoxPending: { backgroundColor: '#FFFFFF' },
  fieldOpen: { borderColor: '#1E56A0' },
  iconBox: { alignItems: 'center', justifyContent: 'center', backgroundColor: '#E8F0FC' },
  placeholder: { fontFamily: typography.fonts.bold, color: '#FFFFFF', letterSpacing: 0.3 },
  caption: { fontFamily: typography.fonts.medium, color: '#D5E4FA' },
  value: { fontFamily: typography.fonts.bold, color: '#FFFFFF' },
  chip: { flexShrink: 1, maxWidth: '44%', flexDirection: 'row', alignItems: 'center', backgroundColor: 'rgba(255,255,255,0.2)' },
  chipText: { flexShrink: 1, fontFamily: typography.fonts.semibold, color: '#FFFFFF' },
  picker: {
    borderWidth: 2,
    borderColor: '#2150A0',
    backgroundColor: '#F7FAFF',
    overflow: 'hidden',
    shadowColor: '#1E56A0',
    shadowOpacity: 0.5,
    shadowRadius: 18,
    shadowOffset: { width: 0, height: 6 },
    elevation: 8,
  },
  pickerHeader: { backgroundColor: '#2150A0', flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  pickerHeaderHint: { fontFamily: typography.fonts.medium, color: '#D5E4FA' },
  placeholderHint: { fontFamily: typography.fonts.medium, color: '#D5E4FA', marginTop: 1 },
  pickerHeaderText: { fontFamily: typography.fonts.bold, color: '#FFFFFF', letterSpacing: 0.4 },
  pickerRow: { flexDirection: 'row', alignItems: 'center' },
  iconBoxSelected: { backgroundColor: '#D6E4FA' },
  rightCol: { alignItems: 'flex-end', marginLeft: 8 },
  radio: { borderWidth: 2, borderColor: '#7FA3D8', alignItems: 'center', justifyContent: 'center' },
  radioOn: { borderWidth: 0 },
  date: { fontFamily: typography.fonts.medium, color: '#6B7C96' },
  rowDivider: { borderTopWidth: 1, borderTopColor: '#D6E2F5' },
  rowSelected: { backgroundColor: '#E4EDFB' },
  accent: { position: 'absolute', left: 0, top: 0, bottom: 0, backgroundColor: BLUE },
  pickerCase: { fontFamily: typography.fonts.bold, color: NAVY },
  meta: { fontFamily: typography.fonts.regular, color: BODY },
  detail: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', backgroundColor: '#F7F9FE', borderWidth: 1, borderColor: '#E1E8F4' },
  detailText: { fontFamily: typography.fonts.medium, color: NAVY },
});
