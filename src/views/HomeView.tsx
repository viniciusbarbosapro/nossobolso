import React from 'react';
import {
  AlertTriangle,
  ArrowDownLeft,
  ArrowRight,
  ArrowUpRight,
  Check,
  Scale,
} from 'lucide-react';
import type {
  BillPaymentRecord,
  BudgetRecord,
  Household,
  NavTab,
  RecurringBillRecord,
  TransactionRecord,
  ViewFilter,
} from '../types/finance';
import {
  computeBudgetStatuses,
  computeMonthlyTotals,
  computeSettlement,
  filterTransactionsByView,
  formatBRL,
  formatDateShort,
  getBillPaymentForMonth,
  getMemberName,
  getPartnerUid,
} from '../utils/finance';
import { MonthToolbar } from '../components/MonthToolbar';
import { ShaderBackground } from '../components/ShaderBackground';

interface HomeViewProps {
  household: Household;
  myUid: string;
  yearMonth: string;
  onChangeMonth: (next: string) => void;
  viewFilter: ViewFilter;
  onChangeFilter: (next: ViewFilter) => void;
  transactions: TransactionRecord[];
  budgets: BudgetRecord[];
  recurringBills: RecurringBillRecord[];
  billPayments: BillPaymentRecord[];
  onNavigate: (tab: NavTab) => void;
  onPayBill: (bill: RecurringBillRecord) => void;
  onEditTransaction: (tx: TransactionRecord) => void;
}

