import React, { useState } from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { AlertTriangle, Plus, Trash2 } from 'lucide-react';
import {
  EXPENSE_CATEGORIES,
  type BudgetRecord,
  type Household,
  type TransactionRecord,
  type ViewFilter,
} from '../types/finance';
import {
  computeBudgetStatuses,
  computeCategoryBreakdown,
  computePartnerComparison,
  computeSixMonthSeries,
  filterTransactionsByView,
  formatBRL,
  formatCompactBRL,
  getPartnerUid,
} from '../utils/finance';
import { MonthToolbar } from '../components/MonthToolbar';

interface AnalyticsViewProps {
  household: Household;
  myUid: string;
  yearMonth: string;
  onChangeMonth: (next: string) => void;
  viewFilter: ViewFilter;
  onChangeFilter: (next: ViewFilter) => void;
  transactions: TransactionRecord[];
  budgets: BudgetRecord[];
  onSaveBudget: (category: string, monthlyLimit: number, existingId?: string) => Promise<void>;
  onDeleteBudget: (budgetId: string) => Promise<void>;
}

export const AnalyticsView: React.FC<AnalyticsViewProps> = ({
  household,
  myUid,
  yearMonth,
  onChangeMonth,
  viewFilter,
  onChangeFilter,
  transactions,
  budgets,
  onSaveBudget,
  onDeleteBudget,
}) => {
  const partnerUid = getPartnerUid(household, myUid);
  const monthAll = transactions.filter((t) => t.yearMonth === yearMonth);
  const filtered = filterTransactionsByView(monthAll, viewFilter, myUid, partnerUid);
  const slices = computeCategoryBreakdown(filtered);
  const totalExpenses = slices.reduce((acc, s) => acc + s.amount, 0);
  const sixMonths = computeSixMonthSeries(transactions, yearMonth);
  const partnerData = computePartnerComparison(monthAll, household, myUid);
  const budgetStatuses = computeBudgetStatuses(budgets, monthAll);

  const [selectedCategory, setSelectedCategory] = useState<string | null>(null);
  const [newCategory, setNewCategory] = useState<string>('Mercado');
  const [newLimit, setNewLimit] = useState('');
  const [savingBudget, setSavingBudget] = useState(false);
  const [budgetError, setBudgetError] = useState<string | null>(null);

  const activeSlice = selectedCategory
    ? slices.find((s) => s.category === selectedCategory) ?? null
    : null;

  const handleSaveBudget = async (e: React.FormEvent) => {
    e.preventDefault();
    setBudgetError(null);
    const val = Number.parseFloat(newLimit.replace(/\./g, '').replace(',', '.'));
    if (!Number.isFinite(val) || val <= 0) {
      setBudgetError('Informe um teto válido maior que zero.');
      return;
    }
    const existing = budgets.find((b) => b.category === newCategory);
    setSavingBudget(true);
    try {
      await onSaveBudget(newCategory, val, existing?.id);
      setNewLimit('');
    } catch (err) {
      setBudgetError(err instanceof Error ? err.message : 'Erro ao salvar orçamento.');
    } finally {
      setSavingBudget(false);
    }
  };

  return (
    <div className="space-y-7">
      <div className="space-y-5">
        <h1 className="text-[1.75rem] sm:text-[2rem] font-semibold text-[#0F1722] tracking-[-0.03em] leading-tight">
          Gráficos e orçamentos
        </h1>
        <MonthToolbar
          yearMonth={yearMonth}
          onChangeMonth={onChangeMonth}
          viewFilter={viewFilter}
          onChangeFilter={onChangeFilter}
          household={household}
          myUid={myUid}
        />
      </div>

      {/* Rosca interativa por categoria + comparativo entre parceiros */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
        <div className="lg:col-span-7 bg-white border border-[#DFE3E8] rounded-2xl p-6">
          <div className="flex items-start justify-between gap-4">
            <div>
              <h2 className="text-[1.25rem] font-semibold text-[#0F1722]">
                Despesas por categoria
              </h2>
              <p className="text-[0.8125rem] text-[#64707D] mt-0.5">
                Toque em uma fatia para destacar o valor.
              </p>
            </div>
            {activeSlice && (
              <button
                type="button"
                onClick={() => setSelectedCategory(null)}
                className="text-[0.8125rem] font-semibold text-[#0E5A4C] hover:underline cursor-pointer whitespace-nowrap"
              >
                Limpar seleção
              </button>
            )}
          </div>

          {slices.length === 0 ? (
            <p className="py-16 text-center text-[0.9375rem] text-[#64707D]">
              Sem despesas neste período para exibir o gráfico.
            </p>
          ) : (
            <div className="mt-5 grid grid-cols-1 sm:grid-cols-12 gap-6 items-center">
              <div className="sm:col-span-6 h-60 relative">
                <ResponsiveContainer width="100%" height="100%" minWidth={0}>
                  <PieChart>
                    <Pie
                      data={slices}
                      dataKey="amount"
                      nameKey="category"
                      innerRadius={62}
                      outerRadius={92}
                      paddingAngle={2}
                      isAnimationActive={false}
                      onClick={(_data, index) => {
                        const cat = slices[index]?.category;
                        if (!cat) return;
                        setSelectedCategory((prev) => (prev === cat ? null : cat));
                      }}
                    >
                      {slices.map((slice) => (
                        <Cell
                          key={slice.category}
                          fill={slice.color}
                          opacity={
                            !selectedCategory || selectedCategory === slice.category ? 1 : 0.28
                          }
                          className="cursor-pointer outline-none transition-opacity"
                        />
                      ))}
                    </Pie>
                    <Tooltip
                      formatter={(val: unknown) => formatBRL(Number(val ?? 0))}
                      contentStyle={{
                        backgroundColor: '#FFFFFF',
                        borderColor: '#DFE3E8',
                        borderRadius: '10px',
                        fontSize: '13px',
                        boxShadow: '0 8px 24px rgb(15 23 34 / 0.1)',
                      }}
                    />
                  </PieChart>
                </ResponsiveContainer>
                <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center text-center px-4">
                  <span className="text-[0.8125rem] text-[#64707D] truncate max-w-[116px]">
                    {activeSlice ? activeSlice.category : 'Total'}
                  </span>
                  <span className="text-[1.125rem] font-semibold tabular-nums text-[#0F1722]">
                    {formatCompactBRL(activeSlice ? activeSlice.amount : totalExpenses)}
                  </span>
                </div>
              </div>

              <ul className="sm:col-span-6 space-y-1 max-h-96 overflow-y-auto pr-1 scrollbar-thin">
                {slices.map((slice) => {
                  const active = selectedCategory === slice.category;
                  return (
                    <li key={slice.category}>
                      <button
                        type="button"
                        aria-pressed={active}
                        onClick={() =>
                          setSelectedCategory((prev) =>
                            prev === slice.category ? null : slice.category
                          )
                        }
                        className={`w-full flex items-center justify-between gap-3 rounded-lg px-3 py-2 text-left transition-colors cursor-pointer ${
                          active ? 'bg-[#E3F0EC]' : 'hover:bg-[#F5F6F8]'
                        }`}
                      >
                        <div className="flex items-center gap-2.5 min-w-0">
                          <span
                            className="w-2.5 h-2.5 rounded-full shrink-0"
                            style={{ backgroundColor: slice.color }}
                            aria-hidden="true"
                          />
                          <span className="text-[0.8125rem] font-medium text-[#0F1722] truncate">
                            {slice.category}
                          </span>
                        </div>
                        <div className="text-right shrink-0">
                          <span className="text-[0.8125rem] font-semibold tabular-nums text-[#0F1722]">
                            {formatBRL(slice.amount)}
                          </span>
                          <span className="ml-2 text-[0.8125rem] tabular-nums text-[#64707D]">
                            {Math.round(slice.percentage)}%
                          </span>
                        </div>
                      </button>
                    </li>
                  );
                })}
              </ul>
            </div>
          )}
        </div>

        {/* Comparativo entre parceiros */}
        <div className="lg:col-span-5 bg-white border border-[#DFE3E8] rounded-2xl p-6 flex flex-col">
          <div className="flex flex-wrap items-start justify-between gap-2">
            <div>
              <h2 className="text-[1.25rem] font-semibold text-[#0F1722]">
                Comparativo
              </h2>
              <p className="text-[0.8125rem] text-[#64707D] mt-0.5">
                Despesas juntas e individuais no mês.
              </p>
            </div>
            <div className="flex items-center gap-3 text-[0.8125rem] text-[#4C5663]">
              <span className="inline-flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded-sm bg-[#0E5A4C]" aria-hidden="true" />
                Juntos
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded-sm bg-[#0F1722]" aria-hidden="true" />
                Individual
              </span>
            </div>
          </div>

          <div className="mt-5 h-60 w-full">
            <ResponsiveContainer width="100%" height="100%" minWidth={0}>
              <BarChart data={partnerData} margin={{ top: 8, right: 8, left: 0, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#DFE3E8" vertical={false} />
                <XAxis dataKey="nome" tick={{ fontSize: 13, fill: '#4C5663' }} axisLine={false} tickLine={false} />
                <YAxis
                  width={62}
                  tickFormatter={(v) => formatCompactBRL(Number(v))}
                  tick={{ fontSize: 12, fill: '#64707D' }}
                  axisLine={false}
                  tickLine={false}
                />
                <Tooltip
                  formatter={(value: unknown) => formatBRL(Number(value ?? 0))}
                  contentStyle={{
                    backgroundColor: '#FFFFFF',
                    borderColor: '#DFE3E8',
                    borderRadius: '10px',
                    fontSize: '13px',
                  }}
                />
                <Bar dataKey="compartilhado" name="Compartilhado" fill="#0E5A4C" radius={[6, 6, 0, 0]} isAnimationActive={false} />
                <Bar dataKey="pessoal" name="Individual" fill="#0F1722" radius={[6, 6, 0, 0]} isAnimationActive={false} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </section>

      {/* Evolução 6 meses */}
      <section className="bg-white border border-[#DFE3E8] rounded-2xl p-6">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <h2 className="text-[1.25rem] font-semibold text-[#0F1722]">
              Receitas vs despesas (últimos 6 meses)
            </h2>
            <p className="text-[0.8125rem] text-[#64707D] mt-0.5">
              Evolução consolidada até o mês selecionado.
            </p>
          </div>
          <div className="flex items-center gap-4 text-[0.8125rem] text-[#4C5663]">
            <span className="inline-flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-sm bg-[#0E5A4C]" aria-hidden="true" />
              Receitas
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-sm bg-[#B42318]" aria-hidden="true" />
              Despesas
            </span>
          </div>
        </div>

        <div className="mt-6 h-72 w-full">
          <ResponsiveContainer width="100%" height="100%" minWidth={0}>
            <BarChart data={sixMonths} margin={{ top: 10, right: 12, left: 0, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#DFE3E8" vertical={false} />
              <XAxis dataKey="label" tick={{ fontSize: 13, fill: '#4C5663' }} axisLine={false} tickLine={false} />
              <YAxis
                width={68}
                tickFormatter={(v) => formatCompactBRL(Number(v))}
                tick={{ fontSize: 12, fill: '#64707D' }}
                axisLine={false}
                tickLine={false}
              />
              <Tooltip
                formatter={(value: unknown) => formatBRL(Number(value ?? 0))}
                contentStyle={{
                  backgroundColor: '#FFFFFF',
                  borderColor: '#DFE3E8',
                  borderRadius: '10px',
                  fontSize: '13px',
                }}
              />
              <Bar dataKey="receitas" name="Receitas" fill="#0E5A4C" radius={[6, 6, 0, 0]} isAnimationActive={false} />
              <Bar dataKey="despesas" name="Despesas" fill="#B42318" radius={[6, 6, 0, 0]} isAnimationActive={false} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </section>

      {/* Orçamentos mensais */}
      <section className="bg-white border border-[#DFE3E8] rounded-2xl p-6 space-y-6">
        <div>
          <h2 className="text-[1.25rem] font-semibold text-[#0F1722]">
            Tetos mensais por categoria
          </h2>
          <p className="text-[0.8125rem] text-[#64707D] mt-0.5">
            Alertas automáticos ao atingir 80% e 100% do limite.
          </p>
        </div>

        <form onSubmit={handleSaveBudget} className="grid grid-cols-1 sm:grid-cols-12 gap-3 items-end">
          <div className="sm:col-span-5">
            <label htmlFor="bud-cat" className="block text-[0.8125rem] font-medium text-[#0F1722] mb-1.5">
              Categoria
            </label>
            <select
              id="bud-cat"
              value={newCategory}
              onChange={(e) => setNewCategory(e.target.value)}
              className="w-full rounded-lg border border-[#C9D0D9] bg-white px-3.5 py-2.5 text-[0.9375rem] text-[#0F1722]"
            >
              {EXPENSE_CATEGORIES.map((cat) => (
                <option key={cat} value={cat}>
                  {cat}
                </option>
              ))}
            </select>
          </div>
          <div className="sm:col-span-4">
            <label htmlFor="bud-limit" className="block text-[0.8125rem] font-medium text-[#0F1722] mb-1.5">
              Teto mensal (R$)
            </label>
            <input
              id="bud-limit"
              type="text"
              inputMode="decimal"
              required
              value={newLimit}
              onChange={(e) => setNewLimit(e.target.value)}
              placeholder="1200,00"
              className="w-full rounded-lg border border-[#C9D0D9] bg-white px-3.5 py-2.5 text-[0.9375rem] tabular-nums text-[#0F1722]"
            />
          </div>
          <div className="sm:col-span-3">
            <button
              type="submit"
              disabled={savingBudget}
              className="w-full inline-flex items-center justify-center gap-1.5 rounded-lg bg-[#0E5A4C] px-4 py-2.5 text-[0.875rem] font-semibold text-white hover:bg-[#0B473C] disabled:opacity-60 transition-colors cursor-pointer"
            >
              <Plus className="w-4 h-4" aria-hidden="true" />
              Salvar teto
            </button>
          </div>
        </form>

        {budgetError && (
          <p role="alert" className="text-[0.8125rem] text-[#B42318]">
            {budgetError}
          </p>
        )}

        {budgetStatuses.length === 0 ? (
          <p className="py-6 text-center text-[0.9375rem] text-[#64707D]">
            Nenhum orçamento definido ainda.
          </p>
        ) : (
          <div className="divide-y divide-[#DFE3E8]">
            {budgetStatuses.map((item) => {
              const width = Math.min(100, Math.round(item.percentage));
              const barColor =
                item.level === 'exceeded'
                  ? 'bg-[#B42318]'
                  : item.level === 'warning'
                    ? 'bg-[#B54708]'
                    : 'bg-[#0E5A4C]';
              return (
                <div key={item.budget.id} className="py-4 space-y-2.5">
                  <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-1.5 sm:gap-3">
                    <div className="flex items-center flex-wrap gap-x-2.5 gap-y-1 min-w-0">
                      <span className="text-[0.9375rem] font-semibold text-[#0F1722]">
                        {item.budget.category}
                      </span>
                      {item.level !== 'ok' && (
                        <span
                          className={`inline-flex items-center gap-1 text-[0.8125rem] font-medium whitespace-nowrap ${
                            item.level === 'exceeded' ? 'text-[#B42318]' : 'text-[#B54708]'
                          }`}
                        >
                          <AlertTriangle className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                          {item.level === 'exceeded' ? 'Limite atingido' : 'Acima de 80%'}
                        </span>
                      )}
                    </div>
                    <div className="flex items-center justify-between sm:justify-end gap-3 shrink-0">
                      <span className="text-[0.8125rem] sm:text-[0.9375rem] tabular-nums text-[#0F1722]">
                        <strong>{formatBRL(item.spent)}</strong>{' '}
                        <span className="text-[#64707D]">
                          / {formatBRL(item.budget.monthlyLimit)} ({Math.round(item.percentage)}%)
                        </span>
                      </span>
                      <button
                        type="button"
                        onClick={() => onDeleteBudget(item.budget.id)}
                        aria-label={`Remover teto de ${item.budget.category}`}
                        className="p-1.5 rounded-lg text-[#64707D] hover:text-[#B42318] hover:bg-[#FEF3F2] transition-colors cursor-pointer"
                      >
                        <Trash2 className="w-4 h-4" aria-hidden="true" />
                      </button>
                    </div>
                  </div>
                  <div className="h-2 w-full rounded-full bg-[#ECEFF3] overflow-hidden">
                    <div
                      className={`h-full rounded-full transition-[width] duration-300 ease-out ${barColor}`}
                      style={{ width: `${width}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
};
