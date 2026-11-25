import React, { useState } from 'react';
import { Alert, StyleSheet, Text, TextInput, TouchableOpacity, View } from 'react-native';
import { useNavigation, useRoute, RouteProp } from '@react-navigation/native';
import { MainScreenFrame } from '../../../components/layout/MainScreenFrame';
import { NavigationProp, RootStackParamList } from '../../../navigation/types';
import { useDesignScale } from '../../../theme/responsive';
import { useT } from '../../../i18n';
import { typography } from '../../../theme/typography';
import { ChevronRightIcon } from '../../tasks/components/TaskIcons';
import { CATEGORIES, ExpenseCategory, categoryOf, ExpenseKind, KIND_HINT, KIND_LABEL, PaymentStatus, STATUS_COLORS, formatRupees } from '../data';
import { addExpense, updateExpense, useExpenses } from '../store';
import { CaseSelector } from '../../family/components/CaseSelector';
import { useFamilyCases } from '../../family/store';

const NAVY = '#082855';
const BODY = '#3C4F6B';

const pad = (n: number) => String(n).padStart(2, '0');
const dateText = (ms: number) => {
  const d = new Date(ms);
  return `${pad(d.getDate())}/${pad(d.getMonth() + 1)}/${d.getFullYear()}`;
};
const todayText = () => dateText(Date.now());

/** "26/10/2026" -> ms, or null when it is not a real date. */
const parseDate = (text: string): number | null => {
  const m = /^(\d{1,2})\/(\d{1,2})\/(\d{4})$/.exec(text.trim());
  if (!m) {
    return null;
  }
  const [day, month, year] = [Number(m[1]), Number(m[2]), Number(m[3])];
  const d = new Date(year, month - 1, day, 12, 0);
  return d.getFullYear() === year && d.getMonth() === month - 1 && d.getDate() === day ? d.getTime() : null;
};

const KINDS: ExpenseKind[] = ['sewa', 'individual'];
const STATUSES: PaymentStatus[] = ['paid', 'partial', 'pending'];

