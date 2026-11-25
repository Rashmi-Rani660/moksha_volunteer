/** Sewa = spent on the family's service (billed to the client). Individual = the staff member's own spending. */
export type ExpenseKind = 'sewa' | 'individual';

export type ExpenseCategory =
  | 'Transportation'
  | 'Ritual Services'
  | 'Decoration'
  | 'Equipment'
  | 'Documentation'
  | 'Convenience'
  | 'Miscellaneous';

export const CATEGORIES: Array<{ key: ExpenseCategory; emoji: string; bg: string; color: string }> = [
  { key: 'Transportation', emoji: '🚗', bg: '#E9E4FA', color: '#5B3FC0' },
  { key: 'Ritual Services', emoji: '🪔', bg: '#FFF1CC', color: '#B8760A' },
  { key: 'Decoration', emoji: '💐', bg: '#FCE4EE', color: '#C2185B' },
  { key: 'Equipment', emoji: '🧊', bg: '#DDE8FA', color: '#1E56A0' },
  { key: 'Documentation', emoji: '📄', bg: '#D7EFDD', color: '#1B7F3B' },
  { key: 'Convenience', emoji: '🛍️', bg: '#DDF3F3', color: '#0E7C7B' },
  { key: 'Miscellaneous', emoji: '📦', bg: '#ECEFF3', color: '#4A5568' },
];

export const categoryOf = (key: ExpenseCategory) => CATEGORIES.find(c => c.key === key) ?? CATEGORIES[6];

export type PaymentStatus = 'paid' | 'partial' | 'pending';

export interface Expense {
  id: string;
  /** Case (family service) this expense belongs to. */
  caseId: string;
  kind: ExpenseKind;
  title: string;
  category: ExpenseCategory;
  amount: number;
  place: string;
  invoiceNo: string;
  /** Milliseconds since epoch. */
  date: number;
  status: PaymentStatus;
  /** Amount received / paid so far. Equals `amount` when paid, 0 when pending. */
  paidAmount: number;
}

export const KIND_LABEL: Record<ExpenseKind, string> = {
  sewa: 'Sewa Expenses',
  individual: 'Individual Expenses',
};

export const KIND_HINT: Record<ExpenseKind, string> = {
  sewa: 'Spent on the family’s service',
  individual: 'Your own spending',
};

export const STATUS_COLORS: Record<PaymentStatus, { bg: string; color: string; label: string }> = {
  paid: { bg: '#DDF1E2', color: '#1B7F3B', label: 'Paid' },
  partial: { bg: '#E3EBFA', color: '#1E56A0', label: 'Partially Paid' },
  pending: { bg: '#FDE6CF', color: '#E8801C', label: 'Pending' },
};

export const dueOf = (expense: Expense): number => Math.max(expense.amount - expense.paidAmount, 0);

/** 18650 -> "₹ 18,650" (Indian digit grouping). */
export const formatRupees = (amount: number): string => {
  const digits = String(Math.round(amount));
  if (digits.length <= 3) {
    return `₹ ${digits}`;
  }
  const last3 = digits.slice(-3);
  const rest = digits.slice(0, -3).replace(/\B(?=(\d{2})+(?!\d))/g, ',');
  return `₹ ${rest},${last3}`;
};
