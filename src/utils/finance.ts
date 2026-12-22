import {
  CATEGORY_COLORS,
  type BillPaymentRecord,
  type BudgetRecord,
  type Household,
  type RecurringBillRecord,
  type TransactionRecord,
  type ViewFilter,
} from '../types/finance';

export const brlFormatter = new Intl.NumberFormat('pt-BR', {
  style: 'currency',
  currency: 'BRL',
});

export function formatBRL(value: number): string {
  const safe = Number.isFinite(value) ? value : 0;
  return brlFormatter.format(safe);
}

export function formatCompactBRL(value: number): string {
  const abs = Math.abs(value);
  if (abs >= 1000) {
    const formatted = (value / 1000).toLocaleString('pt-BR', {
      maximumFractionDigits: 1,
    });
    return `R$ ${formatted}k`;
  }
  return formatBRL(value);
}

export function toYearMonth(date: Date | number): string {
  const d = typeof date === 'number' ? new Date(date) : date;
  const year = d.getFullYear();
  const month = String(d.getMonth() + 1).padStart(2, '0');
  return `${year}-${month}`;
}

export function toDateInputValue(millis: number): string {
  const d = new Date(millis);
  const year = d.getFullYear();
  const month = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function parseDateInputToMillis(value: string): number {
  const parts = value.split('-').map(Number);
  if (parts.length !== 3 || parts.some((n) => !Number.isFinite(n))) {
    return Date.now();
  }
  const [y, m, d] = parts;
  return new Date(y, m - 1, d, 12, 0, 0, 0).getTime();
}

export function formatDateShort(millis: number): string {
  return new Intl.DateTimeFormat('pt-BR', {
    day: '2-digit',
    month: 'short',
  }).format(new Date(millis));
}

export function formatDateFull(millis: number): string {
  return new Intl.DateTimeFormat('pt-BR', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
  }).format(new Date(millis));
}

export function shiftYearMonth(yearMonth: string, deltaMonths: number): string {
  const [y, m] = yearMonth.split('-').map(Number);
  const d = new Date(y, m - 1 + deltaMonths, 15);
  return toYearMonth(d);
}

export function formatYearMonthLabel(yearMonth: string): string {
  const [y, m] = yearMonth.split('-').map(Number);
  const label = new Intl.DateTimeFormat('pt-BR', {
    month: 'long',
    year: 'numeric',
  }).format(new Date(y, m - 1, 15));
  return label.charAt(0).toUpperCase() + label.slice(1);
}

export function formatMonthShort(yearMonth: string): string {
  const [y, m] = yearMonth.split('-').map(Number);
  const label = new Intl.DateTimeFormat('pt-BR', {
    month: 'short',
  })
    .format(new Date(y, m - 1, 15))
    .replace('.', '');
  return label.charAt(0).toUpperCase() + label.slice(1);
}

/** Garante fração entre 0 e 1 mesmo se o documento salvo usar percentual 0..100 */
export function normalizeSplitRatio(raw: number | undefined | null): number {
  if (typeof raw !== 'number' || !Number.isFinite(raw)) return 0.5;
  const ratio = raw > 1 ? raw / 100 : raw;
  return Math.max(0, Math.min(1, ratio));
}

export function getPartnerUid(household: Household | null, myUid: string): string | null {
  if (!household) return null;
  return household.memberUids.find((id) => id !== myUid) ?? null;
}

export function getMemberName(
  household: Household | null,
  uid: string | null | undefined,
  myUid: string
): string {
  if (!uid) return 'Casal';
  const raw = household?.memberNames?.[uid];
  if (raw && raw.trim().length > 0) return raw.trim();
  return uid === myUid ? 'Você' : 'Parceiro(a)';
}

export function filterTransactionsByView(
  transactions: TransactionRecord[],
  filter: ViewFilter,
  myUid: string,
  partnerUid: string | null
): TransactionRecord[] {
  if (filter === 'ALL') return transactions;
  if (filter === 'SHARED') return transactions.filter((t) => t.scope === 'SHARED');
  if (filter === 'MINE') {
    return transactions.filter(
      (t) =>
        t.scope === 'PERSONAL'
          ? (t.ownerUid ?? t.paidByUid) === myUid
          : t.paidByUid === myUid
    );
  }
  if (filter === 'PARTNER') {
    if (!partnerUid) return [];
    return transactions.filter(
      (t) =>
        t.scope === 'PERSONAL'
          ? (t.ownerUid ?? t.paidByUid) === partnerUid
          : t.paidByUid === partnerUid
    );
  }
  return transactions;
}

