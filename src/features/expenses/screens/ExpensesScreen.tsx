import React, { useMemo, useState } from 'react';
import { Alert, KeyboardAvoidingView, Modal, Platform, StyleSheet, Text, TextInput, TouchableOpacity, View } from 'react-native';
import { useNavigation, useRoute } from '@react-navigation/native';
import { MainScreenFrame } from '../../../components/layout/MainScreenFrame';
import { NavigationProp, ScreenRouteProp } from '../../../navigation/types';
import { useFamilyCases } from '../../family/store';
import { useDesignScale } from '../../../theme/responsive';
import { useT } from '../../../i18n';
import { typography } from '../../../theme/typography';
import { formatDate } from '../../tasks/data';
import { ChevronRightIcon, FileTextIcon, PlusIcon } from '../../tasks/components/TaskIcons';
import {
  Expense,
  ExpenseKind,
  KIND_HINT,
  KIND_LABEL,
  PaymentStatus,
  STATUS_COLORS,
  categoryOf,
  dueOf,
  formatRupees,
} from '../data';
import { deleteExpense, updatePayment, useExpenses, useRefreshExpensesOnFocus } from '../store';

const NAVY = '#082855';
const BLUE = '#1E56A0';
const BODY = '#3C4F6B';
const GREEN = '#1B7F3B';
const ORANGE = '#E8801C';

type FilterKey = 'all' | PaymentStatus;

const KINDS: ExpenseKind[] = ['sewa', 'individual'];
const FILTERS: Array<{ key: FilterKey; label: string }> = [
  { key: 'all', label: 'All' },
  { key: 'paid', label: 'Paid' },
  { key: 'partial', label: 'Partially Paid' },
  { key: 'pending', label: 'Pending' },
];
/** Share of the row each filter gets, so long labels (Partially Paid) are not squeezed. */
const TAB_WEIGHT: Record<FilterKey, number> = { all: 0.8, paid: 1, partial: 1.75, pending: 1.35 };
const STATUSES: PaymentStatus[] = ['paid', 'partial', 'pending'];