export const HomeView: React.FC<HomeViewProps> = ({
  household,
  myUid,
  yearMonth,
  onChangeMonth,
  viewFilter,
  onChangeFilter,
  transactions,
  budgets,
  recurringBills,
  billPayments,
  onNavigate,
  onPayBill,
  onEditTransaction,
}) => {
  const partnerUid = getPartnerUid(household, myUid);
  const monthAll = transactions.filter((t) => t.yearMonth === yearMonth);
  const filtered = filterTransactionsByView(monthAll, viewFilter, myUid, partnerUid);
  const totals = computeMonthlyTotals(filtered);
  const settlement = computeSettlement(monthAll, household, myUid);
  const budgetAlerts = computeBudgetStatuses(budgets, monthAll).filter(
    (b) => b.level === 'warning' || b.level === 'exceeded'
  );

  const pendingBills = recurringBills.filter(
    (bill) => bill.active && !getBillPaymentForMonth(bill, billPayments, yearMonth)
  );
  const pendingTotal = pendingBills.reduce((acc, b) => acc + b.amount, 0);
  const recentTxs = filtered.slice(0, 6);

  return (
    <div className="space-y-7">
      <div className="space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-2">
          <h1 className="text-[1.75rem] sm:text-[2rem] font-semibold text-[#0F1722] tracking-[-0.03em] leading-tight">
            Resumo do mês
          </h1>
          <p className="text-[0.8125rem] text-[#64707D] tabular-nums">
            {filtered.length} {filtered.length === 1 ? 'lançamento' : 'lançamentos'} nesta visão
          </p>
        </div>

        <MonthToolbar
          yearMonth={yearMonth}
          onChangeMonth={onChangeMonth}
          viewFilter={viewFilter}
          onChangeFilter={onChangeFilter}
          household={household}
          myUid={myUid}
        />
      </div>

      {/* Saldo + Acerto do mês */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
        <div className="lg:col-span-7 bg-white border border-[#DFE3E8] rounded-2xl p-6 sm:p-7 flex flex-col justify-between">
          <div>
            <p className="text-[0.8125rem] font-medium text-[#64707D]">Saldo do período</p>
            <p
              className={`mt-2 text-[2.25rem] sm:text-[2.75rem] font-semibold leading-none tabular-nums tracking-[-0.035em] ${
                totals.balance < 0 ? 'text-[#B42318]' : 'text-[#0F1722]'
              }`}
            >
              {formatBRL(totals.balance)}
            </p>
          </div>

          <div className="mt-8 pt-6 border-t border-[#DFE3E8] grid grid-cols-2 gap-6">
            <div>
              <div className="flex items-center gap-1.5 text-[0.8125rem] font-medium text-[#0E5A4C]">
                <ArrowDownLeft className="w-4 h-4 shrink-0" aria-hidden="true" />
                <span>Receitas</span>
              </div>
              <p className="mt-1.5 text-[1.25rem] font-semibold tabular-nums text-[#0F1722]">
                {formatBRL(totals.income)}
              </p>
            </div>

            <div>
              <div className="flex items-center gap-1.5 text-[0.8125rem] font-medium text-[#B42318]">
                <ArrowUpRight className="w-4 h-4 shrink-0" aria-hidden="true" />
                <span>Despesas</span>
              </div>
              <p className="mt-1.5 text-[1.25rem] font-semibold tabular-nums text-[#0F1722]">
                {formatBRL(totals.expense)}
              </p>
            </div>
          </div>
        </div>

        {/* Bloco escuro de acerto proporcional com ShaderBackground sutil */}
        <div className="relative overflow-hidden lg:col-span-5 bg-[#0F1722] text-white rounded-2xl p-6 sm:p-7 flex flex-col justify-between">
          <ShaderBackground className="absolute inset-0 pointer-events-none opacity-85" />
          <div
            aria-hidden="true"
            className="absolute inset-0 pointer-events-none bg-gradient-to-br from-[#0F1722]/75 via-[#0F1722]/55 to-[#0F1722]/85"
          />

          <div className="relative z-10">
            <div className="flex items-center gap-2 text-[0.8125rem] font-medium text-[#7CD4B9]">
              <Scale className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span>Acerto proporcional</span>
            </div>

            {!settlement.hasPartner ? (
              <div className="mt-4">
                <p className="text-[1.25rem] font-semibold text-white">
                  Aguardando parceiro(a)
                </p>
                <p className="mt-2 text-[0.9375rem] text-[#E2E8F0] leading-relaxed">
                  Compartilhe o código{' '}
                  <strong className="font-semibold text-white tabular-nums tracking-wider">
                    {household.inviteCode}
                  </strong>{' '}
                  para dividir automaticamente as despesas juntas.
                </p>
              </div>
            ) : settlement.isBalanced ? (
              <div className="mt-4">
                <p className="text-[1.25rem] font-semibold text-white">
                  Contas em equilíbrio
                </p>
                <p className="mt-2 text-[0.9375rem] text-[#E2E8F0]">
                  Cada pessoa pagou a própria parte proporcional nas despesas do mês.
                </p>
              </div>
            ) : (
              <div className="mt-4">
                <p className="text-[1.25rem] font-semibold text-white tabular-nums leading-snug">
                  {settlement.debtorName} acerta {formatBRL(settlement.transferAmount)}
                </p>
                <p className="mt-1.5 text-[0.9375rem] text-[#E2E8F0]">
                  para {settlement.creditorName} sobre{' '}
                  <span className="tabular-nums font-medium text-white">
                    {formatBRL(settlement.sharedTotal)}
                  </span>{' '}
                  em gastos conjuntos.
                </p>
              </div>
            )}
          </div>

          <div className="relative z-10 mt-6 pt-4 border-t border-white/15 space-y-2.5 text-[0.8125rem]">
            <div className="flex items-center justify-between text-white">
              <span>
                {settlement.ownerName}{' '}
                <span className="text-[#CBD5E1]">
                  ({Math.round(settlement.ownerRatio * 100)}%)
                </span>
              </span>
              <span className="font-semibold tabular-nums">
                {formatBRL(settlement.ownerPaid)}
              </span>
            </div>
            {settlement.hasPartner && (
              <div className="flex items-center justify-between text-white">
                <span>
                  {settlement.partnerName}{' '}
                  <span className="text-[#CBD5E1]">
                    ({Math.round(settlement.partnerRatio * 100)}%)
                  </span>
                </span>
                <span className="font-semibold tabular-nums">
                  {formatBRL(settlement.partnerPaid)}
                </span>
              </div>
            )}
          </div>
        </div>
      </section>

      {/* Alertas de orçamento */}
      {budgetAlerts.length > 0 && (
        <section className="space-y-3">
          <div className="flex items-center justify-between gap-3">
            <h2 className="text-[1.25rem] font-semibold text-[#0F1722]">
              Alertas de orçamento
            </h2>
            <button
              type="button"
              onClick={() => onNavigate('analytics')}
              className="inline-flex items-center gap-1 text-[0.8125rem] font-semibold text-[#0E5A4C] hover:underline cursor-pointer"
            >
              Ajustar tetos <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
            </button>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {budgetAlerts.map((item) => {
              const exceeded = item.level === 'exceeded';
              return (
                <div
                  key={item.budget.id}
                  className={`rounded-xl border p-4 flex items-center justify-between gap-4 ${
                    exceeded
                      ? 'bg-[#FEF3F2] border-[#FECDCA]'
                      : 'bg-[#FFFAEB] border-[#FEDF89]'
                  }`}
                >
                  <div className="flex items-start gap-3 min-w-0">
                    <AlertTriangle
                      className={`w-4 h-4 mt-0.5 shrink-0 ${
                        exceeded ? 'text-[#B42318]' : 'text-[#B54708]'
                      }`}
                      aria-hidden="true"
                    />
                    <div className="min-w-0">
                      <p className="text-[0.9375rem] font-semibold text-[#0F1722] truncate">
                        {item.budget.category}
                      </p>
                      <p className="text-[0.8125rem] text-[#4C5663] tabular-nums">
                        {formatBRL(item.spent)} de {formatBRL(item.budget.monthlyLimit)} ·{' '}
                        {exceeded ? 'Acima do teto' : 'Atenção (80%+)'}
                      </p>
                    </div>
                  </div>
                  <span
                    className={`text-[1.125rem] font-semibold tabular-nums shrink-0 ${
                      exceeded ? 'text-[#B42318]' : 'text-[#B54708]'
                    }`}
                  >
                    {Math.round(item.percentage)}%
                  </span>
                </div>
              );
            })}
          </div>
        </section>
      )}

      {/* Contas fixas pendentes + Últimos lançamentos */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        <div className="lg:col-span-5 bg-white border border-[#DFE3E8] rounded-2xl p-6">
          <div className="flex items-center justify-between gap-3">
            <h2 className="text-[1.25rem] font-semibold text-[#0F1722]">
              Contas pendentes
            </h2>
            <button
              type="button"
              onClick={() => onNavigate('ledger')}
              className="text-[0.8125rem] font-semibold text-[#0E5A4C] hover:underline whitespace-nowrap cursor-pointer"
            >
              Ver todas
            </button>
          </div>

          {pendingBills.length === 0 ? (
            <div className="mt-6 py-6 text-center">
              <Check className="w-6 h-6 text-[#0E5A4C] mx-auto" aria-hidden="true" />
              <p className="mt-2 text-[0.9375rem] font-semibold text-[#0F1722]">
                Tudo pago neste mês
              </p>
              <p className="mt-1 text-[0.8125rem] text-[#64707D]">
                Nenhuma conta fixa em aberto.
              </p>
            </div>
          ) : (
            <>
              <p className="mt-1 text-[0.8125rem] text-[#64707D] tabular-nums">
                {pendingBills.length} {pendingBills.length === 1 ? 'conta' : 'contas'} · total{' '}
                {formatBRL(pendingTotal)}
              </p>
              <ul className="mt-4 divide-y divide-[#DFE3E8]">
                {pendingBills.slice(0, 4).map((bill) => (
                  <li key={bill.id} className="py-3.5 flex items-center justify-between gap-3">
                    <div className="min-w-0">
                      <p className="text-[0.9375rem] font-medium text-[#0F1722] truncate">
                        {bill.title}
                      </p>
                      <p className="text-[0.8125rem] text-[#64707D]">
                        Dia {bill.dueDay} · {bill.category}
                      </p>
                    </div>
                    <div className="flex items-center gap-3 shrink-0">
                      <span className="text-[0.9375rem] font-semibold tabular-nums text-[#0F1722]">
                        {formatBRL(bill.amount)}
                      </span>
                      <button
                        type="button"
                        onClick={() => onPayBill(bill)}
                        aria-label={`Pagar ${bill.title}`}
                        className="rounded-lg bg-[#0E5A4C] px-3 py-1.5 text-[0.8125rem] font-semibold text-white hover:bg-[#0B473C] transition-colors cursor-pointer"
                      >
                        Pagar
                      </button>
                    </div>
                  </li>
                ))}
              </ul>
            </>
          )}
        </div>

        <div className="lg:col-span-7 bg-white border border-[#DFE3E8] rounded-2xl p-6">
          <div className="flex items-center justify-between gap-3">
            <h2 className="text-[1.25rem] font-semibold text-[#0F1722]">
              Últimos lançamentos
            </h2>
            <button
              type="button"
              onClick={() => onNavigate('ledger')}
              className="text-[0.8125rem] font-semibold text-[#0E5A4C] hover:underline whitespace-nowrap cursor-pointer"
            >
              Abrir extrato
            </button>
          </div>

          {recentTxs.length === 0 ? (
            <p className="mt-6 py-8 text-center text-[0.9375rem] text-[#64707D]">
              Nenhum lançamento encontrado para este filtro e mês.
            </p>
          ) : (
            <ul className="mt-3 divide-y divide-[#DFE3E8]">
              {recentTxs.map((tx) => {
                const isIncome = tx.type === 'INCOME';
                return (
                  <li key={tx.id}>
                    <button
                      type="button"
                      onClick={() => onEditTransaction(tx)}
                      className="w-full py-3.5 flex items-center justify-between gap-3 text-left hover:bg-[#F5F6F8] rounded-lg px-2 -mx-2 transition-colors cursor-pointer"
                    >
                      <div className="min-w-0">
                        <p className="text-[0.9375rem] font-medium text-[#0F1722] truncate">
                          {tx.description}
                        </p>
                        <p className="mt-0.5 text-[0.8125rem] text-[#64707D]">
                          {tx.category} · {tx.scope === 'SHARED' ? 'Juntos' : 'Individual'} ·{' '}
                          {getMemberName(household, tx.paidByUid, myUid)} ·{' '}
                          {formatDateShort(tx.dateMillis)}
                        </p>
                      </div>
                      <span
                        className={`text-[0.9375rem] font-semibold tabular-nums whitespace-nowrap shrink-0 ${
                          isIncome ? 'text-[#0E5A4C]' : 'text-[#0F1722]'
                        }`}
                      >
                        {isIncome ? '+' : '-'}
                        {formatBRL(tx.amount)}
                      </span>
                    </button>
                  </li>
                );
              })}
            </ul>
          )}
        </div>
      </section>
    </div>
  );
};
