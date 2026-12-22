import test from 'node:test';
import assert from 'node:assert/strict';
import {
  computeBudgetStatuses,
  computeCategoryBreakdown,
  computeMonthlyTotals,
  computeSettlement,
  filterTransactionsByView,
  normalizeSplitRatio,
  shiftYearMonth,
  suggestCategoryFromText,
} from './finance';
import {
  parseCsvStatement,
  parseLocalizedAmount,
  parseOfxStatement,
  parsePdfStatementText,
} from './parsers';
import type { BudgetRecord, Household, TransactionRecord } from '../types/finance';

const baseHousehold: Household = {
  id: 'hh_1',
  name: 'Casa Clara',
  inviteCode: 'AB12CD',
  createdByUid: 'u1',
  memberUids: ['u1', 'u2'],
  memberNames: { u1: 'Ana', u2: 'Bruno' },
  splitRatioOwner: 0.6,
};

function makeTx(overrides: Partial<TransactionRecord>): TransactionRecord {
  return {
    id: overrides.id ?? 'tx_1',
    memberUids: ['u1', 'u2'],
    type: overrides.type ?? 'EXPENSE',
    amount: overrides.amount ?? 100,
    category: overrides.category ?? 'Mercado',
    scope: overrides.scope ?? 'SHARED',
    ownerUid: overrides.ownerUid ?? null,
    paidByUid: overrides.paidByUid ?? 'u1',
    description: overrides.description ?? 'Compra',
    yearMonth: overrides.yearMonth ?? '2026-12',
    dateMillis: overrides.dateMillis ?? new Date(2026, 11, 10, 12, 0, 0).getTime(),
    recurringBillId: overrides.recurringBillId ?? null,
    createdByUid: overrides.createdByUid ?? 'u1',
  };
}

test('normaliza proporção entre 0..1 e 0..100', () => {
  assert.equal(normalizeSplitRatio(0.6), 0.6);
  assert.equal(normalizeSplitRatio(60), 0.6);
  assert.equal(normalizeSplitRatio(150), 1);
  assert.equal(normalizeSplitRatio(undefined), 0.5);
});

test('calcula totais mensais e saldo corretamente', () => {
  const txs = [
    makeTx({ id: '1', type: 'INCOME', amount: 5000 }),
    makeTx({ id: '2', type: 'EXPENSE', amount: 1200 }),
    makeTx({ id: '3', type: 'EXPENSE', amount: 300 }),
  ];
  const totals = computeMonthlyTotals(txs);
  assert.equal(totals.income, 5000);
  assert.equal(totals.expense, 1500);
  assert.equal(totals.balance, 3500);
});

test('calcula acerto proporcional do casal corretamente', () => {
  const txs = [
    makeTx({ id: '1', scope: 'SHARED', paidByUid: 'u1', amount: 800 }),
    makeTx({ id: '2', scope: 'SHARED', paidByUid: 'u2', amount: 200 }),
    makeTx({ id: '3', scope: 'PERSONAL', paidByUid: 'u1', ownerUid: 'u1', amount: 500 }),
  ];
  // Total compartilhado: 1000. Ana (60%) deve pagar 600, pagou 800 (+200).
  // Bruno (40%) deve pagar 400, pagou 200 (-200).
  const s = computeSettlement(txs, baseHousehold, 'u1');
  assert.equal(s.sharedTotal, 1000);
  assert.equal(s.ownerShare, 600);
  assert.equal(s.partnerShare, 400);
  assert.equal(s.debtorName, 'Bruno');
  assert.equal(s.creditorName, 'Ana');
  assert.equal(Math.round(s.transferAmount), 200);
  assert.equal(s.isBalanced, false);
});

test('filtra visão Casal / Juntos / Meus / Parceiro(a)', () => {
  const txs = [
    makeTx({ id: '1', scope: 'SHARED', paidByUid: 'u1' }),
    makeTx({ id: '2', scope: 'PERSONAL', ownerUid: 'u1', paidByUid: 'u1' }),
    makeTx({ id: '3', scope: 'PERSONAL', ownerUid: 'u2', paidByUid: 'u2' }),
  ];
  assert.equal(filterTransactionsByView(txs, 'ALL', 'u1', 'u2').length, 3);
  assert.equal(filterTransactionsByView(txs, 'SHARED', 'u1', 'u2').length, 1);
  assert.equal(filterTransactionsByView(txs, 'MINE', 'u1', 'u2').length, 2);
  assert.equal(filterTransactionsByView(txs, 'PARTNER', 'u1', 'u2').length, 1);
});