export const ExpensesScreen: React.FC = () => {
  const navigation = useNavigation<NavigationProp<'Expenses'>>();
  const { s, fst: fs } = useDesignScale();
  const { t } = useT();
  const { params } = useRoute<ScreenRouteProp<'Expenses'>>();
  const familyCase = useFamilyCases().find(item => item.id === params?.caseId);
  const everything = useExpenses();
  useRefreshExpensesOnFocus();
  /** Only the chosen case's expenses. */
  const all = useMemo(
    () => (params?.caseId ? everything.filter(item => item.caseId === params.caseId) : everything),
    [everything, params?.caseId],
  );

  const [kind, setKind] = useState<ExpenseKind>('sewa');
  const [filter, setFilter] = useState<FilterKey>('all');
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [editStatus, setEditStatus] = useState<PaymentStatus>('pending');
  const [editPaid, setEditPaid] = useState('');

  const section = useMemo(() => all.filter(item => item.kind === kind), [all, kind]);

  const counts = useMemo(() => {
    const result: Record<FilterKey, number> = { all: section.length, paid: 0, partial: 0, pending: 0 };
    section.forEach(item => {
      result[item.status] += 1;
    });
    return result;
  }, [section]);

  const totals = useMemo(() => {
    const total = section.reduce((acc, item) => acc + item.amount, 0);
    const paid = section.reduce((acc, item) => acc + item.paidAmount, 0);
    return { total, paid, due: total - paid };
  }, [section]);

  const visible = section.filter(item => filter === 'all' || item.status === filter);
  const selected = all.find(item => item.id === selectedId) ?? null;

  const kindCount = (k: ExpenseKind) => all.filter(item => item.kind === k).length;

  const open = (item: Expense) => {
    setSelectedId(item.id);
    setEditStatus(item.status);
    setEditPaid(item.status === 'partial' ? String(item.paidAmount) : '');
  };

  const closeSheet = () => setSelectedId(null);

  const failed = (err: any) =>
    Alert.alert(t('Could not update the expense'), err?.message ?? t('Please check your connection and try again.'));

  const savePayment = async () => {
    if (!selected) {
      return;
    }
    let paidAmount = editStatus === 'paid' ? selected.amount : 0;
    if (editStatus === 'partial') {
      paidAmount = Number(editPaid);
      if (!paidAmount || paidAmount <= 0 || paidAmount >= selected.amount) {
        Alert.alert(t('Invalid paid amount'), t('Paid amount must be more than 0 and less than the total.'));
        return;
      }
    }
    try {
      await updatePayment(selected, paidAmount);
      closeSheet();
    } catch (err) {
      failed(err);
    }
  };

  const editSelected = () => {
    if (!selected) {
      return;
    }
    const id = selected.id;
    closeSheet();
    navigation.navigate('AddExpense', { id, caseId: params?.caseId });
  };

  const remove = () => {
    if (!selected) {
      return;
    }
    Alert.alert(t('Delete this expense?'), t(selected.title), [
      { text: t('Cancel'), style: 'cancel' },
      {
        text: t('Delete'),
        style: 'destructive',
        onPress: async () => {
          try {
            await deleteExpense(selected);
            closeSheet();
          } catch (err) {
            failed(err);
          }
        },
      },
    ]);
  };

  const stats = [
    { key: 'total', label: 'Total', value: totals.total, bg: '#EEF3FC', border: '#DCE6F7', color: NAVY },
    { key: 'paid', label: 'Paid', value: totals.paid, bg: '#EEF8F0', border: '#D2EBD8', color: GREEN },
    { key: 'due', label: 'Balance Due', value: totals.due, bg: '#FFF6E8', border: '#F6E2BE', color: ORANGE },
  ];

  return (
    <MainScreenFrame
      hideGreeting
      onBack={() => navigation.goBack()}
      title={t('Expenses')}
      subtitle={t('Track Sewa and your individual expenses')}
      active="home"
      headerRight={
        <TouchableOpacity
          activeOpacity={0.85}
          onPress={() => navigation.navigate('AddExpense', { kind, caseId: params?.caseId })}
          accessibilityRole="button"
          accessibilityLabel={t('Add Expense')}
          style={[styles.addButton, { height: s(60), borderRadius: s(12), paddingHorizontal: s(14) }]}
        >
          <PlusIcon size={s(26)} />
          <Text allowFontScaling={false} numberOfLines={1} style={[styles.addText, { fontSize: fs(22), marginLeft: s(8) }]}>
            {t('Add Expense')}
          </Text>
        </TouchableOpacity>
      }
    >
      {familyCase && (
        <View style={[styles.caseChip, { borderRadius: s(14), paddingVertical: s(10), paddingHorizontal: s(14), marginBottom: s(12) }]}>
          <Text allowFontScaling={false} numberOfLines={1} style={[styles.caseChipText, { fontSize: fs(22) }]}>
            {familyCase.caseNo}  •  {t(familyCase.family)}
          </Text>
        </View>
      )}

      {/* Two sections */}
      <View style={[styles.row, { columnGap: s(10) }]}>
        {KINDS.map(item => {
          const active = item === kind;
          return (
            <TouchableOpacity
              key={item}
              activeOpacity={0.85}
              onPress={() => {
                setKind(item);
                setFilter('all');
              }}
              accessibilityRole="button"
              accessibilityState={{ selected: active }}
              style={[
                styles.kind,
                { minHeight: s(100), borderRadius: s(14), paddingHorizontal: s(8) },
                active && styles.kindActive,
              ]}
            >
              <Text allowFontScaling={false} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.7} style={[styles.kindTitle, { fontSize: fs(27), color: active ? '#FFFFFF' : NAVY }]}>
                {t(KIND_LABEL[item])} ({kindCount(item)})
              </Text>
              <Text allowFontScaling={false} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.7} style={[styles.kindHint, { fontSize: fs(20), color: active ? '#D6E1F5' : BODY }]}>
                {t(KIND_HINT[item])}
              </Text>
            </TouchableOpacity>
          );
        })}
      </View>

      {/* Totals for the open section */}
      <View style={[styles.row, { marginTop: s(12), columnGap: s(8) }]}>
        {stats.map(stat => (
          <View key={stat.key} style={[styles.stat, { backgroundColor: stat.bg, borderColor: stat.border, borderRadius: s(14), paddingVertical: s(12), paddingHorizontal: s(6) }]}>
            <Text allowFontScaling={false} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.7} style={[styles.statLabel, { fontSize: fs(19) }]}>
              {t(stat.label)}
            </Text>
            <Text allowFontScaling={false} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.6} style={[styles.statValue, { fontSize: fs(27), lineHeight: fs(34), color: stat.color }]}>
              {formatRupees(stat.value)}
            </Text>
          </View>
        ))}
      </View>

      {/* Payment status filter */}
      <View style={[styles.row, { marginTop: s(14), columnGap: s(8) }]}>
        {FILTERS.map(tab => {
          const active = filter === tab.key;
          return (
            <TouchableOpacity
              key={tab.key}
              activeOpacity={0.8}
              onPress={() => setFilter(tab.key)}
              accessibilityRole="button"
              accessibilityState={{ selected: active }}
              style={[
                styles.tab,
                { flex: TAB_WEIGHT[tab.key], height: s(70), borderRadius: s(35), paddingHorizontal: s(8) },
                active && styles.tabActive,
              ]}
            >
              <Text
                allowFontScaling={false}
                numberOfLines={1}
                adjustsFontSizeToFit
                minimumFontScale={0.6}
                style={[styles.tabText, { flexShrink: 1, fontSize: fs(25) }, active && { color: '#FFFFFF' }]}
              >
                {t(tab.label)}
              </Text>
              <View style={[styles.tabBadge, { minWidth: s(36), height: s(36), borderRadius: s(18), marginLeft: s(6), backgroundColor: active ? '#FFFFFF' : '#E3EBFA' }]}>
                <Text allowFontScaling={false} style={[styles.tabBadgeText, { fontSize: fs(20), color: active ? NAVY : BLUE }]}>
                  {counts[tab.key]}
                </Text>
              </View>
            </TouchableOpacity>
          );
        })}
      </View>

      {visible.length === 0 && (
        <Text allowFontScaling={false} style={[styles.empty, { fontSize: fs(22), marginTop: s(30) }]}>
          {t('No expenses found.')}
        </Text>
      )}
      {visible.map(item => {
        const status = STATUS_COLORS[item.status];
        return (
          <TouchableOpacity
            key={item.id}
            activeOpacity={0.85}
            onPress={() => open(item)}
            accessibilityRole="button"
            accessibilityLabel={t(item.title)}
            style={[styles.card, { marginTop: s(12), borderRadius: s(16), padding: s(14) }]}
          >
            <View style={styles.flex}>
              <Text allowFontScaling={false} numberOfLines={1} style={[styles.title, { fontSize: fs(25), lineHeight: fs(31) }]}>
                {t(item.title)}
              </Text>
              <View style={[styles.catPill, { backgroundColor: categoryOf(item.category).bg, borderRadius: s(14), paddingHorizontal: s(12), paddingVertical: s(3), marginTop: s(6) }]}>
                <Text allowFontScaling={false} numberOfLines={1} style={[styles.statusText, { fontSize: fs(17), color: categoryOf(item.category).color }]}>
                  {categoryOf(item.category).emoji} {t(item.category)}
                </Text>
              </View>
              <View style={[styles.line, { marginTop: s(6) }]}>
                <FileTextIcon size={s(22)} color={NAVY} />
                <Text allowFontScaling={false} numberOfLines={1} style={[styles.detail, { fontSize: fs(18), marginLeft: s(8) }]}>
                  {t('Invoice')}: {item.invoiceNo}
                </Text>
              </View>
              {item.status === 'partial' && (
                <Text allowFontScaling={false} numberOfLines={1} style={[styles.partial, { fontSize: fs(18), marginTop: s(8) }]}>
                  {t('Paid')} {formatRupees(item.paidAmount)}  •  {t('Due')} {formatRupees(dueOf(item))}
                </Text>
              )}
            </View>
            <View style={[styles.right, { marginLeft: s(8) }]}>
              <Text allowFontScaling={false} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.7} style={[styles.amount, { fontSize: fs(26), lineHeight: fs(32) }]}>
                {formatRupees(item.amount)}
              </Text>
              <View style={[styles.statusPill, { backgroundColor: status.bg, borderRadius: s(10), paddingHorizontal: s(8), height: s(48), marginTop: s(8) }]}>
                <Text allowFontScaling={false} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.7} style={[styles.statusText, { fontSize: fs(18), color: status.color }]}>
                  {t(status.label)}
                </Text>
              </View>
            </View>
            <ChevronRightIcon size={s(24)} color={NAVY} />
          </TouchableOpacity>
        );
      })}

      {/* Details and payment update */}
      <Modal visible={!!selected} transparent animationType="fade" onRequestClose={closeSheet}>
        <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={styles.backdrop}>
          {selected && (
            <View style={[styles.sheet, { borderRadius: s(20), padding: s(18) }]}>
              <Text allowFontScaling={false} style={[styles.title, { fontSize: fs(31), lineHeight: fs(38) }]}>
                {t(selected.title)}
              </Text>
              <Text allowFontScaling={false} style={[styles.kindHint, { fontSize: fs(21), color: BODY, textAlign: 'left', marginTop: s(2) }]}>
                {t(KIND_LABEL[selected.kind])}
              </Text>
              {[
                ['Category', t(selected.category)],
                ['Amount', formatRupees(selected.amount)],
                ['Place', selected.place],
                ['Invoice Number', selected.invoiceNo],
                ['Date', formatDate(selected.date)],
              ].map(([label, value]) => (
                <View key={label} style={[styles.detailRow, { marginTop: s(8) }]}>
                  <Text allowFontScaling={false} style={[styles.detailLabel, { fontSize: fs(23) }]}>
                    {t(label)}
                  </Text>
                  <Text allowFontScaling={false} style={[styles.detailValue, { fontSize: fs(24) }]}>
                    {value}
                  </Text>
                </View>
              ))}

              <Text allowFontScaling={false} style={[styles.detailLabel, { fontSize: fs(24), marginTop: s(16) }]}>
                {t('Payment Status')}
              </Text>
              <View style={[styles.row, { marginTop: s(8), columnGap: s(8) }]}>
                {STATUSES.map(item => {
                  const on = item === editStatus;
                  return (
                    <TouchableOpacity
                      key={item}
                      activeOpacity={0.85}
                      onPress={() => setEditStatus(item)}
                      accessibilityRole="button"
                      accessibilityState={{ selected: on }}
                      style={[styles.statusChip, { height: s(72), borderRadius: s(36) }, on && styles.tabActive]}
                    >
                      <Text allowFontScaling={false} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.7} style={[styles.tabText, { fontSize: fs(24) }, on && { color: '#FFFFFF' }]}>
                        {t(STATUS_COLORS[item].label)}
                      </Text>
                    </TouchableOpacity>
                  );
                })}
              </View>
              {editStatus === 'partial' && (
                <TextInput
                  allowFontScaling={false}
                  value={editPaid}
                  onChangeText={v => setEditPaid(v.replace(/[^0-9]/g, ''))}
                  placeholder={t('Amount paid so far (₹)')}
                  placeholderTextColor="#9AA6B8"
                  keyboardType="number-pad"
                  maxLength={7}
                  style={[styles.input, { height: s(62), borderRadius: s(12), paddingHorizontal: s(14), fontSize: fs(24), marginTop: s(10) }]}
                />
              )}

              <View style={[styles.row, { marginTop: s(20), columnGap: s(8) }]}>
                <TouchableOpacity activeOpacity={0.85} onPress={editSelected} accessibilityRole="button" style={[styles.outlineButton, { height: s(66), borderRadius: s(14) }]}>
                  <Text allowFontScaling={false} numberOfLines={1} style={[styles.outlineText, { fontSize: fs(23) }]}>
                    {t('Edit')}
                  </Text>
                </TouchableOpacity>
                <TouchableOpacity activeOpacity={0.85} onPress={remove} accessibilityRole="button" style={[styles.deleteButton, { height: s(66), borderRadius: s(14) }]}>
                  <Text allowFontScaling={false} numberOfLines={1} style={[styles.deleteText, { fontSize: fs(23) }]}>
                    {t('Delete')}
                  </Text>
                </TouchableOpacity>
                <TouchableOpacity activeOpacity={0.85} onPress={closeSheet} accessibilityRole="button" style={[styles.outlineButton, { height: s(66), borderRadius: s(14) }]}>
                  <Text allowFontScaling={false} numberOfLines={1} style={[styles.outlineText, { fontSize: fs(23) }]}>
                    {t('Close')}
                  </Text>
                </TouchableOpacity>
              </View>
              <TouchableOpacity activeOpacity={0.85} onPress={savePayment} accessibilityRole="button" style={[styles.solidButton, { height: s(68), borderRadius: s(14), marginTop: s(10) }]}>
                <Text allowFontScaling={false} numberOfLines={1} style={[styles.solidText, { fontSize: fs(24) }]}>
                  {t('Save Payment')}
                </Text>
              </TouchableOpacity>
            </View>
          )}
        </KeyboardAvoidingView>
      </Modal>
    </MainScreenFrame>
  );
};