export function computeMonthlyTotals(transactions: TransactionRecord[]) {
  let income = 0;
  let expense = 0;
  for (const t of transactions) {
    if (t.type === 'INCOME') income += t.amount;
    else expense += t.amount;
  }
  return {
    income,
    expense,
    balance: income - expense,
  };
}

export interface SettlementSummary {
  hasPartner: boolean;
  sharedTotal: number;
  ownerUid: string;
  ownerName: string;
  partnerUid: string | null;
  partnerName: string;
  ownerPaid: number;
  partnerPaid: number;
  ownerShare: number;
  partnerShare: number;
  ownerRatio: number;
  partnerRatio: number;
  debtorName: string | null;
  creditorName: string | null;
  transferAmount: number;
  isBalanced: boolean;
}

export function computeSettlement(
  transactions: TransactionRecord[],
  household: Household,
  myUid: string
): SettlementSummary {
  const ownerUid = household.createdByUid;
  const partnerUid = household.memberUids.find((id) => id !== ownerUid) ?? null;
  const ownerName = getMemberName(household, ownerUid, myUid);
  const partnerName = partnerUid ? getMemberName(household, partnerUid, myUid) : 'Parceiro(a)';
  const ownerRatio = normalizeSplitRatio(household.splitRatioOwner);
  const partnerRatio = 1 - ownerRatio;

  const sharedExpenses = transactions.filter(
    (t) => t.type === 'EXPENSE' && t.scope === 'SHARED'
  );
  const sharedTotal = sharedExpenses.reduce((acc, t) => acc + t.amount, 0);

  let ownerPaid = 0;
  let partnerPaid = 0;
  for (const t of sharedExpenses) {
    if (t.paidByUid === ownerUid) ownerPaid += t.amount;
    else if (partnerUid && t.paidByUid === partnerUid) partnerPaid += t.amount;
    else ownerPaid += t.amount;
  }

  const ownerShare = sharedTotal * ownerRatio;
  const partnerShare = sharedTotal * partnerRatio;
  const diff = ownerPaid - ownerShare;
  const absDiff = Math.abs(diff);
  const isBalanced = !partnerUid || absDiff < 0.01;

  return {
    hasPartner: Boolean(partnerUid),
    sharedTotal,
    ownerUid,
    ownerName,
    partnerUid,
    partnerName,
    ownerPaid,
    partnerPaid,
    ownerShare,
    partnerShare,
    ownerRatio,
    partnerRatio,
    debtorName: isBalanced ? null : diff > 0 ? partnerName : ownerName,
    creditorName: isBalanced ? null : diff > 0 ? ownerName : partnerName,
    transferAmount: isBalanced ? 0 : absDiff,
    isBalanced,
  };
}

export interface CategorySlice {
  category: string;
  amount: number;
  percentage: number;
  color: string;
}

export function computeCategoryBreakdown(transactions: TransactionRecord[]): CategorySlice[] {
  const expenses = transactions.filter((t) => t.type === 'EXPENSE');
  const map = new Map<string, number>();
  let total = 0;
  for (const t of expenses) {
    map.set(t.category, (map.get(t.category) ?? 0) + t.amount);
    total += t.amount;
  }
  return Array.from(map.entries())
    .map(([category, amount]) => ({
      category,
      amount,
      percentage: total > 0 ? (amount / total) * 100 : 0,
      color: CATEGORY_COLORS[category] ?? '#8F8A82',
    }))
    .sort((a, b) => b.amount - a.amount);
}

export interface BudgetStatus {
  budget: BudgetRecord;
  spent: number;
  percentage: number;
  remaining: number;
  level: 'ok' | 'warning' | 'exceeded';
}

export function computeBudgetStatuses(
  budgets: BudgetRecord[],
  monthTransactions: TransactionRecord[]
): BudgetStatus[] {
  const spentByCategory = new Map<string, number>();
  for (const t of monthTransactions) {
    if (t.type !== 'EXPENSE') continue;
    spentByCategory.set(t.category, (spentByCategory.get(t.category) ?? 0) + t.amount);
  }
  return budgets
    .map((budget) => {
      const spent = spentByCategory.get(budget.category) ?? 0;
      const percentage = budget.monthlyLimit > 0 ? (spent / budget.monthlyLimit) * 100 : 0;
      const level: 'ok' | 'warning' | 'exceeded' =
        percentage >= 100 ? 'exceeded' : percentage >= 80 ? 'warning' : 'ok';
      return {
        budget,
        spent,
        percentage,
        remaining: budget.monthlyLimit - spent,
        level,
      };
    })
    .sort((a, b) => b.percentage - a.percentage);
}

