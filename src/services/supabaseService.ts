import type { User } from '@supabase/supabase-js';
import { requireSupabase, supabase } from '../lib/supabase';
import type {
  BillPaymentRecord,
  BudgetRecord,
  FinanceScope,
  GoalContributionRecord,
  GoalRecord,
  Household,
  ParsedStatementRow,
  RecurringBillRecord,
  TransactionRecord,
  TransactionType,
  UserProfile,
} from '../types/finance';
import { generateDocId, generateInviteCode, sanitizeId } from '../utils/finance';

export type Unsubscribe = () => void;

function mapHousehold(row: Record<string, unknown>): Household {
  return {
    id: String(row.id),
    name: String(row.name ?? 'Nosso espaço'),
    inviteCode: String(row.invite_code ?? ''),
    createdByUid: String(row.created_by_uid ?? ''),
    memberUids: Array.isArray(row.member_uids) ? (row.member_uids as string[]) : [],
    memberNames: (row.member_names as Record<string, string>) ?? {},
    splitRatioOwner: typeof row.split_ratio_owner === 'number' ? row.split_ratio_owner : 0.5,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

function mapTransaction(row: Record<string, unknown>, fallbackUid: string): TransactionRecord {
  return {
    id: String(row.id),
    memberUids: Array.isArray(row.member_uids) ? (row.member_uids as string[]) : [fallbackUid],
    type: (row.type === 'INCOME' ? 'INCOME' : 'EXPENSE') as TransactionType,
    amount: Number(row.amount ?? 0),
    category: String(row.category ?? 'Outros'),
    scope: (row.scope === 'PERSONAL' ? 'PERSONAL' : 'SHARED') as FinanceScope,
    ownerUid: row.owner_uid ? String(row.owner_uid) : null,
    paidByUid: String(row.paid_by_uid ?? fallbackUid),
    description: String(row.description ?? ''),
    yearMonth: String(row.year_month ?? ''),
    dateMillis: Number(row.date_millis ?? Date.now()),
    recurringBillId: row.recurring_bill_id ? String(row.recurring_bill_id) : null,
    createdByUid: String(row.created_by_uid ?? fallbackUid),
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

function mapBudget(row: Record<string, unknown>, fallbackUid: string): BudgetRecord {
  return {
    id: String(row.id),
    memberUids: Array.isArray(row.member_uids) ? (row.member_uids as string[]) : [fallbackUid],
    category: String(row.category ?? 'Outros'),
    monthlyLimit: Number(row.monthly_limit ?? 0),
    updatedByUid: String(row.updated_by_uid ?? fallbackUid),
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

function mapRecurringBill(row: Record<string, unknown>, fallbackUid: string): RecurringBillRecord {
  return {
    id: String(row.id),
    memberUids: Array.isArray(row.member_uids) ? (row.member_uids as string[]) : [fallbackUid],
    title: String(row.title ?? ''),
    amount: Number(row.amount ?? 0),
    category: String(row.category ?? 'Contas'),
    scope: (row.scope === 'PERSONAL' ? 'PERSONAL' : 'SHARED') as FinanceScope,
    ownerUid: row.owner_uid ? String(row.owner_uid) : null,
    dueDay: Math.max(1, Math.min(31, Number(row.due_day ?? 1))),
    active: row.active !== false,
    createdByUid: String(row.created_by_uid ?? fallbackUid),
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

function mapBillPayment(row: Record<string, unknown>, fallbackUid: string): BillPaymentRecord {
  return {
    id: String(row.id),
    memberUids: Array.isArray(row.member_uids) ? (row.member_uids as string[]) : [fallbackUid],
    billId: String(row.bill_id ?? ''),
    yearMonth: String(row.year_month ?? ''),
    transactionId: String(row.transaction_id ?? ''),
    paidByUid: String(row.paid_by_uid ?? fallbackUid),
    amount: Number(row.amount ?? 0),
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

function mapGoal(row: Record<string, unknown>, fallbackUid: string): GoalRecord {
  return {
    id: String(row.id),
    memberUids: Array.isArray(row.member_uids) ? (row.member_uids as string[]) : [fallbackUid],
    title: String(row.title ?? ''),
    category: String(row.category ?? 'Outros'),
    targetAmount: Number(row.target_amount ?? 0),
    currentAmount: Number(row.current_amount ?? 0),
    targetDate: row.target_date ? String(row.target_date) : null,
    note: row.note ? String(row.note) : null,
    createdByUid: String(row.created_by_uid ?? fallbackUid),
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

function mapContribution(row: Record<string, unknown>, goalId: string, fallbackUid: string): GoalContributionRecord {
  return {
    id: String(row.id),
    memberUids: Array.isArray(row.member_uids) ? (row.member_uids as string[]) : [fallbackUid],
    goalId: String(row.goal_id ?? goalId),
    amount: Number(row.amount ?? 0),
    contributedByUid: String(row.contributed_by_uid ?? fallbackUid),
    note: row.note ? String(row.note) : null,
    dateMillis: Number(row.date_millis ?? Date.now()),
    createdByUid: String(row.created_by_uid ?? fallbackUid),
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

export function getUserDisplayName(user: User, fallback?: string): string {
  const metaName =
    typeof user.user_metadata?.display_name === 'string'
      ? user.user_metadata.display_name
      : typeof user.user_metadata?.full_name === 'string'
      ? user.user_metadata.full_name
      : '';
  return (fallback?.trim() || metaName.trim() || user.email?.split('@')[0] || 'Usuário').slice(0, 120);
}

function throwError(error: { message: string } | null, context: string): never {
  throw new Error(error?.message || `Erro ao acessar ${context} no Supabase.`);
}

// ---------- Perfil e Espaço do casal ----------

export async function ensureUserProfile(
  user: User,
  preferredDisplayName?: string
): Promise<UserProfile> {
  const client = requireSupabase();
  const { data: existing, error: readErr } = await client
    .from('profiles')
    .select('user_id, display_name, email, household_id, created_at, updated_at')
    .eq('user_id', user.id)
    .maybeSingle();

  if (readErr) throwError(readErr, 'profiles');

  if (existing) {
    return {
      userId: String(existing.user_id),
      displayName: String(existing.display_name ?? getUserDisplayName(user, preferredDisplayName)),
      email: String(existing.email ?? user.email ?? ''),
      householdId: existing.household_id ? String(existing.household_id) : null,
      createdAt: existing.created_at,
      updatedAt: existing.updated_at,
    };
  }

  const displayName = getUserDisplayName(user, preferredDisplayName);
  const email = (user.email || '').slice(0, 200);
  const { data: created, error: insertErr } = await client
    .from('profiles')
    .insert({
      user_id: user.id,
      display_name: displayName,
      email,
      household_id: null,
    })
    .select('user_id, display_name, email, household_id, created_at, updated_at')
    .single();

  if (insertErr) throwError(insertErr, 'profiles');

  return {
    userId: String(created.user_id),
    displayName: String(created.display_name ?? displayName),
    email: String(created.email ?? email),
    householdId: created.household_id ? String(created.household_id) : null,
    createdAt: created.created_at,
    updatedAt: created.updated_at,
  };
}

export async function createHousehold(
  user: User,
  rawName: string,
  splitRatioOwner = 0.5
): Promise<Household> {
  const client = requireSupabase();
  const name = rawName.trim().slice(0, 80);
  if (!name) throw new Error('Informe um nome para o espaço do casal.');

  const householdId = generateDocId('hh');
  const inviteCode = generateInviteCode();
  const displayName = getUserDisplayName(user);
  const clampedRatio = Math.max(0, Math.min(1, splitRatioOwner));

  const { data, error } = await client.rpc('create_household_with_invite', {
    p_household_id: householdId,
    p_invite_code: inviteCode,
    p_name: name,
    p_split_ratio_owner: clampedRatio,
    p_display_name: displayName,
  });

  if (error) throwError(error, 'households');
  if (!data) throw new Error('Não foi possível criar o espaço do casal.');
  return mapHousehold(data as Record<string, unknown>);
}

export async function joinHouseholdByCode(user: User, rawCode: string): Promise<Household> {
  const client = requireSupabase();
  const code = rawCode.trim().toUpperCase().replace(/[^A-Z0-9]/g, '');
  if (code.length !== 6) {
    throw new Error('O código de convite deve ter exatamente 6 caracteres.');
  }

  const displayName = getUserDisplayName(user, 'Parceiro(a)');
  const { data, error } = await client.rpc('join_household_by_code', {
    p_code: code,
    p_display_name: displayName,
  });

  if (error) throwError(error, 'invites');
  if (!data) throw new Error('Não foi possível entrar no espaço.');
  return mapHousehold(data as Record<string, unknown>);
}

export async function updateHouseholdSettings(
  householdId: string,
  updates: { name?: string; splitRatioOwner?: number; memberNames?: Record<string, string> }
): Promise<void> {
  const client = requireSupabase();
  const payload: Record<string, unknown> = { updated_at: new Date().toISOString() };
  if (updates.name !== undefined) payload.name = updates.name.trim().slice(0, 80);
  if (updates.splitRatioOwner !== undefined) {
    payload.split_ratio_owner = Math.max(0, Math.min(1, updates.splitRatioOwner));
  }
  if (updates.memberNames !== undefined) payload.member_names = updates.memberNames;

  const { error } = await client.from('households').update(payload).eq('id', householdId);
  if (error) throwError(error, 'households');
}

function subscribeTable<T>(
  channelName: string,
  table: string,
  filter: string,
  fetcher: () => Promise<T>,
  onData: (data: T) => void
): Unsubscribe {
  if (!supabase) return () => undefined;
  let active = true;

  const load = async () => {
    try {
      const data = await fetcher();
      if (active) onData(data);
    } catch (err) {
      console.error(`Supabase load error (${table}):`, err);
    }
  };

  void load();

  const channel = supabase
    .channel(channelName)
    .on(
      'postgres_changes',
      { event: '*', schema: 'public', table, filter },
      () => {
        void load();
      }
    )
    .subscribe();

  return () => {
    active = false;
    void supabase?.removeChannel(channel);
  };
}

export function subscribeHousehold(
  householdId: string,
  onData: (hh: Household | null) => void
): Unsubscribe {
  return subscribeTable(
    `household:${householdId}`,
    'households',
    `id=eq.${householdId}`,
    async () => {
      const client = requireSupabase();
      const { data, error } = await client
        .from('households')
        .select('*')
        .eq('id', householdId)
        .maybeSingle();
      if (error) throwError(error, 'households');
      return data ? mapHousehold(data as Record<string, unknown>) : null;
    },
    onData
  );
}

// ---------- Transações ----------

export function subscribeTransactions(
  householdId: string,
  uid: string,
  onData: (items: TransactionRecord[]) => void
): Unsubscribe {
  return subscribeTable(
    `transactions:${householdId}`,
    'transactions',
    `household_id=eq.${householdId}`,
    async () => {
      const client = requireSupabase();
      const { data, error } = await client
        .from('transactions')
        .select('*')
        .eq('household_id', householdId)
        .order('date_millis', { ascending: false })
        .limit(600);
      if (error) throwError(error, 'transactions');
      return (data ?? []).map((row) => mapTransaction(row as Record<string, unknown>, uid));
    },
    onData
  );
}

export async function saveTransaction(
  household: Household,
  uid: string,
  input: {
    id?: string;
    type: TransactionType;
    amount: number;
    category: string;
    scope: FinanceScope;
    ownerUid: string | null;
    paidByUid: string;
    description: string;
    yearMonth: string;
    dateMillis: number;
    recurringBillId?: string | null;
  }
): Promise<string> {
  const client = requireSupabase();
  const id = input.id ? sanitizeId(input.id) : generateDocId('tx');
  const common = {
    household_id: household.id,
    member_uids: household.memberUids,
    type: input.type,
    amount: Math.max(0.01, Number(input.amount.toFixed(2))),
    category: input.category.trim().slice(0, 60) || 'Outros',
    scope: input.scope,
    owner_uid: input.scope === 'PERSONAL' ? (input.ownerUid ?? input.paidByUid) : null,
    paid_by_uid: input.paidByUid,
    description: input.description.trim().slice(0, 160),
    year_month: input.yearMonth,
    date_millis: input.dateMillis,
    recurring_bill_id: input.recurringBillId ?? null,
    updated_at: new Date().toISOString(),
  };

  if (input.id) {
    const { error } = await client.from('transactions').update(common).eq('id', id);
    if (error) throwError(error, 'transactions');
  } else {
    const { error } = await client.from('transactions').insert({
      id,
      ...common,
      created_by_uid: uid,
    });
    if (error) throwError(error, 'transactions');
  }
  return id;
}

export async function deleteTransaction(householdId: string, transactionId: string): Promise<void> {
  const client = requireSupabase();
  const { error } = await client
    .from('transactions')
    .delete()
    .eq('household_id', householdId)
    .eq('id', transactionId);
  if (error) throwError(error, 'transactions');
}

export async function importTransactionsBatch(
  household: Household,
  uid: string,
  rows: ParsedStatementRow[],
  paidByUid: string
): Promise<number> {
  const client = requireSupabase();
  const selected = rows.filter((r) => r.selected && r.amount > 0 && r.description.trim().length > 0);
  if (selected.length === 0) return 0;

  for (let i = 0; i < selected.length; i += 400) {
    const chunk = selected.slice(i, i + 400).map((row) => ({
      id: generateDocId('imp'),
      household_id: household.id,
      member_uids: household.memberUids,
      type: row.type,
      amount: Number(row.amount.toFixed(2)),
      category: row.category.trim().slice(0, 60) || 'Outros',
      scope: row.scope,
      owner_uid: row.scope === 'PERSONAL' ? paidByUid : null,
      paid_by_uid: paidByUid,
      description: row.description.trim().slice(0, 160),
      year_month: row.yearMonth,
      date_millis: row.dateMillis,
      recurring_bill_id: null,
      created_by_uid: uid,
    }));
    const { error } = await client.from('transactions').insert(chunk);
    if (error) throwError(error, 'transactions');
  }
  return selected.length;
}

// ---------- Orçamentos ----------

export function subscribeBudgets(
  householdId: string,
  uid: string,
  onData: (items: BudgetRecord[]) => void
): Unsubscribe {
  return subscribeTable(
    `budgets:${householdId}`,
    'budgets',
    `household_id=eq.${householdId}`,
    async () => {
      const client = requireSupabase();
      const { data, error } = await client
        .from('budgets')
        .select('*')
        .eq('household_id', householdId)
        .limit(100);
      if (error) throwError(error, 'budgets');
      return (data ?? []).map((row) => mapBudget(row as Record<string, unknown>, uid));
    },
    onData
  );
}

export async function saveBudget(
  household: Household,
  uid: string,
  category: string,
  monthlyLimit: number,
  existingId?: string
): Promise<void> {
  const client = requireSupabase();
  const id = existingId
    ? sanitizeId(existingId)
    : sanitizeId(
        `bud_${household.id}_${category.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '')}`
      );
  const payload = {
    id,
    household_id: household.id,
    member_uids: household.memberUids,
    category: category.trim().slice(0, 60),
    monthly_limit: Math.max(0.01, Number(monthlyLimit.toFixed(2))),
    updated_by_uid: uid,
    updated_at: new Date().toISOString(),
  };

  const { error } = await client.from('budgets').upsert(payload, { onConflict: 'id' });
  if (error) throwError(error, 'budgets');
}

export async function deleteBudget(householdId: string, budgetId: string): Promise<void> {
  const client = requireSupabase();
  const { error } = await client
    .from('budgets')
    .delete()
    .eq('household_id', householdId)
    .eq('id', budgetId);
  if (error) throwError(error, 'budgets');
}

// ---------- Contas fixas ----------

export function subscribeRecurringBills(
  householdId: string,
  uid: string,
  onData: (items: RecurringBillRecord[]) => void
): Unsubscribe {
  return subscribeTable(
    `recurring_bills:${householdId}`,
    'recurring_bills',
    `household_id=eq.${householdId}`,
    async () => {
      const client = requireSupabase();
      const { data, error } = await client
        .from('recurring_bills')
        .select('*')
        .eq('household_id', householdId)
        .order('due_day', { ascending: true })
        .limit(150);
      if (error) throwError(error, 'recurring_bills');
      return (data ?? []).map((row) => mapRecurringBill(row as Record<string, unknown>, uid));
    },
    onData
  );
}

export async function saveRecurringBill(
  household: Household,
  uid: string,
  input: {
    id?: string;
    title: string;
    amount: number;
    category: string;
    scope: FinanceScope;
    ownerUid: string | null;
    dueDay: number;
    active: boolean;
  }
): Promise<void> {
  const client = requireSupabase();
  const id = input.id ? sanitizeId(input.id) : generateDocId('bill');
  const common = {
    household_id: household.id,
    member_uids: household.memberUids,
    title: input.title.trim().slice(0, 100),
    amount: Math.max(0.01, Number(input.amount.toFixed(2))),
    category: input.category.trim().slice(0, 60),
    scope: input.scope,
    owner_uid: input.scope === 'PERSONAL' ? (input.ownerUid ?? uid) : null,
    due_day: Math.max(1, Math.min(31, Math.round(input.dueDay))),
    active: input.active,
    updated_at: new Date().toISOString(),
  };

  if (input.id) {
    const { error } = await client.from('recurring_bills').update(common).eq('id', id);
    if (error) throwError(error, 'recurring_bills');
  } else {
    const { error } = await client.from('recurring_bills').insert({
      id,
      ...common,
      created_by_uid: uid,
    });
    if (error) throwError(error, 'recurring_bills');
  }
}

export async function deleteRecurringBill(householdId: string, billId: string): Promise<void> {
  const client = requireSupabase();
  const { error } = await client
    .from('recurring_bills')
    .delete()
    .eq('household_id', householdId)
    .eq('id', billId);
  if (error) throwError(error, 'recurring_bills');
}

export function subscribeBillPayments(
  householdId: string,
  uid: string,
  onData: (items: BillPaymentRecord[]) => void
): Unsubscribe {
  return subscribeTable(
    `bill_payments:${householdId}`,
    'bill_payments',
    `household_id=eq.${householdId}`,
    async () => {
      const client = requireSupabase();
      const { data, error } = await client
        .from('bill_payments')
        .select('*')
        .eq('household_id', householdId)
        .limit(400);
      if (error) throwError(error, 'bill_payments');
      return (data ?? []).map((row) => mapBillPayment(row as Record<string, unknown>, uid));
    },
    onData
  );
}

export async function payRecurringBillBatch(
  household: Household,
  uid: string,
  bill: RecurringBillRecord,
  yearMonth: string,
  paidByUid: string,
  paidAmount: number,
  dateMillis: number
): Promise<void> {
  const client = requireSupabase();
  const txId = generateDocId('tx');
  const paymentId = sanitizeId(`${household.id}_${bill.id}_${yearMonth}`);
  const { error } = await client.rpc('pay_recurring_bill', {
    p_household_id: household.id,
    p_bill_id: bill.id,
    p_payment_id: paymentId,
    p_tx_id: txId,
    p_year_month: yearMonth,
    p_paid_by_uid: paidByUid,
    p_amount: Math.max(0.01, Number(paidAmount.toFixed(2))),
    p_date_millis: dateMillis,
    p_created_by_uid: uid,
  });
  if (error) throwError(error, 'bill_payments');
}

export async function undoBillPaymentBatch(
  householdId: string,
  payment: BillPaymentRecord
): Promise<void> {
  const client = requireSupabase();
  const { error } = await client.rpc('undo_bill_payment', {
    p_household_id: householdId,
    p_payment_id: payment.id,
    p_tx_id: payment.transactionId || null,
  });
  if (error) throwError(error, 'bill_payments');
}

// ---------- Metas e aportes ----------

export function subscribeGoals(
  householdId: string,
  uid: string,
  onData: (items: GoalRecord[]) => void
): Unsubscribe {
  return subscribeTable(
    `goals:${householdId}`,
    'goals',
    `household_id=eq.${householdId}`,
    async () => {
      const client = requireSupabase();
      const { data, error } = await client
        .from('goals')
        .select('*')
        .eq('household_id', householdId)
        .limit(100);
      if (error) throwError(error, 'goals');
      return (data ?? []).map((row) => mapGoal(row as Record<string, unknown>, uid));
    },
    onData
  );
}

export async function saveGoal(
  household: Household,
  uid: string,
  input: {
    id?: string;
    title: string;
    category: string;
    targetAmount: number;
    currentAmount: number;
    targetDate: string | null;
    note: string | null;
  }
): Promise<string> {
  const client = requireSupabase();
  const id = input.id ? sanitizeId(input.id) : generateDocId('goal');
  const common = {
    household_id: household.id,
    member_uids: household.memberUids,
    title: input.title.trim().slice(0, 100),
    category: input.category.trim().slice(0, 60),
    target_amount: Math.max(0.01, Number(input.targetAmount.toFixed(2))),
    current_amount: Math.max(0, Number(input.currentAmount.toFixed(2))),
    target_date: input.targetDate ? input.targetDate.slice(0, 20) : null,
    note: input.note ? input.note.trim().slice(0, 300) : null,
    updated_at: new Date().toISOString(),
  };

  if (input.id) {
    const { error } = await client.from('goals').update(common).eq('id', id);
    if (error) throwError(error, 'goals');
  } else {
    const { error } = await client.from('goals').insert({
      id,
      ...common,
      created_by_uid: uid,
    });
    if (error) throwError(error, 'goals');
  }
  return id;
}

export async function deleteGoalWithContributions(
  householdId: string,
  goalId: string,
  _contributionIds: string[]
): Promise<void> {
  const client = requireSupabase();
  // goal_contributions possui ON DELETE CASCADE em goal_id
  const { error } = await client
    .from('goals')
    .delete()
    .eq('household_id', householdId)
    .eq('id', goalId);
  if (error) throwError(error, 'goals');
}

export function subscribeGoalContributions(
  householdId: string,
  goalId: string,
  uid: string,
  onData: (items: GoalContributionRecord[]) => void
): Unsubscribe {
  return subscribeTable(
    `goal_contributions:${goalId}`,
    'goal_contributions',
    `goal_id=eq.${goalId}`,
    async () => {
      const client = requireSupabase();
      const { data, error } = await client
        .from('goal_contributions')
        .select('*')
        .eq('household_id', householdId)
        .eq('goal_id', goalId)
        .order('date_millis', { ascending: false })
        .limit(200);
      if (error) throwError(error, 'goal_contributions');
      return (data ?? []).map((row) =>
        mapContribution(row as Record<string, unknown>, goalId, uid)
      );
    },
    onData
  );
}

export async function addGoalContributionBatch(
  household: Household,
  uid: string,
  goalId: string,
  amount: number,
  contributedByUid: string,
  note: string | null,
  dateMillis: number
): Promise<void> {
  const client = requireSupabase();
  const safeAmount = Math.max(0.01, Number(amount.toFixed(2)));
  const cid = generateDocId('cnt');
  const { error } = await client.rpc('add_goal_contribution', {
    p_household_id: household.id,
    p_goal_id: goalId,
    p_contribution_id: cid,
    p_amount: safeAmount,
    p_contributed_by_uid: contributedByUid,
    p_note: note ? note.trim().slice(0, 200) : null,
    p_date_millis: dateMillis,
    p_created_by_uid: uid,
  });
  if (error) throwError(error, 'goal_contributions');
}

export async function deleteGoalContributionBatch(
  householdId: string,
  goal: GoalRecord,
  contribution: GoalContributionRecord
): Promise<void> {
  const client = requireSupabase();
  const { error } = await client.rpc('delete_goal_contribution', {
    p_household_id: householdId,
    p_goal_id: goal.id,
    p_contribution_id: contribution.id,
  });
  if (error) throwError(error, 'goal_contributions');
}
