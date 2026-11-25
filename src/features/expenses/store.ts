import { useCallback, useSyncExternalStore } from 'react';
import { AppState } from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import { apiClient } from '../../services/api/apiClient';
import { Expense, ExpenseCategory } from './data';
import {
  ApiExpense,
  createExpense,
  editExpense,
  ExpenseInput,
  fetchMyExpenses,
  removeExpense,
  setExpensePayment,
} from '../family/services/caseApiService';

/**
 * Expenses on the Expenses screen (Sewa and Individual), kept in step with the backend
 * (`/cases/mine/expenses`, `/cases/:id/expenses`). Every change is saved on the server first and
 * the list updates from its answer, so what is on screen is what is stored. The functions throw
 * the server's message when it refuses, so the screen can show it.
 */
let expenses: Expense[] = [];
let loaded = false;
const listeners = new Set<() => void>();
const emit = () => listeners.forEach(listener => listener());

const subscribe = (listener: () => void) => {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
};

const fromApi = (api: ApiExpense): Expense => ({
  id: api.id,
  caseId: api.caseId,
  kind: api.kind,
  title: api.title,
  category: api.category as ExpenseCategory,
  amount: api.amount,
  place: api.place,
  invoiceNo: api.invoiceNo,
  date: api.date,
  status: api.status,
  paidAmount: api.paidAmount,
});

const put = (api: ApiExpense) => {
  const next = fromApi(api);
  expenses = expenses.some(item => item.id === next.id)
    ? expenses.map(item => (item.id === next.id ? next : item))
    : [next, ...expenses];
  emit();
};

export const refreshExpenses = async (): Promise<void> => {
  if (!apiClient.hasAuthToken()) {
    return;
  }
  try {
    expenses = (await fetchMyExpenses()).map(fromApi);
    loaded = true;
    emit();
  } catch {
    // Offline: keep the last list.
  }
};

apiClient.onAuthTokenChange(token => {
  if (token) {
    refreshExpenses();
  } else {
    expenses = [];
    loaded = false;
    emit();
  }
});
AppState.addEventListener('change', state => {
  if (state === 'active') {
    refreshExpenses();
  }
});
if (apiClient.hasAuthToken()) {
  refreshExpenses();
}

export const useExpenses = (): Expense[] => useSyncExternalStore(subscribe, () => expenses);
export const useExpensesLoaded = (): boolean => useSyncExternalStore(subscribe, () => loaded);

/** Re-fetches the expenses each time the screen comes into view. */
export const useRefreshExpensesOnFocus = () => {
  useFocusEffect(
    useCallback(() => {
      refreshExpenses();
    }, []),
  );
};

export type ExpenseValues = Omit<ExpenseInput, never>;

export const addExpense = async (caseId: string, values: ExpenseValues): Promise<void> => {
  put(await createExpense(caseId, values));
};

export const updateExpense = async (expense: Expense, values: ExpenseValues): Promise<void> => {
  put(await editExpense(expense.caseId, expense.id, values));
};

/** Records how much has been paid so far (0 = pending, the full amount = paid). */
export const updatePayment = async (expense: Expense, paidAmount: number): Promise<void> => {
  put(await setExpensePayment(expense.caseId, expense.id, paidAmount));
};

export const deleteExpense = async (expense: Expense): Promise<void> => {
  await removeExpense(expense.caseId, expense.id);
  expenses = expenses.filter(item => item.id !== expense.id);
  emit();
};
