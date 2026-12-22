import React, { useState } from 'react';
import {
  CheckCircle2,
  Pencil,
  Plus,
  RotateCcw,
  Search,
  Trash2,
} from 'lucide-react';
import {
  EXPENSE_CATEGORIES,
  type BillPaymentRecord,
  type FinanceScope,
  type Household,
  type RecurringBillRecord,
  type TransactionRecord,
  type ViewFilter,
} from '../types/finance';
import {
  filterTransactionsByView,
  formatBRL,
  formatDateShort,
  getBillPaymentForMonth,
  getMemberName,
  getPartnerUid,
} from '../utils/finance';
import { MonthToolbar } from '../components/MonthToolbar';

interface LedgerViewProps {
  household: Household;
  myUid: string;
  yearMonth: string;
  onChangeMonth: (next: string) => void;
  viewFilter: ViewFilter;
  onChangeFilter: (next: ViewFilter) => void;
  transactions: TransactionRecord[];
  recurringBills: RecurringBillRecord[];
  billPayments: BillPaymentRecord[];
  onNewTransaction: () => void;
  onEditTransaction: (tx: TransactionRecord) => void;
  onDeleteTransaction: (txId: string) => Promise<void>;
  onSaveBill: (bill: {
    id?: string;
    title: string;
    amount: number;
    category: string;
    scope: FinanceScope;
    ownerUid: string | null;
    dueDay: number;
    active: boolean;
  }) => Promise<void>;
  onDeleteBill: (billId: string) => Promise<void>;
  onPayBill: (bill: RecurringBillRecord) => Promise<void>;
  onUndoBillPayment: (payment: BillPaymentRecord) => Promise<void>;
}

