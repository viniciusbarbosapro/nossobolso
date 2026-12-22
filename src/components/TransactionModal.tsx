import React, { useEffect, useRef, useState } from 'react';
import { X } from 'lucide-react';
import {
  EXPENSE_CATEGORIES,
  INCOME_CATEGORIES,
  type FinanceScope,
  type Household,
  type TransactionRecord,
  type TransactionType,
} from '../types/finance';
import {
  getMemberName,
  parseDateInputToMillis,
  toDateInputValue,
  toYearMonth,
} from '../utils/finance';
import { attachLightDismissFallback, closeDialogSmoothly } from '../lib/dialog';

export interface TransactionDraft {
  id?: string;
  type: TransactionType;
  amount: number;
  category: string;
  scope: FinanceScope;
  ownerUid: string | null;
  paidByUid: string;
  description: string;
  dateMillis: number;
  recurringBillId?: string | null;
}

interface TransactionModalProps {
  open: boolean;
  household: Household;
  myUid: string;
  initial?: TransactionRecord | Partial<TransactionDraft> | null;
  onClose: () => void;
  onSave: (draft: TransactionDraft & { yearMonth: string }) => Promise<void>;
}

export const TransactionModal: React.FC<TransactionModalProps> = ({
  open,
  household,
  myUid,
  initial,
  onClose,
  onSave,
}) => {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const [type, setType] = useState<TransactionType>('EXPENSE');
  const [amountStr, setAmountStr] = useState('');
  const [description, setDescription] = useState('');
  const [category, setCategory] = useState<string>('Mercado');
  const [scope, setScope] = useState<FinanceScope>('SHARED');
  const [paidByUid, setPaidByUid] = useState<string>(myUid);
  const [dateStr, setDateStr] = useState<string>(toDateInputValue(Date.now()));
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;

    if (open) {
      const t = initial?.type ?? 'EXPENSE';
      setType(t);
      setAmountStr(
        typeof initial?.amount === 'number' && initial.amount > 0
          ? initial.amount.toFixed(2).replace('.', ',')
          : ''
      );
      setDescription(initial?.description ?? '');
      setCategory(initial?.category ?? (t === 'INCOME' ? 'Salário' : 'Mercado'));
      setScope(initial?.scope ?? 'SHARED');
      setPaidByUid(initial?.paidByUid ?? myUid);
      setDateStr(toDateInputValue(initial?.dateMillis ?? Date.now()));
      setError(null);
      if (!dialog.open) {
        dialog.showModal();
      }
    } else if (dialog.open) {
      void closeDialogSmoothly(dialog);
    }
  }, [open, initial, myUid]);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;

    const handleClose = () => {
      dialog.returnValue = '';
      onClose();
    };
    const handleCancel = (event: Event) => {
      event.preventDefault();
      void closeDialogSmoothly(dialog);
    };
    const detachFallback = attachLightDismissFallback(dialog, () => {
      void closeDialogSmoothly(dialog);
    });

    dialog.addEventListener('close', handleClose);
    dialog.addEventListener('cancel', handleCancel);
    return () => {
      dialog.removeEventListener('close', handleClose);
      dialog.removeEventListener('cancel', handleCancel);
      detachFallback();
    };
  }, [onClose]);

  const requestClose = () => {
    void closeDialogSmoothly(dialogRef.current);
  };

  const categories = type === 'INCOME' ? INCOME_CATEGORIES : EXPENSE_CATEGORIES;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    const parsedAmount = Number.parseFloat(amountStr.replace(/\./g, '').replace(',', '.'));
    if (!Number.isFinite(parsedAmount) || parsedAmount <= 0) {
      setError('Informe um valor válido maior que zero.');
      return;
    }
    if (!description.trim()) {
      setError('Informe uma descrição.');
      return;
    }
    const dateMillis = parseDateInputToMillis(dateStr);
    const yearMonth = toYearMonth(dateMillis);

    setSaving(true);
    try {
      await onSave({
        id: initial && 'id' in initial ? initial.id : undefined,
        type,
        amount: parsedAmount,
        category,
        scope,
        ownerUid: scope === 'PERSONAL' ? paidByUid : null,
        paidByUid,
        description: description.trim(),
        dateMillis,
        yearMonth,
        recurringBillId: initial?.recurringBillId ?? null,
      });
      requestClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erro ao salvar lançamento.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <dialog
      ref={dialogRef}
      {...({ closedby: 'any' } as Record<string, string>)}
      aria-labelledby="tx-modal-title"
      className="nb-dialog nb-dialog--sheet-mobile"
    >
      <div className="bg-white p-6 max-h-[90dvh] overflow-y-auto scrollbar-thin">
        <div className="flex items-center justify-between gap-4 pb-4 border-b border-[#DFE3E8]">
          <h1 id="tx-modal-title" className="text-[1.25rem] font-semibold text-[#0F1722]">
            {initial && 'id' in initial && initial.id ? 'Editar lançamento' : 'Novo lançamento'}
          </h1>
          <button
            type="button"
            onClick={requestClose}
            aria-label="Fechar janela"
            className="p-2 rounded-lg text-[#4C5663] hover:bg-[#ECEFF3] hover:text-[#0F1722] transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" aria-hidden="true" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="mt-5 space-y-4">
          <div className="grid grid-cols-2 rounded-lg bg-[#ECEFF3] p-1" role="group" aria-label="Tipo de lançamento">
            <button
              type="button"
              aria-pressed={type === 'EXPENSE'}
              onClick={() => {
                setType('EXPENSE');
                if (!(EXPENSE_CATEGORIES as readonly string[]).includes(category)) {
                  setCategory('Mercado');
                }
              }}
              className={`rounded-md py-2 text-[0.875rem] font-semibold transition-colors cursor-pointer ${
                type === 'EXPENSE'
                  ? 'bg-[#B42318] text-white'
                  : 'text-[#4C5663] hover:text-[#0F1722]'
              }`}
            >
              Despesa
            </button>
            <button
              type="button"
              aria-pressed={type === 'INCOME'}
              onClick={() => {
                setType('INCOME');
                if (!(INCOME_CATEGORIES as readonly string[]).includes(category)) {
                  setCategory('Salário');
                }
              }}
              className={`rounded-md py-2 text-[0.875rem] font-semibold transition-colors cursor-pointer ${
                type === 'INCOME'
                  ? 'bg-[#0E5A4C] text-white'
                  : 'text-[#4C5663] hover:text-[#0F1722]'
              }`}
            >
              Receita
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label htmlFor="tx-amount" className="block text-[0.8125rem] font-medium text-[#0F1722] mb-1.5">
                Valor (R$)
              </label>
              <input
                id="tx-amount"
                type="text"
                inputMode="decimal"
                required
                autoFocus
                enterKeyHint="next"
                value={amountStr}
                onChange={(e) => setAmountStr(e.target.value)}
                placeholder="0,00"
                className="w-full rounded-lg border border-[#C9D0D9] bg-white px-3.5 py-2.5 text-[0.9375rem] font-semibold tabular-nums text-[#0F1722] transition-colors focus:border-[#0E5A4C]"
              />
            </div>

            <div>
              <label htmlFor="tx-date" className="block text-[0.8125rem] font-medium text-[#0F1722] mb-1.5">
                Data
              </label>
              <input
                id="tx-date"
                type="date"
                required
                value={dateStr}
                onChange={(e) => setDateStr(e.target.value)}
                className="w-full rounded-lg border border-[#C9D0D9] bg-white px-3.5 py-2.5 text-[0.9375rem] text-[#0F1722] transition-colors focus:border-[#0E5A4C]"
              />
            </div>
          </div>

          <div>
            <label htmlFor="tx-desc" className="block text-[0.8125rem] font-medium text-[#0F1722] mb-1.5">
              Descrição
            </label>
            <input
              id="tx-desc"
              type="text"
              required
              maxLength={160}
              enterKeyHint="done"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Ex.: Supermercado, Aluguel, Salário"
              className="w-full rounded-lg border border-[#C9D0D9] bg-white px-3.5 py-2.5 text-[0.9375rem] text-[#0F1722] placeholder:text-[#64707D] transition-colors focus:border-[#0E5A4C]"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label htmlFor="tx-cat" className="block text-[0.8125rem] font-medium text-[#0F1722] mb-1.5">
                Categoria
              </label>
              <select
                id="tx-cat"
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                className="w-full rounded-lg border border-[#C9D0D9] bg-white px-3.5 py-2.5 text-[0.9375rem] text-[#0F1722] transition-colors focus:border-[#0E5A4C]"
              >
                {categories.map((cat) => (
                  <option key={cat} value={cat}>
                    {cat}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label htmlFor="tx-paidby" className="block text-[0.8125rem] font-medium text-[#0F1722] mb-1.5">
                {type === 'INCOME' ? 'Recebido por' : 'Pago por'}
              </label>
              <select
                id="tx-paidby"
                value={paidByUid}
                onChange={(e) => setPaidByUid(e.target.value)}
                className="w-full rounded-lg border border-[#C9D0D9] bg-white px-3.5 py-2.5 text-[0.9375rem] text-[#0F1722] transition-colors focus:border-[#0E5A4C]"
              >
                {household.memberUids.map((uid) => (
                  <option key={uid} value={uid}>
                    {getMemberName(household, uid, myUid)}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <span className="block text-[0.8125rem] font-medium text-[#0F1722] mb-1.5">Escopo</span>
            <div className="grid grid-cols-2 rounded-lg bg-[#ECEFF3] p-1" role="group" aria-label="Escopo do lançamento">
              <button
                type="button"
                aria-pressed={scope === 'SHARED'}
                onClick={() => setScope('SHARED')}
                className={`rounded-md py-2 text-[0.8125rem] font-semibold transition-colors cursor-pointer ${
                  scope === 'SHARED'
                    ? 'bg-white text-[#0F1722] shadow-[0_1px_2px_rgb(15_23_34_/_0.08)]'
                    : 'text-[#4C5663] hover:text-[#0F1722]'
                }`}
              >
                Compartilhado
              </button>
              <button
                type="button"
                aria-pressed={scope === 'PERSONAL'}
                onClick={() => setScope('PERSONAL')}
                className={`rounded-md py-2 text-[0.8125rem] font-semibold transition-colors cursor-pointer ${
                  scope === 'PERSONAL'
                    ? 'bg-white text-[#0F1722] shadow-[0_1px_2px_rgb(15_23_34_/_0.08)]'
                    : 'text-[#4C5663] hover:text-[#0F1722]'
                }`}
              >
                Individual
              </button>
            </div>
          </div>

          {error && (
            <div
              role="alert"
              className="rounded-lg border border-[#FECDCA] bg-[#FEF3F2] px-3.5 py-2.5 text-[0.8125rem] text-[#B42318]"
            >
              {error}
            </div>
          )}

          <div className="pt-2 flex items-center justify-end gap-3">
            <button
              type="button"
              onClick={requestClose}
              className="rounded-lg border border-[#DFE3E8] px-4 py-2.5 text-[0.875rem] font-medium text-[#4C5663] hover:bg-[#F5F6F8] hover:text-[#0F1722] transition-colors cursor-pointer"
            >
              Cancelar
            </button>
            <button
              type="submit"
              disabled={saving}
              className="rounded-lg bg-[#0E5A4C] px-5 py-2.5 text-[0.875rem] font-semibold text-white hover:bg-[#0B473C] disabled:opacity-60 transition-colors cursor-pointer"
            >
              {saving ? 'Salvando...' : 'Salvar lançamento'}
            </button>
          </div>
        </form>
      </div>
    </dialog>
  );
};