/** Form to add a new expense, or (with an `id` param) to edit an existing one. */
export const AddExpenseScreen: React.FC = () => {
  const navigation = useNavigation<NavigationProp<'AddExpense'>>();
  const route = useRoute<RouteProp<RootStackParamList, 'AddExpense'>>();
  const { s, fst: fs } = useDesignScale();
  const { t } = useT();

  const editing = useExpenses().find(item => item.id === route.params?.id);
  // An expense belongs to a case: the one it was opened for, else the volunteer picks.
  const cases = useFamilyCases();
  const [caseIndex, setCaseIndex] = useState(Math.max(cases.findIndex(item => item.id === (editing?.caseId ?? route.params?.caseId)), 0));
  const [saving, setSaving] = useState(false);

  const [kind, setKind] = useState<ExpenseKind>(editing?.kind ?? route.params?.kind ?? 'sewa');
  const [title, setTitle] = useState(editing?.title ?? '');
  const [menuOpen, setMenuOpen] = useState(false);
  const [category, setCategory] = useState<ExpenseCategory | null>(editing?.category ?? null);
  const [amount, setAmount] = useState(editing ? String(editing.amount) : '');
  const [place, setPlace] = useState(editing?.place ?? '');
  const [invoiceNo, setInvoiceNo] = useState(editing?.invoiceNo ?? '');
  const [dateValue, setDateValue] = useState(editing ? dateText(editing.date) : todayText());
  const [status, setStatus] = useState<PaymentStatus>(editing?.status ?? 'pending');
  const [paid, setPaid] = useState(editing?.status === 'partial' ? String(editing.paidAmount) : '');

  const save = async () => {
    if (saving) {
      return;
    }
    const caseId = editing?.caseId ?? cases[caseIndex]?.id;
    if (!caseId) {
      Alert.alert(t('No case selected'), t('Expenses are recorded against a case. Ask the office to assign you a case task first.'));
      return;
    }
    if (!category) {
      Alert.alert(t('Category is required'), t('Please choose a category.'));
      return;
    }
    if (title.trim().length < 3) {
      Alert.alert(t('Description is required'), t('Please enter what the expense was for.'));
      return;
    }
    const total = Number(amount);
    if (!total || total <= 0) {
      Alert.alert(t('Invalid amount'), t('Please enter the amount in rupees.'));
      return;
    }
    if (place.trim().length < 2) {
      Alert.alert(t('Place is required'), t('Please enter where the expense was made.'));
      return;
    }
    if (invoiceNo.trim().length < 2) {
      Alert.alert(t('Invoice number is required'), t('Please enter the invoice or bill number.'));
      return;
    }
    const date = parseDate(dateValue);
    if (date === null) {
      Alert.alert(t('Invalid date'), t('Please enter the date as DD/MM/YYYY.'));
      return;
    }
    let paidAmount = status === 'paid' ? total : 0;
    if (status === 'partial') {
      paidAmount = Number(paid);
      if (!paidAmount || paidAmount <= 0 || paidAmount >= total) {
        Alert.alert(t('Invalid paid amount'), t('Paid amount must be more than 0 and less than the total.'));
        return;
      }
    }
    const values = {
      kind,
      title: title.trim(),
      category,
      amount: total,
      place: place.trim(),
      invoiceNo: invoiceNo.trim(),
      date,
      paidAmount,
    };
    setSaving(true);
    try {
      if (editing) {
        await updateExpense(editing, values);
      } else {
        await addExpense(caseId, values);
      }
      navigation.goBack();
    } catch (err: any) {
      Alert.alert(t('Could not save the expense'), err?.message ?? t('Please check your connection and try again.'));
    } finally {
      setSaving(false);
    }
  };

  const numeric = (set: (v: string) => void) => (v: string) => set(v.replace(/[^0-9]/g, ''));

  const fields = [
    { key: 'title', label: 'Description', value: title, set: setTitle, placeholder: 'e.g. Fuel for pickup vehicle', type: 'default' as const, max: 50 },
    { key: 'amount', label: 'Amount (₹)', value: amount, set: numeric(setAmount), placeholder: 'e.g. 1200', type: 'number-pad' as const, max: 7 },
    { key: 'place', label: 'Place', value: place, set: setPlace, placeholder: 'e.g. Varanasi, Uttar Pradesh', type: 'default' as const, max: 60 },
    { key: 'invoice', label: 'Invoice Number', value: invoiceNo, set: setInvoiceNo, placeholder: 'e.g. INV-2026-0150', type: 'default' as const, max: 30 },
    { key: 'date', label: 'Date (DD/MM/YYYY)', value: dateValue, set: (v: string) => setDateValue(v.replace(/[^0-9/]/g, '')), placeholder: 'DD/MM/YYYY', type: 'numbers-and-punctuation' as const, max: 10 },
  ];

  const chip = (selected: boolean) => ({
    backgroundColor: selected ? NAVY : '#F1F5FD',
    borderColor: selected ? NAVY : '#D6E1F5',
  });

  return (
    <MainScreenFrame
      hideGreeting
      onBack={() => navigation.goBack()}
      title={t(editing ? 'Edit Expense' : 'Add Expense')}
      subtitle={t(editing ? 'Change the details and save' : 'Enter the expense and payment details')}
      active="home"
    >
      {!editing && !route.params?.caseId && cases.length > 1 && (
        <CaseSelector cases={cases} selectedIndex={caseIndex} onSelect={setCaseIndex} initiallyPicked />
      )}
      <Text allowFontScaling={false} style={[styles.label, { fontSize: fs(22), marginTop: s(10) }]}>
        {t('Expense Type')}
      </Text>
      <View style={[styles.row, { marginTop: s(8), columnGap: s(10) }]}>
        {KINDS.map(item => {
          const selected = item === kind;
          return (
            <TouchableOpacity
              key={item}
              activeOpacity={0.85}
              onPress={() => setKind(item)}
              accessibilityRole="button"
              accessibilityState={{ selected }}
              style={[styles.kind, { minHeight: s(100), borderRadius: s(14), paddingHorizontal: s(8) }, chip(selected)]}
            >
              <Text allowFontScaling={false} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.7} style={[styles.kindTitle, { fontSize: fs(26), color: selected ? '#FFFFFF' : NAVY }]}>
                {t(KIND_LABEL[item])}
              </Text>
              <Text allowFontScaling={false} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.7} style={[styles.kindHint, { fontSize: fs(20), color: selected ? '#D6E1F5' : BODY }]}>
                {t(KIND_HINT[item])}
              </Text>
            </TouchableOpacity>
          );
        })}
      </View>

      <Text allowFontScaling={false} style={[styles.label, { fontSize: fs(22), marginTop: s(16) }]}>
        {t('Category')}
      </Text>
      <TouchableOpacity
        activeOpacity={0.85}
        onPress={() => setMenuOpen(open => !open)}
        accessibilityRole="button"
        accessibilityLabel={t('Category')}
        accessibilityState={{ expanded: menuOpen }}
        style={[styles.select, { height: s(74), borderRadius: s(12), paddingHorizontal: s(14), marginTop: s(6) }]}
      >
        <Text allowFontScaling={false} style={[styles.selectText, { fontSize: fs(27) }, !category && { color: '#9AA6B8' }]}>
          {category ? `${categoryOf(category).emoji}  ${t(category)}` : t('Select Category')}
        </Text>
        <View style={{ transform: [{ rotate: menuOpen ? '-90deg' : '90deg' }] }}>
          <ChevronRightIcon size={s(28)} color={NAVY} />
        </View>
      </TouchableOpacity>
      {menuOpen && (
        <View style={[styles.menu, { borderRadius: s(12), marginTop: s(6) }]}>
          {CATEGORIES.map((item, index) => {
            const on = item.key === category;
            return (
              <TouchableOpacity
                key={item.key}
                activeOpacity={0.8}
                onPress={() => {
                  setCategory(item.key);
                  setMenuOpen(false);
                }}
                accessibilityRole="button"
                accessibilityState={{ selected: on }}
                style={[styles.menuItem, { height: s(68), paddingHorizontal: s(14) }, index > 0 && styles.menuDivider, on && { backgroundColor: '#E9F0FC' }]}
              >
                <Text allowFontScaling={false} style={[styles.selectText, { fontSize: fs(26) }, on && { fontFamily: typography.fonts.semibold }]}>
                  {item.emoji}  {t(item.key)}
                </Text>
              </TouchableOpacity>
            );
          })}
        </View>
      )}

      {fields.map(field => (
        <View key={field.key} style={{ marginTop: s(14) }}>
          <Text allowFontScaling={false} style={[styles.label, { fontSize: fs(22) }]}>
            {t(field.label)}
          </Text>
          <TextInput
            allowFontScaling={false}
            value={field.value}
            onChangeText={field.set}
            placeholder={t(field.placeholder)}
            placeholderTextColor="#9AA6B8"
            keyboardType={field.type}
            maxLength={field.max}
            style={[styles.input, { height: s(66), borderRadius: s(12), paddingHorizontal: s(14), fontSize: fs(24), marginTop: s(6) }]}
          />
        </View>
      ))}

      <Text allowFontScaling={false} style={[styles.label, { fontSize: fs(22), marginTop: s(16) }]}>
        {t('Payment Status')}
      </Text>
      <View style={[styles.row, { marginTop: s(8), columnGap: s(8) }]}>
        {STATUSES.map(item => {
          const selected = item === status;
          return (
            <TouchableOpacity
              key={item}
              activeOpacity={0.85}
              onPress={() => setStatus(item)}
              accessibilityRole="button"
              accessibilityState={{ selected }}
              style={[styles.status, { height: s(76), borderRadius: s(38) }, chip(selected)]}
            >
              <Text allowFontScaling={false} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.7} style={[styles.statusText, { fontSize: fs(25), color: selected ? '#FFFFFF' : NAVY }]}>
                {t(STATUS_COLORS[item].label)}
              </Text>
            </TouchableOpacity>
          );
        })}
      </View>

      {status === 'partial' && (
        <View style={{ marginTop: s(14) }}>
          <Text allowFontScaling={false} style={[styles.label, { fontSize: fs(22) }]}>
            {t('Amount Paid So Far (₹)')}
          </Text>
          <TextInput
            allowFontScaling={false}
            value={paid}
            onChangeText={numeric(setPaid)}
            placeholder={t('e.g. 500')}
            placeholderTextColor="#9AA6B8"
            keyboardType="number-pad"
            maxLength={7}
            style={[styles.input, { height: s(66), borderRadius: s(12), paddingHorizontal: s(14), fontSize: fs(24), marginTop: s(6) }]}
          />
          {Number(amount) > 0 && Number(paid) > 0 && Number(paid) < Number(amount) && (
            <Text allowFontScaling={false} style={[styles.hint, { fontSize: fs(19), marginTop: s(6) }]}>
              {t('Balance due')}: {formatRupees(Number(amount) - Number(paid))}
            </Text>
          )}
        </View>
      )}

      <View style={[styles.row, { marginTop: s(26), columnGap: s(10) }]}>
        <TouchableOpacity activeOpacity={0.85} onPress={() => navigation.goBack()} accessibilityRole="button" style={[styles.outlineButton, { height: s(68), borderRadius: s(14) }]}>
          <Text allowFontScaling={false} style={[styles.outlineText, { fontSize: fs(24) }]}>
            {t('Cancel')}
          </Text>
        </TouchableOpacity>
        <TouchableOpacity activeOpacity={0.85} onPress={save} accessibilityRole="button" style={[styles.solidButton, { height: s(68), borderRadius: s(14) }]}>
          <Text allowFontScaling={false} style={[styles.solidText, { fontSize: fs(24) }]}>
            {t(editing ? 'Save Changes' : 'Save Expense')}
          </Text>
        </TouchableOpacity>
      </View>
    </MainScreenFrame>
  );
};

