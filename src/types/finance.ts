export type TransactionType = 'EXPENSE' | 'INCOME';
export type FinanceScope = 'SHARED' | 'PERSONAL';
export type ViewFilter = 'ALL' | 'SHARED' | 'MINE' | 'PARTNER';
export type NavTab = 'home' | 'analytics' | 'ledger' | 'goals' | 'import' | 'space';

export interface UserProfile {
  userId: string;
  displayName: string;
  email: string;
  householdId: string | null;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface InviteRecord {
  householdId: string;
  createdByUid: string;
  active: boolean;
  createdAt?: unknown;
}

export interface Household {
  id: string;
  name: string;
  inviteCode: string;
  createdByUid: string;
  memberUids: string[];
  memberNames: Record<string, string>;
  /** Armazenado como 0..1 (alguns registros antigos podem vir 0..100, normalizado via normalizeSplitRatio) */
  splitRatioOwner: number;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface TransactionRecord {
  id: string;
  memberUids: string[];
  type: TransactionType;
  amount: number;
  category: string;
  scope: FinanceScope;
  ownerUid: string | null;
  paidByUid: string;
  description: string;
  yearMonth: string; // YYYY-MM
  dateMillis: number;
  recurringBillId: string | null;
  createdByUid: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface BudgetRecord {
  id: string;
  memberUids: string[];
  category: string;
  monthlyLimit: number;
  updatedByUid: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface RecurringBillRecord {
  id: string;
  memberUids: string[];
  title: string;
  amount: number;
  category: string;
  scope: FinanceScope;
  ownerUid: string | null;
  dueDay: number;
  active: boolean;
  createdByUid: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface BillPaymentRecord {
  id: string;
  memberUids: string[];
  billId: string;
  yearMonth: string;
  transactionId: string;
  paidByUid: string;
  amount: number;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface GoalRecord {
  id: string;
  memberUids: string[];
  title: string;
  category: string;
  targetAmount: number;
  currentAmount: number;
  targetDate: string | null;
  note: string | null;
  createdByUid: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface GoalContributionRecord {
  id: string;
  memberUids: string[];
  goalId: string;
  amount: number;
  contributedByUid: string;
  note: string | null;
  dateMillis: number;
  createdByUid: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface ParsedStatementRow {
  tempId: string;
  description: string;
  amount: number;
  type: TransactionType;
  dateMillis: number;
  yearMonth: string;
  category: string;
  scope: FinanceScope;
  selected: boolean;
  isDuplicate: boolean;
  duplicateReason?: string;
}

export interface ReceiptExtractionResult {
  merchant: string;
  totalAmount: number;
  date: string; // YYYY-MM-DD
  category: string;
  summary: string;
}

export const EXPENSE_CATEGORIES = [
  'Moradia',
  'Mercado',
  'Alimentação',
  'Transporte',
  'Saúde',
  'Lazer',
  'Contas',
  'Educação',
  'Compras',
  'Pets',
  'Assinaturas',
  'Viagem',
  'Outros',
] as const;

export const INCOME_CATEGORIES = [
  'Salário',
  'Freelance',
  'Rendimentos',
  'Reembolso',
  'Bônus',
  'Outros',
] as const;

export const GOAL_CATEGORIES = [
  'Reserva de Emergência',
  'Viagem',
  'Casa Própria',
  'Veículo',
  'Casamento',
  'Investimentos',
  'Educação',
  'Outros',
] as const;

export const CATEGORY_COLORS: Record<string, string> = {
  Moradia: '#0E5A4C',
  Mercado: '#0F766E',
  Alimentação: '#B42318',
  Transporte: '#1D4ED8',
  Saúde: '#BE185D',
  Lazer: '#4F46E5',
  Contas: '#B54708',
  Educação: '#0369A1',
  Compras: '#7C3AED',
  Pets: '#3F6212',
  Assinaturas: '#475569',
  Viagem: '#0E7490',
  Outros: '#64748B',
  Salário: '#0E5A4C',
  Freelance: '#0F766E',
  Rendimentos: '#0369A1',
  Reembolso: '#B54708',
  Bônus: '#3F6212',
};
