import React, { useState } from 'react';
import { Pencil, Plus, Target, Trash2, X } from 'lucide-react';
import {
  GOAL_CATEGORIES,
  type GoalContributionRecord,
  type GoalRecord,
  type Household,
} from '../types/finance';
import {
  formatBRL,
  formatDateFull,
  getMemberName,
  parseDateInputToMillis,
  toDateInputValue,
} from '../utils/finance';

interface GoalsViewProps {
  household: Household;
  myUid: string;
  goals: GoalRecord[];
  contributionsByGoal: Record<string, GoalContributionRecord[]>;
  selectedGoalId: string | null;
  onSelectGoal: (goalId: string | null) => void;
  onSaveGoal: (goal: {
    id?: string;
    title: string;
    category: string;
    targetAmount: number;
    currentAmount: number;
    targetDate: string | null;
    note: string | null;
  }) => Promise<void>;
  onDeleteGoal: (goal: GoalRecord) => Promise<void>;
  onAddContribution: (
    goalId: string,
    amount: number,
    contributedByUid: string,
    note: string | null,
    dateMillis: number
  ) => Promise<void>;
  onDeleteContribution: (goal: GoalRecord, contribution: GoalContributionRecord) => Promise<void>;
}

export const GoalsView: React.FC<GoalsViewProps> = ({
  household,
  myUid,
  goals,
  contributionsByGoal,
  selectedGoalId,
  onSelectGoal,
  onSaveGoal,
  onDeleteGoal,
  onAddContribution,
  onDeleteContribution,
}) => {
  const [showGoalForm, setShowGoalForm] = useState(false);
  const [editingGoal, setEditingGoal] = useState<GoalRecord | null>(null);
  const [title, setTitle] = useState('');
  const [category, setCategory] = useState<string>('Reserva de Emergência');
  const [targetStr, setTargetStr] = useState('');
  const [initialStr, setInitialStr] = useState('0');
  const [targetDate, setTargetDate] = useState('');
  const [note, setNote] = useState('');

  const [contribAmount, setContribAmount] = useState('');
  const [contribBy, setContribBy] = useState(myUid);
  const [contribNote, setContribNote] = useState('');
  const [contribDate, setContribDate] = useState(toDateInputValue(Date.now()));
  const [savingContrib, setSavingContrib] = useState(false);

  const selectedGoal = goals.find((g) => g.id === selectedGoalId) ?? null;
  const selectedContributions = selectedGoal
    ? contributionsByGoal[selectedGoal.id] ?? []
    : [];

  const openNewGoal = () => {
    setEditingGoal(null);
    setTitle('');
    setCategory('Reserva de Emergência');
    setTargetStr('');
    setInitialStr('0');
    setTargetDate('');
    setNote('');
    setShowGoalForm(true);
  };

  const openEditGoal = (g: GoalRecord) => {
    setEditingGoal(g);
    setTitle(g.title);
    setCategory(g.category);
    setTargetStr(g.targetAmount.toFixed(2).replace('.', ','));
    setInitialStr(g.currentAmount.toFixed(2).replace('.', ','));
    setTargetDate(g.targetDate ?? '');
    setNote(g.note ?? '');
    setShowGoalForm(true);
  };

  const handleGoalSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const targetAmount = Number.parseFloat(targetStr.replace(/\./g, '').replace(',', '.'));
    const currentAmount = Number.parseFloat(initialStr.replace(/\./g, '').replace(',', '.')) || 0;
    if (!title.trim() || !Number.isFinite(targetAmount) || targetAmount <= 0) return;

    await onSaveGoal({
      id: editingGoal?.id,
      title: title.trim(),
      category,
      targetAmount,
      currentAmount: Math.max(0, currentAmount),
      targetDate: targetDate || null,
      note: note.trim() || null,
    });
    setShowGoalForm(false);
    setEditingGoal(null);
  };

  const handleContributionSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedGoal) return;
    const amount = Number.parseFloat(contribAmount.replace(/\./g, '').replace(',', '.'));
    if (!Number.isFinite(amount) || amount <= 0) return;
    setSavingContrib(true);
    try {
      await onAddContribution(
        selectedGoal.id,
        amount,
        contribBy,
        contribNote.trim() || null,
        parseDateInputToMillis(contribDate)
      );
      setContribAmount('');
      setContribNote('');
    } finally {
      setSavingContrib(false);
    }
  };

  const totalSaved = goals.reduce((acc, g) => acc + g.currentAmount, 0);
  const totalTarget = goals.reduce((acc, g) => acc + g.targetAmount, 0);

  return (
    <div className="space-y-7">
      <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-4">
        <h1 className="text-[1.75rem] sm:text-[2rem] font-semibold text-[#0F1722] tracking-[-0.03em] leading-tight">
          Metas e aportes
        </h1>
        <button
          type="button"
          onClick={openNewGoal}
          className="inline-flex items-center justify-center gap-2 rounded-lg bg-[#0E5A4C] px-4 py-2.5 text-[0.875rem] font-semibold text-white hover:bg-[#0B473C] transition-colors self-start cursor-pointer"
        >
          <Plus className="w-4 h-4" aria-hidden="true" />
          Nova meta
        </button>
      </div>

      {goals.length > 0 && (
        <section className="bg-white border border-[#DFE3E8] rounded-2xl p-6 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <p className="text-[0.8125rem] font-medium text-[#64707D]">Total acumulado</p>
            <p className="mt-1 text-[2rem] font-semibold tabular-nums text-[#0F1722] tracking-[-0.03em] leading-none">
              {formatBRL(totalSaved)}
            </p>
          </div>
          <p className="text-[0.9375rem] text-[#4C5663] tabular-nums">
            de {formatBRL(totalTarget)} planejados ·{' '}
            {totalTarget > 0 ? Math.round((totalSaved / totalTarget) * 100) : 0}% concluído
          </p>
        </section>
      )}

      {showGoalForm && (
        <form
          onSubmit={handleGoalSubmit}
          className="bg-white border border-[#DFE3E8] rounded-2xl p-6 space-y-4"
        >
          <div className="flex items-center justify-between">
            <h2 className="text-[1.25rem] font-semibold text-[#0F1722]">
              {editingGoal ? 'Editar meta' : 'Criar nova meta'}
            </h2>
            <button
              type="button"
              onClick={() => setShowGoalForm(false)}
              aria-label="Fechar formulário de meta"
              className="p-2 rounded-lg text-[#4C5663] hover:bg-[#ECEFF3] transition-colors cursor-pointer"
            >
              <X className="w-4 h-4" aria-hidden="true" />
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label htmlFor="goal-title" className="block text-[0.8125rem] font-medium text-[#0F1722] mb-1.5">
                Título
              </label>
              <input
                id="goal-title"
                type="text"
                required
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="Ex.: Viagem para a Serra"
                className="w-full rounded-lg border border-[#C9D0D9] bg-white px-3.5 py-2.5 text-[0.9375rem]"
              />
            </div>
            <div>
              <label htmlFor="goal-cat" className="block text-[0.8125rem] font-medium text-[#0F1722] mb-1.5">
                Categoria
              </label>
              <select
                id="goal-cat"
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                className="w-full rounded-lg border border-[#C9D0D9] bg-white px-3.5 py-2.5 text-[0.9375rem]"
              >
                {GOAL_CATEGORIES.map((c) => (
                  <option key={c} value={c}>{c}</option>
                ))}
              </select>
            </div>
            <div>
              <label htmlFor="goal-target" className="block text-[0.8125rem] font-medium text-[#0F1722] mb-1.5">
                Valor alvo (R$)
              </label>
              <input
                id="goal-target"
                type="text"
                inputMode="decimal"
                required
                value={targetStr}
                onChange={(e) => setTargetStr(e.target.value)}
                placeholder="10000,00"
                className="w-full rounded-lg border border-[#C9D0D9] bg-white px-3.5 py-2.5 text-[0.9375rem] tabular-nums"
              />
            </div>
            <div>
              <label htmlFor="goal-initial" className="block text-[0.8125rem] font-medium text-[#0F1722] mb-1.5">
                Valor já acumulado (R$)
              </label>
              <input
                id="goal-initial"
                type="text"
                inputMode="decimal"
                value={initialStr}
                onChange={(e) => setInitialStr(e.target.value)}
                className="w-full rounded-lg border border-[#C9D0D9] bg-white px-3.5 py-2.5 text-[0.9375rem] tabular-nums"
              />
            </div>
            <div>
              <label htmlFor="goal-date" className="block text-[0.8125rem] font-medium text-[#0F1722] mb-1.5">
                Data alvo (opcional)
              </label>
              <input
                id="goal-date"
                type="date"
                value={targetDate}
                onChange={(e) => setTargetDate(e.target.value)}
                className="w-full rounded-lg border border-[#C9D0D9] bg-white px-3.5 py-2.5 text-[0.9375rem]"
              />
            </div>
            <div>
              <label htmlFor="goal-note" className="block text-[0.8125rem] font-medium text-[#0F1722] mb-1.5">
                Observação (opcional)
              </label>
              <input
                id="goal-note"
                type="text"
                maxLength={300}
                value={note}
                onChange={(e) => setNote(e.target.value)}
                placeholder="Detalhes do plano"
                className="w-full rounded-lg border border-[#C9D0D9] bg-white px-3.5 py-2.5 text-[0.9375rem]"
              />
            </div>
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => setShowGoalForm(false)}
              className="rounded-lg border border-[#DFE3E8] px-4 py-2 text-[0.875rem] font-medium text-[#4C5663] hover:bg-[#F5F6F8] transition-colors cursor-pointer"
            >
              Cancelar
            </button>
            <button
              type="submit"
              className="rounded-lg bg-[#0E5A4C] px-5 py-2 text-[0.875rem] font-semibold text-white hover:bg-[#0B473C] transition-colors cursor-pointer"
            >
              Salvar meta
            </button>
          </div>
        </form>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        <section className="lg:col-span-6 space-y-3">
          {goals.length === 0 ? (
            <div className="bg-white border border-[#DFE3E8] rounded-2xl p-10 text-center">
              <Target className="w-7 h-7 text-[#0E5A4C] mx-auto" aria-hidden="true" />
              <p className="mt-3 text-[1.25rem] font-semibold text-[#0F1722]">
                Comecem a primeira meta
              </p>
              <p className="mt-1 text-[0.9375rem] text-[#64707D]">
                Reserva de emergência, viagem ou casa própria. Acompanhem cada aporte juntos.
              </p>
            </div>
          ) : (
            goals.map((g) => {
              const pct = g.targetAmount > 0 ? Math.min(100, (g.currentAmount / g.targetAmount) * 100) : 0;
              const selected = selectedGoalId === g.id;
              return (
                <div
                  key={g.id}
                  className={`rounded-2xl border p-5 transition-colors ${
                    selected
                      ? 'bg-[#E3F0EC]/55 border-[#0E5A4C]'
                      : 'bg-white border-[#DFE3E8] hover:border-[#C9D0D9]'
                  }`}
                >
                  <button
                    type="button"
                    aria-pressed={selected}
                    onClick={() => onSelectGoal(g.id)}
                    className="w-full text-left cursor-pointer"
                  >
                    <div className="flex items-start justify-between gap-4">
                      <div className="min-w-0">
                        <h3 className="text-[1.125rem] font-semibold text-[#0F1722] truncate">
                          {g.title}
                        </h3>
                        <p className="mt-0.5 text-[0.8125rem] text-[#64707D]">
                          {g.category}
                          {g.targetDate ? ` · até ${g.targetDate.split('-').reverse().join('/')}` : ''}
                        </p>
                      </div>
                      <span className="text-[1.125rem] font-semibold tabular-nums text-[#0E5A4C] shrink-0">
                        {Math.round(pct)}%
                      </span>
                    </div>

                    <div className="mt-4 h-2 w-full rounded-full bg-[#ECEFF3] overflow-hidden">
                      <div
                        className="h-full rounded-full bg-[#0E5A4C] transition-[width] duration-300 ease-out"
                        style={{ width: `${pct}%` }}
                      />
                    </div>

                    <div className="mt-3 flex items-center justify-between text-[0.8125rem] tabular-nums text-[#4C5663]">
                      <span>
                        <strong className="text-[#0F1722]">{formatBRL(g.currentAmount)}</strong>{' '}
                        guardados
                      </span>
                      <span>alvo {formatBRL(g.targetAmount)}</span>
                    </div>
                  </button>

                  <div className="mt-4 pt-3 border-t border-[#DFE3E8] flex items-center justify-end gap-2">
                    <button
                      type="button"
                      onClick={() => openEditGoal(g)}
                      className="inline-flex items-center gap-1.5 text-[0.8125rem] font-medium text-[#4C5663] hover:text-[#0F1722] px-2.5 py-1 rounded-lg hover:bg-white transition-colors cursor-pointer"
                    >
                      <Pencil className="w-3.5 h-3.5" aria-hidden="true" />
                      Editar
                    </button>
                    <button
                      type="button"
                      onClick={() => void onDeleteGoal(g)}
                      className="inline-flex items-center gap-1.5 text-[0.8125rem] font-medium text-[#B42318] hover:bg-[#FEF3F2] px-2.5 py-1 rounded-lg transition-colors cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                      Excluir
                    </button>
                  </div>
                </div>
              );
            })
          )}
        </section>

        <section className="lg:col-span-6 bg-white border border-[#DFE3E8] rounded-2xl p-6">
          {!selectedGoal ? (
            <div className="py-12 text-center">
              <p className="text-[1.125rem] font-semibold text-[#0F1722]">
                Selecione uma meta
              </p>
              <p className="mt-1 text-[0.9375rem] text-[#64707D]">
                Consulte o histórico de aportes e registre novas contribuições.
              </p>
            </div>
          ) : (
            <div className="space-y-6">
              <div>
                <h2 className="text-[1.25rem] font-semibold text-[#0F1722]">
                  {selectedGoal.title}
                </h2>
                <p className="mt-0.5 text-[0.8125rem] text-[#64707D]">
                  {selectedGoal.category}
                  {selectedGoal.note ? ` · ${selectedGoal.note}` : ''}
                </p>
              </div>

              <form
                onSubmit={handleContributionSubmit}
                className="p-4 rounded-xl bg-[#F5F6F8] space-y-3"
              >
                <p className="text-[0.8125rem] font-semibold text-[#0F1722]">Registrar aporte</p>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <input
                    type="text"
                    inputMode="decimal"
                    required
                    value={contribAmount}
                    onChange={(e) => setContribAmount(e.target.value)}
                    placeholder="Valor (R$)"
                    aria-label="Valor do aporte"
                    className="rounded-lg border border-[#C9D0D9] bg-white px-3 py-2 text-[0.9375rem] tabular-nums"
                  />
                  <select
                    value={contribBy}
                    onChange={(e) => setContribBy(e.target.value)}
                    aria-label="Quem realizou o aporte"
                    className="rounded-lg border border-[#C9D0D9] bg-white px-3 py-2 text-[0.9375rem]"
                  >
                    {household.memberUids.map((uid) => (
                      <option key={uid} value={uid}>
                        {getMemberName(household, uid, myUid)}
                      </option>
                    ))}
                  </select>
                  <input
                    type="date"
                    value={contribDate}
                    onChange={(e) => setContribDate(e.target.value)}
                    aria-label="Data do aporte"
                    className="rounded-lg border border-[#C9D0D9] bg-white px-3 py-2 text-[0.9375rem]"
                  />
                  <input
                    type="text"
                    maxLength={200}
                    value={contribNote}
                    onChange={(e) => setContribNote(e.target.value)}
                    placeholder="Observação opcional"
                    aria-label="Observação do aporte"
                    className="rounded-lg border border-[#C9D0D9] bg-white px-3 py-2 text-[0.9375rem]"
                  />
                </div>
                <button
                  type="submit"
                  disabled={savingContrib}
                  className="w-full rounded-lg bg-[#0E5A4C] px-4 py-2.5 text-[0.875rem] font-semibold text-white hover:bg-[#0B473C] disabled:opacity-60 transition-colors cursor-pointer"
                >
                  {savingContrib ? 'Registrando...' : 'Adicionar aporte'}
                </button>
              </form>

              <div>
                <h3 className="text-[0.9375rem] font-semibold text-[#0F1722]">
                  Histórico de aportes ({selectedContributions.length})
                </h3>
                {selectedContributions.length === 0 ? (
                  <p className="mt-3 text-[0.8125rem] text-[#64707D]">
                    Nenhum aporte registrado nesta meta ainda.
                  </p>
                ) : (
                  <ul className="mt-3 divide-y divide-[#DFE3E8]">
                    {selectedContributions.map((c) => (
                      <li key={c.id} className="py-3 flex items-center justify-between gap-3">
                        <div className="min-w-0">
                          <p className="text-[0.9375rem] font-medium text-[#0F1722]">
                            {getMemberName(household, c.contributedByUid, myUid)}
                          </p>
                          <p className="text-[0.8125rem] text-[#64707D]">
                            {formatDateFull(c.dateMillis)}
                            {c.note ? ` · ${c.note}` : ''}
                          </p>
                        </div>
                        <div className="flex items-center gap-2 shrink-0">
                          <span className="text-[0.9375rem] font-semibold tabular-nums text-[#0E5A4C]">
                            +{formatBRL(c.amount)}
                          </span>
                          <button
                            type="button"
                            onClick={() => void onDeleteContribution(selectedGoal, c)}
                            aria-label={`Remover aporte de ${formatBRL(c.amount)}`}
                            className="p-1.5 rounded-lg text-[#64707D] hover:text-[#B42318] hover:bg-[#FEF3F2] transition-colors cursor-pointer"
                          >
                            <Trash2 className="w-4 h-4" aria-hidden="true" />
                          </button>
                        </div>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            </div>
          )}
        </section>
      </div>
    </div>
  );
};