export function computeSixMonthSeries(
  allTransactions: TransactionRecord[],
  endYearMonth: string
) {
  const months: string[] = [];
  for (let i = 5; i >= 0; i--) {
    months.push(shiftYearMonth(endYearMonth, -i));
  }
  return months.map((ym) => {
    const items = allTransactions.filter((t) => t.yearMonth === ym);
    const { income, expense } = computeMonthlyTotals(items);
    return {
      yearMonth: ym,
      label: formatMonthShort(ym),
      receitas: Number(income.toFixed(2)),
      despesas: Number(expense.toFixed(2)),
    };
  });
}

export function computePartnerComparison(
  monthTransactions: TransactionRecord[],
  household: Household,
  myUid: string
) {
  const uids = household.memberUids;
  return uids.map((uid) => {
    const paid = monthTransactions.filter((t) => t.paidByUid === uid);
    const despesasCompartilhadas = paid
      .filter((t) => t.type === 'EXPENSE' && t.scope === 'SHARED')
      .reduce((acc, t) => acc + t.amount, 0);
    const despesasPessoais = paid
      .filter((t) => t.type === 'EXPENSE' && t.scope === 'PERSONAL')
      .reduce((acc, t) => acc + t.amount, 0);
    const receitas = paid
      .filter((t) => t.type === 'INCOME')
      .reduce((acc, t) => acc + t.amount, 0);
    return {
      uid,
      nome: getMemberName(household, uid, myUid),
      compartilhado: Number(despesasCompartilhadas.toFixed(2)),
      pessoal: Number(despesasPessoais.toFixed(2)),
      receitas: Number(receitas.toFixed(2)),
      totalDespesas: Number((despesasCompartilhadas + despesasPessoais).toFixed(2)),
    };
  });
}

export function getBillPaymentForMonth(
  bill: RecurringBillRecord,
  payments: BillPaymentRecord[],
  yearMonth: string
): BillPaymentRecord | undefined {
  return payments.find((p) => p.billId === bill.id && p.yearMonth === yearMonth);
}

export function generateInviteCode(): string {
  const alphabet = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let result = '';
  for (let i = 0; i < 6; i++) {
    const idx = Math.floor(Math.random() * alphabet.length);
    result += alphabet[idx];
  }
  return result;
}

export function sanitizeId(raw: string): string {
  return raw.replace(/[^a-zA-Z0-9_-]/g, '_').slice(0, 120);
}

export function generateDocId(prefix: string): string {
  const rand =
    typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function'
      ? crypto.randomUUID().replace(/-/g, '').slice(0, 16)
      : Math.random().toString(36).slice(2, 14) + Date.now().toString(36);
  return sanitizeId(`${prefix}_${rand}`);
}

export function suggestCategoryFromText(text: string): string {
  const norm = text
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '');

  if (/(aluguel|condominio|iptu|financiamento|imobiliaria|apartamento)/.test(norm)) return 'Moradia';
  if (/(mercado|supermercado|carrefour|pao de acucar|assai|atacadao|hortifruti|feira|extra|dia )/.test(norm)) return 'Mercado';
  if (/(ifood|restaurante|cafe|padaria|lanchonete|burger|pizza|sushi|rappi|bar |churrasc|almoco|jantar)/.test(norm)) return 'Alimentação';
  if (/(uber|99app|99 |combustivel|posto|shell|ipiranga|br |estacionamento|pedagio|metro|onibus|bilhete)/.test(norm)) return 'Transporte';
  if (/(farmacia|drogasil|droga raia|pague menos|hospital|clinica|consulta|exame|medico|dentista|unimed|plano de saude)/.test(norm)) return 'Saúde';
  if (/(netflix|spotify|amazon prime|disney|hbo|max |youtube|icloud|google one|globoplay|assinatura|chatgpt)/.test(norm)) return 'Assinaturas';
  if (/(enel|cemig|copel|light|sabesp|sanepar|agua|luz|energia|gas|comgas|internet|vivo|claro|tim |oi )/.test(norm)) return 'Contas';
  if (/(cinema|show|ingresso|teatro|viagem|hotel|airbnb|latam|gol|azul|passagem)/.test(norm)) return /(viagem|hotel|airbnb|latam|gol|azul|passagem)/.test(norm) ? 'Viagem' : 'Lazer';
  if (/(escola|faculdade|curso|udemy|alura|livro|livraria|papelaria)/.test(norm)) return 'Educação';
  if (/(pet|petz|cobasi|veterin|racao)/.test(norm)) return 'Pets';
  if (/(salario|folha|holerite|pagamento empresa|pro-labore)/.test(norm)) return 'Salário';
  if (/(rendimento|dividendo|juros|jcp|cdi|tesouro)/.test(norm)) return 'Rendimentos';
  if (/(mercado livre|shopee|amazon|magalu|magazine luiza|zara|renner|riachuelo|shein|loja)/.test(norm)) return 'Compras';
  return 'Outros';
}