export const LedgerView: React.FC<LedgerViewProps> = ({
  household,
  myUid,
  yearMonth,
  onChangeMonth,
  viewFilter,
  onChangeFilter,
  transactions,
  recurringBills,
  billPayments,
  onNewTransaction,
  onEditTransaction,
  onDeleteTransaction,
  onSaveBill,
  onDeleteBill,
  onPayBill,
  onUndoBillPayment,
}) => {
  const [subTab, setSubTab] = useState<'transactions' | 'bills'>('transactions');
  const [searchQuery, setSearchQuery] = useState('');
  const [typeFilter, setTypeFilter] = useState<'ALL' | 'EXPENSE' | 'INCOME'>('ALL');

  const [editingBillId, setEditingBillId] = useState<string | null>(null);
  const [billTitle, setBillTitle] = useState('');
  const [billAmount, setBillAmount] = useState('');
  const [billCategory, setBillCategory] = useState<string>('Contas');
  const [billDueDay, setBillDueDay] = useState('10');
  const [billScope, setBillScope] = useState<FinanceScope>('SHARED');
  const [showBillForm, setShowBillForm] = useState(false);
  const [savingBill, setSavingBill] = useState(false);

  const partnerUid = getPartnerUid(household, myUid);
  const monthAll = transactions.filter((t) => t.yearMonth === yearMonth);
  const scoped = filterTransactionsByView(monthAll, viewFilter, myUid, partnerUid);

  const visibleTxs = scoped.filter((t) => {
    if (typeFilter !== 'ALL' && t.type !== typeFilter) return false;
    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase();
      return (
        t.description.toLowerCase().includes(q) ||
        t.category.toLowerCase().includes(q)
      );
    }
    return true;
  });

  const resetBillForm = () => {
    setEditingBillId(null);
    setBillTitle('');
    setBillAmount('');
    setBillCategory('Contas');
    setBillDueDay('10');
    setBillScope('SHARED');
    setShowBillForm(false);
  };

  const handleEditBill = (bill: RecurringBillRecord) => {
    setEditingBillId(bill.id);
    setBillTitle(bill.title);
    setBillAmount(bill.amount.toFixed(2).replace('.', ','));
    setBillCategory(bill.category);
    setBillDueDay(String(bill.dueDay));
    setBillScope(bill.scope);
    setShowBillForm(true);
  };

  const handleBillSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const amount = Number.parseFloat(billAmount.replace(/\./g, '').replace(',', '.'));
    if (!billTitle.trim() || !Number.isFinite(amount) || amount <= 0) return;
    setSavingBill(true);
    try {
      await onSaveBill({
        id: editingBillId ?? undefined,
        title: billTitle.trim(),
        amount,
        category: billCategory,
        scope: billScope,
        ownerUid: billScope === 'PERSONAL' ? myUid : null,
        dueDay: Math.max(1, Math.min(31, Number(billDueDay) || 1)),
        active: true,
      });
      resetBillForm();
    } finally {
      setSavingBill(false);
    }
  };

  const activeBills = recurringBills.filter((b) => b.active);
  const paidCount = activeBills.filter((b) =>
    Boolean(getBillPaymentForMonth(b, billPayments, yearMonth))
  ).length;

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-4">
        <h1 className="text-[1.75rem] sm:text-[2rem] font-semibold text-[#0F1722] tracking-[-0.03em] leading-tight">
          Extrato e contas fixas
        </h1>

        <div
          className="inline-flex items-center p-1 rounded-lg bg-[#ECEFF3] self-start"
          role="tablist"
          aria-label="Seção do extrato"
        >
          <button
            type="button"
            role="tab"
            aria-selected={subTab === 'transactions'}
            onClick={() => setSubTab('transactions')}
            className={`px-3.5 py-1.5 text-[0.8125rem] font-semibold rounded-md transition-colors cursor-pointer whitespace-nowrap ${
              subTab === 'transactions'
                ? 'bg-white text-[#0F1722] shadow-[0_1px_2px_rgb(15_23_34_/_0.08)]'
                : 'text-[#4C5663] hover:text-[#0F1722]'
            }`}
          >
            Lançamentos
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={subTab === 'bills'}
            onClick={() => setSubTab('bills')}
            className={`px-3.5 py-1.5 text-[0.8125rem] font-semibold rounded-md transition-colors cursor-pointer whitespace-nowrap tabular-nums ${
              subTab === 'bills'
                ? 'bg-white text-[#0F1722] shadow-[0_1px_2px_rgb(15_23_34_/_0.08)]'
                : 'text-[#4C5663] hover:text-[#0F1722]'
            }`}
          >
            Contas fixas ({paidCount}/{activeBills.length})
          </button>
        </div>
      </div>

      <MonthToolbar
        yearMonth={yearMonth}
        onChangeMonth={onChangeMonth}
        viewFilter={subTab === 'transactions' ? viewFilter : undefined}
        onChangeFilter={subTab === 'transactions' ? onChangeFilter : undefined}
        household={household}
        myUid={myUid}
      />

      {subTab === 'transactions' ? (
        <section className="bg-white border border-[#DFE3E8] rounded-2xl p-5 sm:p-6 space-y-5">
          <div className="flex flex-col sm:flex-row gap-3">
            <div className="relative flex-1">
              <Search
                className="w-4 h-4 text-[#64707D] absolute left-3.5 top-1/2 -translate-y-1/2"
                aria-hidden="true"
              />
              <input
                type="search"
                enterKeyHint="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Buscar por descrição ou categoria..."
                aria-label="Buscar lançamentos"
                className="w-full rounded-lg border border-[#C9D0D9] bg-white pl-10 pr-4 py-2.5 text-[0.9375rem] text-[#0F1722] placeholder:text-[#64707D] transition-colors focus:border-[#0E5A4C]"
              />
            </div>

            <select
              value={typeFilter}
              onChange={(e) => setTypeFilter(e.target.value as 'ALL' | 'EXPENSE' | 'INCOME')}
              aria-label="Filtrar tipo de lançamento"
              className="rounded-lg border border-[#C9D0D9] bg-white px-3.5 py-2.5 text-[0.9375rem] text-[#0F1722]"
            >
              <option value="ALL">Despesas e receitas</option>
              <option value="EXPENSE">Apenas despesas</option>
              <option value="INCOME">Apenas receitas</option>
            </select>

            <button
              type="button"
              onClick={onNewTransaction}
              className="inline-flex items-center justify-center gap-1.5 rounded-lg bg-[#0E5A4C] px-4 py-2.5 text-[0.875rem] font-semibold text-white hover:bg-[#0B473C] transition-colors whitespace-nowrap cursor-pointer"
            >
              <Plus className="w-4 h-4" aria-hidden="true" />
              Adicionar
            </button>
          </div>

          {visibleTxs.length === 0 ? (
            <p className="py-12 text-center text-[0.9375rem] text-[#64707D]">
              Nenhum lançamento encontrado com os filtros atuais.
            </p>
          ) : (
            <ul className="divide-y divide-[#DFE3E8]">
              {visibleTxs.map((tx) => {
                const isIncome = tx.type === 'INCOME';
                return (
                  <li
                    key={tx.id}
                    className="py-3.5 flex items-center justify-between gap-3"
                  >
                    <div className="min-w-0 flex-1">
                      <p className="text-[0.9375rem] font-medium text-[#0F1722] truncate">
                        {tx.description}
                      </p>
                      <p className="mt-0.5 text-[0.8125rem] text-[#64707D]">
                        {formatDateShort(tx.dateMillis)} · {tx.category} ·{' '}
                        {tx.scope === 'SHARED' ? 'Juntos' : 'Individual'} ·{' '}
                        {getMemberName(household, tx.paidByUid, myUid)}
                      </p>
                    </div>

                    <div className="flex items-center gap-2 sm:gap-3 shrink-0">
                      <span
                        className={`text-[0.9375rem] font-semibold tabular-nums whitespace-nowrap ${
                          isIncome ? 'text-[#0E5A4C]' : 'text-[#0F1722]'
                        }`}
                      >
                        {isIncome ? '+' : '-'}
                        {formatBRL(tx.amount)}
                      </span>
                      <button
                        type="button"
                        onClick={() => onEditTransaction(tx)}
                        aria-label={`Editar ${tx.description}`}
                        className="p-2 rounded-lg text-[#4C5663] hover:bg-[#ECEFF3] hover:text-[#0F1722] transition-colors cursor-pointer"
                      >
                        <Pencil className="w-4 h-4" aria-hidden="true" />
                      </button>
                      <button
                        type="button"
                        onClick={() => void onDeleteTransaction(tx.id)}
                        aria-label={`Excluir ${tx.description}`}
                        className="p-2 rounded-lg text-[#64707D] hover:bg-[#FEF3F2] hover:text-[#B42318] transition-colors cursor-pointer"
                      >
                        <Trash2 className="w-4 h-4" aria-hidden="true" />
                      </button>
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
        </section>
      ) : (
        <section className="bg-white border border-[#DFE3E8] rounded-2xl p-5 sm:p-6">
          <div className="flex items-center justify-between gap-4 pb-4 border-b border-[#DFE3E8]">
            <div>
              <h2 className="text-[1.25rem] font-semibold text-[#0F1722]">
                Checklist mensal
              </h2>
              <p className="text-[0.8125rem] text-[#64707D] mt-0.5 tabular-nums">
                {paidCount} de {activeBills.length} contas fixas pagas neste mês.
              </p>
            </div>
            <button
              type="button"
              onClick={() => {
                if (showBillForm) resetBillForm();
                else setShowBillForm(true);
              }}
              className="inline-flex items-center gap-1.5 rounded-lg bg-[#0E5A4C] px-4 py-2 text-[0.8125rem] font-semibold text-white hover:bg-[#0B473C] transition-colors whitespace-nowrap cursor-pointer"
            >
              <Plus className="w-4 h-4" aria-hidden="true" />
              {showBillForm ? 'Fechar' : 'Nova conta fixa'}
            </button>
          </div>

          {showBillForm && (
            <form
              onSubmit={handleBillSubmit}
              className="my-5 p-4 rounded-xl bg-[#F5F6F8] grid grid-cols-1 sm:grid-cols-12 gap-3 items-end"
            >
              <div className="sm:col-span-4">
                <label htmlFor="bill-title" className="block text-[0.8125rem] font-medium text-[#0F1722] mb-1">
                  Nome da conta
                </label>
                <input
                  id="bill-title"
                  type="text"
                  required
                  value={billTitle}
                  onChange={(e) => setBillTitle(e.target.value)}
                  placeholder="Ex.: Energia elétrica"
                  className="w-full rounded-lg border border-[#C9D0D9] bg-white px-3 py-2 text-[0.9375rem]"
                />
              </div>
              <div className="sm:col-span-2">
                <label htmlFor="bill-amount" className="block text-[0.8125rem] font-medium text-[#0F1722] mb-1">
                  Valor (R$)
                </label>
                <input
                  id="bill-amount"
                  type="text"
                  inputMode="decimal"
                  required
                  value={billAmount}
                  onChange={(e) => setBillAmount(e.target.value)}
                  placeholder="0,00"
                  className="w-full rounded-lg border border-[#C9D0D9] bg-white px-3 py-2 text-[0.9375rem] tabular-nums"
                />
              </div>
              <div className="sm:col-span-2">
                <label htmlFor="bill-day" className="block text-[0.8125rem] font-medium text-[#0F1722] mb-1">
                  Dia venc.
                </label>
                <input
                  id="bill-day"
                  type="number"
                  min={1}
                  max={31}
                  required
                  value={billDueDay}
                  onChange={(e) => setBillDueDay(e.target.value)}
                  className="w-full rounded-lg border border-[#C9D0D9] bg-white px-3 py-2 text-[0.9375rem] tabular-nums"
                />
              </div>
              <div className="sm:col-span-2">
                <label htmlFor="bill-cat" className="block text-[0.8125rem] font-medium text-[#0F1722] mb-1">
                  Categoria
                </label>
                <select
                  id="bill-cat"
                  value={billCategory}
                  onChange={(e) => setBillCategory(e.target.value)}
                  className="w-full rounded-lg border border-[#C9D0D9] bg-white px-3 py-2 text-[0.9375rem]"
                >
                  {EXPENSE_CATEGORIES.map((c) => (
                    <option key={c} value={c}>{c}</option>
                  ))}
                </select>
              </div>
              <div className="sm:col-span-2">
                <label htmlFor="bill-scope" className="block text-[0.8125rem] font-medium text-[#0F1722] mb-1">
                  Escopo
                </label>
                <select
                  id="bill-scope"
                  value={billScope}
                  onChange={(e) => setBillScope(e.target.value as FinanceScope)}
                  className="w-full rounded-lg border border-[#C9D0D9] bg-white px-3 py-2 text-[0.9375rem]"
                >
                  <option value="SHARED">Juntos</option>
                  <option value="PERSONAL">Individual</option>
                </select>
              </div>
              <div className="sm:col-span-12 flex justify-end gap-2 pt-1">
                <button
                  type="button"
                  onClick={resetBillForm}
                  className="rounded-lg border border-[#DFE3E8] bg-white px-4 py-2 text-[0.8125rem] font-medium text-[#4C5663] hover:text-[#0F1722] transition-colors cursor-pointer"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  disabled={savingBill}
                  className="rounded-lg bg-[#0E5A4C] px-5 py-2 text-[0.8125rem] font-semibold text-white hover:bg-[#0B473C] transition-colors cursor-pointer"
                >
                  {savingBill ? 'Salvando...' : editingBillId ? 'Atualizar' : 'Salvar conta'}
                </button>
              </div>
            </form>
          )}

          {activeBills.length === 0 ? (
            <p className="py-12 text-center text-[0.9375rem] text-[#64707D]">
              Nenhuma conta fixa cadastrada ainda.
            </p>
          ) : (
            <ul className="divide-y divide-[#DFE3E8] mt-1">
              {activeBills.map((bill) => {
                const payment = getBillPaymentForMonth(bill, billPayments, yearMonth);
                return (
                  <li
                    key={bill.id}
                    className="py-4 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3"
                  >
                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        {payment && (
                          <CheckCircle2
                            className="w-4 h-4 text-[#0E5A4C] shrink-0"
                            aria-hidden="true"
                          />
                        )}
                        <p
                          className={`text-[0.9375rem] font-semibold truncate ${
                            payment ? 'text-[#64707D] line-through' : 'text-[#0F1722]'
                          }`}
                        >
                          {bill.title}
                        </p>
                      </div>
                      <p className="mt-0.5 text-[0.8125rem] text-[#64707D]">
                        Vence dia {bill.dueDay} · {bill.category} ·{' '}
                        {bill.scope === 'SHARED' ? 'Juntos' : 'Individual'}
                        {payment
                          ? ` · Pago por ${getMemberName(household, payment.paidByUid, myUid)}`
                          : ''}
                      </p>
                    </div>

                    <div className="flex items-center gap-2 sm:gap-3 shrink-0">
                      <span className="text-[0.9375rem] font-semibold tabular-nums text-[#0F1722]">
                        {formatBRL(payment ? payment.amount : bill.amount)}
                      </span>
                      {payment ? (
                        <button
                          type="button"
                          onClick={() => void onUndoBillPayment(payment)}
                          aria-label={`Desfazer ${bill.title}`}
                          className="inline-flex items-center gap-1 rounded-lg border border-[#DFE3E8] bg-[#F5F6F8] px-3 py-1.5 text-[0.8125rem] font-semibold text-[#4C5663] hover:text-[#0F1722] transition-colors cursor-pointer"
                        >
                          <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
                          Desfazer
                        </button>
                      ) : (
                        <button
                          type="button"
                          onClick={() => void onPayBill(bill)}
                          aria-label={`Pagar ${bill.title}`}
                          className="rounded-lg bg-[#0E5A4C] px-3.5 py-1.5 text-[0.8125rem] font-semibold text-white hover:bg-[#0B473C] transition-colors cursor-pointer"
                        >
                          Pagar
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => handleEditBill(bill)}
                        aria-label={`Editar ${bill.title}`}
                        className="p-2 rounded-lg text-[#4C5663] hover:bg-[#ECEFF3] transition-colors cursor-pointer"
                      >
                        <Pencil className="w-4 h-4" aria-hidden="true" />
                      </button>
                      <button
                        type="button"
                        onClick={() => void onDeleteBill(bill.id)}
                        aria-label={`Excluir ${bill.title}`}
                        className="p-2 rounded-lg text-[#64707D] hover:text-[#B42318] hover:bg-[#FEF3F2] transition-colors cursor-pointer"
                      >
                        <Trash2 className="w-4 h-4" aria-hidden="true" />
                      </button>
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
        </section>
      )}
    </div>
  );
};