test('classifica alertas de orçamento em 80% e 100%', () => {
  const budgets: BudgetRecord[] = [
    { id: 'b1', memberUids: ['u1', 'u2'], category: 'Mercado', monthlyLimit: 1000, updatedByUid: 'u1' },
    { id: 'b2', memberUids: ['u1', 'u2'], category: 'Lazer', monthlyLimit: 500, updatedByUid: 'u1' },
    { id: 'b3', memberUids: ['u1', 'u2'], category: 'Saúde', monthlyLimit: 400, updatedByUid: 'u1' },
  ];
  const txs = [
    makeTx({ id: '1', category: 'Mercado', amount: 850 }),
    makeTx({ id: '2', category: 'Lazer', amount: 520 }),
    makeTx({ id: '3', category: 'Saúde', amount: 100 }),
  ];
  const statuses = computeBudgetStatuses(budgets, txs);
  assert.equal(statuses.find((s) => s.budget.category === 'Lazer')?.level, 'exceeded');
  assert.equal(statuses.find((s) => s.budget.category === 'Mercado')?.level, 'warning');
  assert.equal(statuses.find((s) => s.budget.category === 'Saúde')?.level, 'ok');
});

test('shiftYearMonth e breakdown de categorias', () => {
  assert.equal(shiftYearMonth('2026-01', -1), '2025-12');
  assert.equal(shiftYearMonth('2026-12', 1), '2027-01');
  const slices = computeCategoryBreakdown([
    makeTx({ id: '1', category: 'Moradia', amount: 300 }),
    makeTx({ id: '2', category: 'Mercado', amount: 100 }),
  ]);
  assert.equal(slices[0].category, 'Moradia');
  assert.equal(slices[0].percentage, 75);
});

test('parseLocalizedAmount aceita formatos BR e US', () => {
  assert.equal(parseLocalizedAmount('R$ 1.234,56'), 1234.56);
  assert.equal(parseLocalizedAmount('-42,90'), -42.9);
  assert.equal(parseLocalizedAmount('1,234.56'), 1234.56);
});

test('parser CSV detecta delimitador, categoria e duplicados', () => {
  const existing = [
    makeTx({
      id: 'ex1',
      description: 'Supermercado Pão de Açúcar',
      amount: 215.5,
      type: 'EXPENSE',
      dateMillis: new Date(2026, 11, 5, 12, 0, 0).getTime(),
    }),
  ];
  const csv = [
    'Data;Descrição;Valor',
    '05/12/2026;Supermercado Pão de Açúcar;-215,50',
    '06/12/2026;Uber Trip;-32,40',
    '07/12/2026;Salário Empresa;6500,00',
  ].join('\n');

  const rows = parseCsvStatement(csv, existing);
  assert.equal(rows.length, 3);
  assert.equal(rows[0].isDuplicate, true);
  assert.equal(rows[0].selected, false);
  assert.equal(rows[1].category, 'Transporte');
  assert.equal(rows[1].type, 'EXPENSE');
  assert.equal(rows[2].type, 'INCOME');
  assert.equal(rows[2].amount, 6500);
});

test('parser OFX e texto de PDF extraem lançamentos', () => {
  const ofx = `
    <OFX><BANKMSGSRSV1><STMTTRNRS><STMTRS><BANKTRANLIST>
      <STMTTRN>
        <TRNTYPE>DEBIT
        <DTPOSTED>20261208120000
        <TRNAMT>-89.90
        <MEMO>Spotify Premium
      </STMTTRN>
    </BANKTRANLIST></STMTRS></STMTTRNRS></BANKMSGSRSV1></OFX>
  `;
  const ofxRows = parseOfxStatement(ofx);
  assert.equal(ofxRows.length, 1);
  assert.equal(ofxRows[0].category, 'Assinaturas');
  assert.equal(ofxRows[0].amount, 89.9);

  const pdfText = `
    10/12/2026 Drogasil Farmacia 74,20
    11/12/2026 Ifood Pedido 58,90
    Saldo anterior 1.200,00
  `;
  const pdfRows = parsePdfStatementText(pdfText);
  assert.equal(pdfRows.length, 2);
  assert.equal(pdfRows[0].category, 'Saúde');
  assert.equal(pdfRows[1].category, 'Alimentação');
  assert.equal(suggestCategoryFromText('Condomínio Residencial'), 'Moradia');
});