const styles = StyleSheet.create({
  flex: { flex: 1 },
  caseChip: { backgroundColor: '#EAF0FB', borderWidth: 1, borderColor: '#D6E1F5' },
  caseChipText: { fontFamily: typography.fonts.semibold, color: NAVY },
  row: { flexDirection: 'row' },
  addButton: { flexDirection: 'row', alignItems: 'center', backgroundColor: NAVY },
  addText: { fontFamily: typography.fonts.semibold, color: '#FFFFFF' },
  kind: { flex: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: '#F1F5FD', borderWidth: 1, borderColor: '#D6E1F5' },
  kindActive: { backgroundColor: NAVY, borderColor: NAVY },
  kindTitle: { fontFamily: typography.fonts.semibold, textAlign: 'center' },
  kindHint: { fontFamily: typography.fonts.regular, textAlign: 'center' },
  stat: { flex: 1, alignItems: 'center', borderWidth: 1 },
  statLabel: { fontFamily: typography.fonts.regular, color: NAVY, textAlign: 'center' },
  statValue: { fontFamily: typography.fonts.bold, textAlign: 'center' },
  tab: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', backgroundColor: '#F1F5FC', borderWidth: 1, borderColor: '#E1E8F4' },
  tabActive: { backgroundColor: NAVY, borderColor: NAVY },
  tabText: { fontFamily: typography.fonts.medium, color: NAVY },
  tabBadge: { alignItems: 'center', justifyContent: 'center', paddingHorizontal: 6 },
  tabBadgeText: { fontFamily: typography.fonts.semibold },
  empty: { fontFamily: typography.fonts.medium, color: BODY, textAlign: 'center' },
  card: { flexDirection: 'row', alignItems: 'center', borderWidth: 1, borderColor: '#E1E8F4', backgroundColor: '#FAFBFF' },
  title: { fontFamily: typography.fonts.bold, color: NAVY },
  catPill: { alignSelf: 'flex-start' },
  line: { flexDirection: 'row', alignItems: 'center' },
  detail: { flexShrink: 1, fontFamily: typography.fonts.regular, color: BLUE },
  partial: { fontFamily: typography.fonts.medium, color: ORANGE },
  right: { width: '31%', alignItems: 'flex-start' },
  amount: { fontFamily: typography.fonts.bold, color: NAVY, alignSelf: 'stretch' },
  statusPill: { alignSelf: 'stretch', alignItems: 'center', justifyContent: 'center' },
  statusText: { fontFamily: typography.fonts.semibold },
  backdrop: { flex: 1, backgroundColor: 'rgba(8,40,85,0.45)', justifyContent: 'center', paddingHorizontal: 16 },
  sheet: { backgroundColor: '#FFFFFF' },
  detailRow: { flexDirection: 'row', justifyContent: 'space-between' },
  detailLabel: { fontFamily: typography.fonts.medium, color: BODY },
  detailValue: { flexShrink: 1, marginLeft: 12, fontFamily: typography.fonts.semibold, color: NAVY, textAlign: 'right' },
  statusChip: { flex: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: '#F1F5FC', borderWidth: 1, borderColor: '#E1E8F4', paddingHorizontal: 6 },
  input: { borderWidth: 1, borderColor: '#D6E1F5', backgroundColor: '#F7F9FE', color: NAVY, fontFamily: typography.fonts.regular },
  deleteButton: { flex: 1, alignItems: 'center', justifyContent: 'center', borderWidth: 1.5, borderColor: '#D32F2F' },
  deleteText: { fontFamily: typography.fonts.semibold, color: '#D32F2F' },
  outlineButton: { flex: 1, alignItems: 'center', justifyContent: 'center', borderWidth: 1.5, borderColor: NAVY },
  outlineText: { fontFamily: typography.fonts.semibold, color: NAVY },
  solidButton: { alignSelf: 'stretch', alignItems: 'center', justifyContent: 'center', backgroundColor: NAVY },
  solidText: { fontFamily: typography.fonts.semibold, color: '#FFFFFF' },
});
