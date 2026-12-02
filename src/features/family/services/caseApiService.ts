/**
 * Case API Service
 *
 * Family Support cases, expenses and documents for the signed-in volunteer.
 * Every function maps to a route in moksha-backend-v1 (modules/case).
 */
import { apiClient } from '../../../services/api/apiClient';
import { ENDPOINTS } from '../../../services/api/endpoints';

// ─── Types ───────────────────────────────────────────────────────────────────

export interface ApiFamilyContact {
  id: string;
  name: string;
  relationship: string;
  phone: string;
  mainCoordinator?: boolean;
  category: 'primary' | 'alternate' | 'emergency';
}

export interface ApiFamilyCase {
  id: string;
  caseNo: string;
  family: string;
  status: string;
  /** Service date as epoch milliseconds, when known. */
  dateAt?: number;
  place: string;
  contacts: ApiFamilyContact[];
}

export interface ApiExpense {
  id: string;
  caseId: string;
  kind: 'sewa' | 'individual';
  title: string;
  category: string;
  amount: number;
  paidAmount: number;
  place: string;
  invoiceNo: string;
  date: number;
  status: 'paid' | 'partial' | 'pending';
}

export interface ExpenseInput {
  kind: 'sewa' | 'individual';
  title: string;
  category: string;
  amount: number;
  paidAmount: number;
  place: string;
  invoiceNo: string;
  /** Epoch milliseconds. */
  date: number;
}

export interface ApiCaseDocument {
  id: string;
  caseId: string;
  kind: 'document' | 'photo' | 'video';
  name: string;
  size?: number;
  uri: string;
  at: number;
  status?: 'verified' | 'processing';
  durationSec?: number;
  isShared?: boolean;
  /** Backend id of the person who uploaded it (My Uploads shows only mine). */
  uploadedBy?: string;
  source?: string;
  taskId?: string;
  taskTitle?: string;
  /** Document ID, e.g. NOC/26-27/11/001. Files stored before IDs existed have none. */
  docNo?: string;
  /** What kind of document it is, e.g. police_noc. */
  docKind?: string;
  /** Readable kind, e.g. "Police NOC". */
  docLabel?: string;
}

// ─── Cases ────────────────────────────────────────────────────────────────────

export async function fetchMyCases(): Promise<ApiFamilyCase[]> {
  const response = await apiClient.get<ApiFamilyCase[]>(ENDPOINTS.CASES.MINE);
  return response.data ?? [];
}

// ─── Expenses ─────────────────────────────────────────────────────────────────

export async function fetchMyExpenses(): Promise<ApiExpense[]> {
  const response = await apiClient.get<ApiExpense[]>(ENDPOINTS.CASES.MY_EXPENSES);
  return response.data ?? [];
}

export async function createExpense(caseId: string, input: ExpenseInput): Promise<ApiExpense> {
  const response = await apiClient.post<ApiExpense>(ENDPOINTS.CASES.EXPENSES(caseId), input);
  return response.data;
}

export async function editExpense(caseId: string, expenseId: string, input: ExpenseInput): Promise<ApiExpense> {
  const response = await apiClient.put<ApiExpense>(ENDPOINTS.CASES.EXPENSE(caseId, expenseId), input);
  return response.data;
}

export async function setExpensePayment(caseId: string, expenseId: string, paidAmount: number): Promise<ApiExpense> {
  const response = await apiClient.patch<ApiExpense>(ENDPOINTS.CASES.EXPENSE_PAYMENT(caseId, expenseId), { paidAmount });
  return response.data;
}

export async function removeExpense(caseId: string, expenseId: string): Promise<void> {
  await apiClient.delete(ENDPOINTS.CASES.EXPENSE(caseId, expenseId));
}

// ─── Documents ────────────────────────────────────────────────────────────────

export async function fetchCaseDocuments(caseId: string): Promise<ApiCaseDocument[]> {
  const response = await apiClient.get<ApiCaseDocument[]>(ENDPOINTS.CASES.DOCUMENTS(caseId));
  return response.data ?? [];
}

export async function uploadCaseDocument(
  caseId: string,
  file: { uri: string; name: string; type: string },
  kind: 'document' | 'photo' | 'video',
  durationSec?: number,
): Promise<ApiCaseDocument> {
  const form = new FormData();
  form.append('file', { uri: file.uri, name: file.name, type: file.type } as any);
  form.append('kind', kind);
  form.append('name', file.name);
  if (durationSec !== undefined) {
    form.append('durationSec', String(durationSec));
  }
  const response = await apiClient.post<ApiCaseDocument>(ENDPOINTS.CASES.DOCUMENTS(caseId), form, {
    headers: { 'Content-Type': 'multipart/form-data' },
    timeout: 180000,
  });
  return response.data;
}

export async function shareCaseDocument(caseId: string, docId: string): Promise<ApiCaseDocument> {
  const response = await apiClient.patch<ApiCaseDocument>(`${ENDPOINTS.CASES.DOCUMENTS(caseId)}/${encodeURIComponent(docId)}/share`);
  return response.data;
}
