import type {
  BillPaymentRecord,
  BudgetRecord,
  GoalContributionRecord,
  GoalRecord,
  Household,
  RecurringBillRecord,
  TransactionRecord,
} from '../types/finance';
import { shiftYearMonth, toYearMonth } from '../utils/finance';

export const DEMO_MY_UID = 'demo_ana';
export const DEMO_PARTNER_UID = 'demo_bruno';

export const DEMO_HOUSEHOLD: Household = {
  id: 'demo_household',
  name: 'Casa Jardins',
  inviteCode: 'NB24KP',
  createdByUid: DEMO_MY_UID,
  memberUids: [DEMO_MY_UID, DEMO_PARTNER_UID],
  memberNames: {
    [DEMO_MY_UID]: 'Ana',
    [DEMO_PARTNER_UID]: 'Bruno',
  },
  splitRatioOwner: 0.55,
};

function makeDate(ym: string, day: number): number {
  const [y, m] = ym.split('-').map(Number);
  return new Date(y, m - 1, day, 12, 0, 0).getTime();
}

export function buildDemoData() {
  const currentYm = toYearMonth(new Date());
  const prev1 = shiftYearMonth(currentYm, -1);
  const prev2 = shiftYearMonth(currentYm, -2);
  const prev3 = shiftYearMonth(currentYm, -3);
  const prev4 = shiftYearMonth(currentYm, -4);
  const prev5 = shiftYearMonth(currentYm, -5);

  const memberUids = [DEMO_MY_UID, DEMO_PARTNER_UID];

  const transactions: TransactionRecord[] = [
    // Mês atual
    {
      id: 'd_tx_1', memberUids, type: 'INCOME', amount: 7400, category: 'Salário',
      scope: 'PERSONAL', ownerUid: DEMO_MY_UID, paidByUid: DEMO_MY_UID,
      description: 'Salário Ana', yearMonth: currentYm, dateMillis: makeDate(currentYm, 2),
      recurringBillId: null, createdByUid: DEMO_MY_UID,
    },
    {
      id: 'd_tx_2', memberUids, type: 'INCOME', amount: 6100, category: 'Salário',
      scope: 'PERSONAL', ownerUid: DEMO_PARTNER_UID, paidByUid: DEMO_PARTNER_UID,
      description: 'Salário Bruno', yearMonth: currentYm, dateMillis: makeDate(currentYm, 3),
      recurringBillId: null, createdByUid: DEMO_PARTNER_UID,
    },
    {
      id: 'd_tx_3', memberUids, type: 'EXPENSE', amount: 2850, category: 'Moradia',
      scope: 'SHARED', ownerUid: null, paidByUid: DEMO_MY_UID,
      description: 'Aluguel Apartamento', yearMonth: currentYm, dateMillis: makeDate(currentYm, 5),
      recurringBillId: 'd_bill_1', createdByUid: DEMO_MY_UID,
    },
    {
      id: 'd_tx_4', memberUids, type: 'EXPENSE', amount: 620, category: 'Moradia',
      scope: 'SHARED', ownerUid: null, paidByUid: DEMO_MY_UID,
      description: 'Condomínio Jardins', yearMonth: currentYm, dateMillis: makeDate(currentYm, 8),
      recurringBillId: 'd_bill_2', createdByUid: DEMO_MY_UID,
    },
    {
      id: 'd_tx_5', memberUids, type: 'EXPENSE', amount: 842.6, category: 'Mercado',
      scope: 'SHARED', ownerUid: null, paidByUid: DEMO_PARTNER_UID,
      description: 'Pão de Açúcar — compras do mês', yearMonth: currentYm, dateMillis: makeDate(currentYm, 9),
      recurringBillId: null, createdByUid: DEMO_PARTNER_UID,
    },
    {
      id: 'd_tx_6', memberUids, type: 'EXPENSE', amount: 486.4, category: 'Mercado',
      scope: 'SHARED', ownerUid: null, paidByUid: DEMO_MY_UID,
      description: 'Feira e Hortifruti da Vila', yearMonth: currentYm, dateMillis: makeDate(currentYm, 14),
      recurringBillId: null, createdByUid: DEMO_MY_UID,
    },
    {
      id: 'd_tx_7', memberUids, type: 'EXPENSE', amount: 318.9, category: 'Alimentação',
      scope: 'SHARED', ownerUid: null, paidByUid: DEMO_PARTNER_UID,
      description: 'Jantar de sexta — Osteria', yearMonth: currentYm, dateMillis: makeDate(currentYm, 12),
      recurringBillId: null, createdByUid: DEMO_PARTNER_UID,
    },
    {
      id: 'd_tx_8', memberUids, type: 'EXPENSE', amount: 189.0, category: 'Alimentação',
      scope: 'SHARED', ownerUid: null, paidByUid: DEMO_MY_UID,
      description: 'Café da manhã e padaria', yearMonth: currentYm, dateMillis: makeDate(currentYm, 16),
      recurringBillId: null, createdByUid: DEMO_MY_UID,
    },
    {
      id: 'd_tx_9', memberUids, type: 'EXPENSE', amount: 265.0, category: 'Transporte',
      scope: 'SHARED', ownerUid: null, paidByUid: DEMO_PARTNER_UID,
      description: 'Posto Shell + estacionamento', yearMonth: currentYm, dateMillis: makeDate(currentYm, 11),
      recurringBillId: null, createdByUid: DEMO_PARTNER_UID,
    },
    {
      id: 'd_tx_10', memberUids, type: 'EXPENSE', amount: 245.5, category: 'Lazer',
      scope: 'SHARED', ownerUid: null, paidByUid: DEMO_MY_UID,
      description: 'Teatro e cinema no fim de semana', yearMonth: currentYm, dateMillis: makeDate(currentYm, 15),
      recurringBillId: null, createdByUid: DEMO_MY_UID,
    },
    {
      id: 'd_tx_11', memberUids, type: 'EXPENSE', amount: 320.0, category: 'Saúde',
      scope: 'PERSONAL', ownerUid: DEMO_MY_UID, paidByUid: DEMO_MY_UID,
      description: 'Consulta e farmácia Drogasil', yearMonth: currentYm, dateMillis: makeDate(currentYm, 13),
      recurringBillId: null, createdByUid: DEMO_MY_UID,
    },
    {
      id: 'd_tx_12', memberUids, type: 'EXPENSE', amount: 189.9, category: 'Compras',
      scope: 'PERSONAL', ownerUid: DEMO_PARTNER_UID, paidByUid: DEMO_PARTNER_UID,
      description: 'Livro técnico e fone', yearMonth: currentYm, dateMillis: makeDate(currentYm, 17),
      recurringBillId: null, createdByUid: DEMO_PARTNER_UID,
    },
    {
      id: 'd_tx_13', memberUids, type: 'EXPENSE', amount: 210.0, category: 'Alimentação',
      scope: 'SHARED', ownerUid: null, paidByUid: DEMO_PARTNER_UID,
      description: 'iFood domingo à noite', yearMonth: currentYm, dateMillis: makeDate(currentYm, 18),
      recurringBillId: null, createdByUid: DEMO_PARTNER_UID,
    },
    // Meses anteriores (para gráfico de 6 meses)
    ...[
      { ym: prev1, inc: 13200, exp: 7850 },
      { ym: prev2, inc: 12900, exp: 8420 },
      { ym: prev3, inc: 13800, exp: 7210 },
      { ym: prev4, inc: 12500, exp: 7940 },
      { ym: prev5, inc: 12650, exp: 6980 },
    ].flatMap((m, i) => [
      {
        id: `d_hist_inc_${i}`, memberUids, type: 'INCOME' as const, amount: m.inc,
        category: 'Salário', scope: 'SHARED' as const, ownerUid: null,
        paidByUid: DEMO_MY_UID, description: 'Entradas do mês',
        yearMonth: m.ym, dateMillis: makeDate(m.ym, 5), recurringBillId: null,
        createdByUid: DEMO_MY_UID,
      },
      {
        id: `d_hist_exp_${i}`, memberUids, type: 'EXPENSE' as const, amount: m.exp,
        category: 'Moradia', scope: 'SHARED' as const, ownerUid: null,
        paidByUid: i % 2 === 0 ? DEMO_MY_UID : DEMO_PARTNER_UID, description: 'Despesas consolidadas',
        yearMonth: m.ym, dateMillis: makeDate(m.ym, 15), recurringBillId: null,
        createdByUid: DEMO_MY_UID,
      },
    ]),
  ];

  const budgets: BudgetRecord[] = [
    { id: 'd_bud_1', memberUids, category: 'Mercado', monthlyLimit: 1500, updatedByUid: DEMO_MY_UID },
    { id: 'd_bud_2', memberUids, category: 'Alimentação', monthlyLimit: 700, updatedByUid: DEMO_MY_UID },
    { id: 'd_bud_3', memberUids, category: 'Lazer', monthlyLimit: 500, updatedByUid: DEMO_PARTNER_UID },
    { id: 'd_bud_4', memberUids, category: 'Transporte', monthlyLimit: 600, updatedByUid: DEMO_PARTNER_UID },
  ];

  const recurringBills: RecurringBillRecord[] = [
    { id: 'd_bill_1', memberUids, title: 'Aluguel Apartamento', amount: 2850, category: 'Moradia', scope: 'SHARED', ownerUid: null, dueDay: 5, active: true, createdByUid: DEMO_MY_UID },
    { id: 'd_bill_2', memberUids, title: 'Condomínio Jardins', amount: 620, category: 'Moradia', scope: 'SHARED', ownerUid: null, dueDay: 8, active: true, createdByUid: DEMO_MY_UID },
    { id: 'd_bill_3', memberUids, title: 'Energia Elétrica (Enel)', amount: 238.4, category: 'Contas', scope: 'SHARED', ownerUid: null, dueDay: 20, active: true, createdByUid: DEMO_PARTNER_UID },
    { id: 'd_bill_4', memberUids, title: 'Internet Fibra Vivo', amount: 129.9, category: 'Contas', scope: 'SHARED', ownerUid: null, dueDay: 22, active: true, createdByUid: DEMO_MY_UID },
    { id: 'd_bill_5', memberUids, title: 'Streaming & Música', amount: 89.9, category: 'Assinaturas', scope: 'SHARED', ownerUid: null, dueDay: 25, active: true, createdByUid: DEMO_PARTNER_UID },
  ];

  const billPayments: BillPaymentRecord[] = [
    { id: `d_bill_1_${currentYm}`, memberUids, billId: 'd_bill_1', yearMonth: currentYm, transactionId: 'd_tx_3', paidByUid: DEMO_MY_UID, amount: 2850 },
    { id: `d_bill_2_${currentYm}`, memberUids, billId: 'd_bill_2', yearMonth: currentYm, transactionId: 'd_tx_4', paidByUid: DEMO_MY_UID, amount: 620 },
  ];

  const goals: GoalRecord[] = [
    {
      id: 'd_goal_1', memberUids, title: 'Reserva de Emergência', category: 'Reserva de Emergência',
      targetAmount: 30000, currentAmount: 19400, targetDate: '2027-06-30',
      note: 'Cobrir 6 meses de despesas essenciais do casal.', createdByUid: DEMO_MY_UID,
    },
    {
      id: 'd_goal_2', memberUids, title: 'Viagem para Lisboa', category: 'Viagem',
      targetAmount: 14000, currentAmount: 6850, targetDate: '2027-10-15',
      note: 'Passagens e hospedagem para 12 dias.', createdByUid: DEMO_PARTNER_UID,
    },
  ];

  const contributions: Record<string, GoalContributionRecord[]> = {
    d_goal_1: [
      { id: 'd_c1', memberUids, goalId: 'd_goal_1', amount: 1800, contributedByUid: DEMO_MY_UID, note: 'Aporte mensal', dateMillis: makeDate(currentYm, 4), createdByUid: DEMO_MY_UID },
      { id: 'd_c2', memberUids, goalId: 'd_goal_1', amount: 1600, contributedByUid: DEMO_PARTNER_UID, note: 'Aporte mensal', dateMillis: makeDate(prev1, 5), createdByUid: DEMO_PARTNER_UID },
      { id: 'd_c3', memberUids, goalId: 'd_goal_1', amount: 16000, contributedByUid: DEMO_MY_UID, note: 'Saldo inicial conjunto', dateMillis: makeDate(prev3, 10), createdByUid: DEMO_MY_UID },
    ],
    d_goal_2: [
      { id: 'd_c4', memberUids, goalId: 'd_goal_2', amount: 1200, contributedByUid: DEMO_PARTNER_UID, note: 'Freela de design', dateMillis: makeDate(currentYm, 10), createdByUid: DEMO_PARTNER_UID },
      { id: 'd_c5', memberUids, goalId: 'd_goal_2', amount: 5650, contributedByUid: DEMO_MY_UID, note: 'Milhas e bônus', dateMillis: makeDate(prev2, 12), createdByUid: DEMO_MY_UID },
    ],
  };

  transactions.sort((a, b) => b.dateMillis - a.dateMillis);

  return { transactions, budgets, recurringBills, billPayments, goals, contributions };
}