const styles = StyleSheet.create({
  row: { flexDirection: 'row' },
  select: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', borderWidth: 1, borderColor: '#D6E1F5', backgroundColor: '#F7F9FE' },
  selectText: { fontFamily: typography.fonts.medium, color: NAVY },
  menu: { borderWidth: 1, borderColor: '#D6E1F5', backgroundColor: '#FFFFFF', overflow: 'hidden' },
  menuItem: { justifyContent: 'center' },
  menuDivider: { borderTopWidth: 1, borderTopColor: '#E8EEF8' },
  kind: { flex: 1, alignItems: 'center', justifyContent: 'center', borderWidth: 1 },
  kindTitle: { fontFamily: typography.fonts.semibold, textAlign: 'center' },
  kindHint: { fontFamily: typography.fonts.regular, textAlign: 'center' },
  status: { flex: 1, alignItems: 'center', justifyContent: 'center', borderWidth: 1, paddingHorizontal: 6 },
  statusText: { fontFamily: typography.fonts.semibold },
  label: { fontFamily: typography.fonts.medium, color: BODY },
  hint: { fontFamily: typography.fonts.medium, color: '#E8801C' },
  input: { borderWidth: 1, borderColor: '#D6E1F5', backgroundColor: '#F7F9FE', color: NAVY, fontFamily: typography.fonts.regular },
  outlineButton: { flex: 1, alignItems: 'center', justifyContent: 'center', borderWidth: 1.5, borderColor: NAVY },
  outlineText: { fontFamily: typography.fonts.semibold, color: NAVY },
  solidButton: { flex: 1.4, alignItems: 'center', justifyContent: 'center', backgroundColor: NAVY },
  solidText: { fontFamily: typography.fonts.semibold, color: '#FFFFFF' },
});
