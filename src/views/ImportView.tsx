import React, { useState } from 'react';
import {
  AlertCircle,
  Camera,
  CheckCircle2,
  FileSpreadsheet,
  Loader2,
  Upload,
} from 'lucide-react';
import {
  EXPENSE_CATEGORIES,
  INCOME_CATEGORIES,
  type FinanceScope,
  type Household,
  type ParsedStatementRow,
  type ReceiptExtractionResult,
  type TransactionRecord,
} from '../types/finance';
import {
  formatBRL,
  getMemberName,
  parseDateInputToMillis,
  toDateInputValue,
  toYearMonth,
} from '../utils/finance';
import {
  extractTextFromPdfFile,
  parseCsvStatement,
  parseOfxStatement,
  parsePdfStatementText,
} from '../utils/parsers';

interface ImportViewProps {
  household: Household;
  myUid: string;
  existingTransactions: TransactionRecord[];
  onImportRows: (rows: ParsedStatementRow[], paidByUid: string) => Promise<number>;
  onSaveReceiptTransaction: (input: {
    type: 'EXPENSE';
    amount: number;
    category: string;
    scope: FinanceScope;
    ownerUid: string | null;
    paidByUid: string;
    description: string;
    dateMillis: number;
    yearMonth: string;
  }) => Promise<void>;
}

export const ImportView: React.FC<ImportViewProps> = ({
  household,
  myUid,
  existingTransactions,
  onImportRows,
  onSaveReceiptTransaction,
}) => {
  const [section, setSection] = useState<'statement' | 'receipt'>('statement');

  const [rows, setRows] = useState<ParsedStatementRow[]>([]);
  const [importPaidBy, setImportPaidBy] = useState(myUid);
  const [parsing, setParsing] = useState(false);
  const [importing, setImporting] = useState(false);
  const [statementMessage, setStatementMessage] = useState<string | null>(null);
  const [statementError, setStatementError] = useState<string | null>(null);

  const [extracting, setExtracting] = useState(false);
  const [receiptError, setReceiptError] = useState<string | null>(null);
  const [receiptSuccess, setReceiptSuccess] = useState<string | null>(null);
  const [receiptDraft, setReceiptDraft] = useState<{
    description: string;
    amount: string;
    date: string;
    category: string;
    scope: FinanceScope;
    paidByUid: string;
  } | null>(null);
  const [savingReceipt, setSavingReceipt] = useState(false);

  const handleStatementFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;

    setStatementError(null);
    setStatementMessage(null);
    setParsing(true);
    try {
      const lower = file.name.toLowerCase();
      let parsed: ParsedStatementRow[] = [];
      if (lower.endsWith('.ofx') || lower.endsWith('.qfx')) {
        const text = await file.text();
        parsed = parseOfxStatement(text, existingTransactions);
      } else if (lower.endsWith('.pdf')) {
        const pdfText = await extractTextFromPdfFile(file);
        parsed = parsePdfStatementText(pdfText, existingTransactions);
      } else {
        const text = await file.text();
        parsed = parseCsvStatement(text, existingTransactions);
      }

      if (parsed.length === 0) {
        setStatementError(
          'Não encontramos lançamentos reconhecíveis nesse arquivo. Verifique se o extrato contém data, descrição e valor.'
        );
      }
      setRows(parsed);
    } catch (err) {
      setStatementError(
        err instanceof Error ? err.message : 'Erro ao ler o arquivo enviado.'
      );
    } finally {
      setParsing(false);
    }
  };

  const updateRow = (tempId: string, patch: Partial<ParsedStatementRow>) => {
    setRows((prev) =>
      prev.map((row) => (row.tempId === tempId ? { ...row, ...patch } : row))
    );
  };

  const handleConfirmImport = async () => {
    setStatementError(null);
    setStatementMessage(null);
    setImporting(true);
    try {
      const count = await onImportRows(rows, importPaidBy);
      setStatementMessage(`${count} lançamentos importados para o extrato.`);
      setRows([]);
    } catch (err) {
      setStatementError(err instanceof Error ? err.message : 'Falha ao importar lançamentos.');
    } finally {
      setImporting(false);
    }
  };

  const handleReceiptFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;

    setReceiptError(null);
    setReceiptSuccess(null);
    setReceiptDraft(null);
    if (file.size > 10 * 1024 * 1024) {
      setReceiptError('O arquivo excede o limite de 10 MB.');
      return;
    }

    setExtracting(true);
    try {
      const dataUrl = await new Promise<string>((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => resolve(String(reader.result));
        reader.onerror = () => reject(new Error('Falha ao ler arquivo local.'));
        reader.readAsDataURL(file);
      });
      const base64Data = dataUrl.includes(',') ? dataUrl.split(',')[1] : dataUrl;

      const response = await fetch('/api/receipt/extract', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          base64Data,
          mimeType: file.type || 'image/jpeg',
          fileName: file.name,
        }),
      });
      const payload = await response.json();
      if (!response.ok) {
        throw new Error(payload?.error || 'Não foi possível analisar o comprovante.');
      }
      const extracted = payload as ReceiptExtractionResult;
      setReceiptDraft({
        description: extracted.merchant || extracted.summary || 'Comprovante',
        amount: extracted.totalAmount > 0 ? extracted.totalAmount.toFixed(2).replace('.', ',') : '',
        date: extracted.date || toDateInputValue(Date.now()),
        category: extracted.category || 'Outros',
        scope: 'SHARED',
        paidByUid: myUid,
      });
    } catch (err) {
      setReceiptError(
        err instanceof Error ? err.message : 'Erro ao processar nota fiscal.'
      );
    } finally {
      setExtracting(false);
    }
  };

  const handleSaveReceipt = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!receiptDraft) return;
    const amount = Number.parseFloat(
      receiptDraft.amount.replace(/\./g, '').replace(',', '.')
    );
    if (!Number.isFinite(amount) || amount <= 0) {
      setReceiptError('Informe um valor total válido.');
      return;
    }
    const dateMillis = parseDateInputToMillis(receiptDraft.date);
    setSavingReceipt(true);
    setReceiptError(null);
    try {
      await onSaveReceiptTransaction({
        type: 'EXPENSE',
        amount,
        category: receiptDraft.category,
        scope: receiptDraft.scope,
        ownerUid: receiptDraft.scope === 'PERSONAL' ? receiptDraft.paidByUid : null,
        paidByUid: receiptDraft.paidByUid,
        description: receiptDraft.description.trim() || 'Comprovante',
        dateMillis,
        yearMonth: toYearMonth(dateMillis),
      });
      setReceiptSuccess('Lançamento salvo no extrato.');
      setReceiptDraft(null);
    } catch (err) {
      setReceiptError(err instanceof Error ? err.message : 'Erro ao salvar lançamento.');
    } finally {
      setSavingReceipt(false);
    }
  };

  const selectedCount = rows.filter((r) => r.selected).length;
  const dupCount = rows.filter((r) => r.isDuplicate).length;

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-4">
        <h1 className="text-[1.75rem] sm:text-[2rem] font-semibold text-[#0F1722] tracking-[-0.03em] leading-tight">
          Importar extrato e notas
        </h1>

        <div
          className="inline-flex items-center p-1 rounded-lg bg-[#ECEFF3] self-start"
          role="tablist"
          aria-label="Modo de importação"
        >
          <button
            type="button"
            role="tab"
            aria-selected={section === 'statement'}
            onClick={() => setSection('statement')}
            className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 text-[0.8125rem] font-semibold rounded-md transition-colors cursor-pointer whitespace-nowrap ${
              section === 'statement'
                ? 'bg-white text-[#0F1722] shadow-[0_1px_2px_rgb(15_23_34_/_0.08)]'
                : 'text-[#4C5663] hover:text-[#0F1722]'
            }`}
          >
            <FileSpreadsheet className="w-4 h-4" aria-hidden="true" />
            Extrato
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={section === 'receipt'}
            onClick={() => setSection('receipt')}
            className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 text-[0.8125rem] font-semibold rounded-md transition-colors cursor-pointer whitespace-nowrap ${
              section === 'receipt'
                ? 'bg-white text-[#0F1722] shadow-[0_1px_2px_rgb(15_23_34_/_0.08)]'
                : 'text-[#4C5663] hover:text-[#0F1722]'
            }`}
          >
            <Camera className="w-4 h-4" aria-hidden="true" />
            Nota fiscal (IA)
          </button>
        </div>
      </div>

      {section === 'statement' ? (
        <section className="space-y-5">
          <div className="bg-white border border-dashed border-[#C9D0D9] rounded-2xl p-8 text-center">
            <Upload className="w-7 h-7 text-[#0E5A4C] mx-auto" aria-hidden="true" />
            <h2 className="mt-3 text-[1.25rem] font-semibold text-[#0F1722]">
              Envie seu extrato bancário ou fatura
            </h2>
            <p className="mt-1.5 text-[0.9375rem] text-[#4C5663] max-w-md mx-auto">
              Suporta CSV, OFX/QFX e PDF. Revise categorias, escopo e possíveis duplicados antes de
              confirmar.
            </p>
            <div className="mt-5 flex flex-col sm:flex-row items-center justify-center gap-3">
              <label className="inline-flex items-center justify-center gap-2 rounded-lg bg-[#0E5A4C] px-5 py-2.5 text-[0.875rem] font-semibold text-white hover:bg-[#0B473C] transition-colors cursor-pointer">
                {parsing ? (
                  <>
                    <Loader2 className="w-4 h-4 nb-spin" aria-hidden="true" />
                    <span>Processando arquivo...</span>
                  </>
                ) : (
                  <span>Selecionar CSV, OFX ou PDF</span>
                )}
                <input
                  type="file"
                  accept=".csv,.ofx,.qfx,.pdf,text/csv,application/pdf"
                  className="sr-only"
                  onChange={handleStatementFile}
                  disabled={parsing}
                />
              </label>

              <select
                value={importPaidBy}
                onChange={(e) => setImportPaidBy(e.target.value)}
                aria-label="Titular do extrato"
                className="rounded-lg border border-[#C9D0D9] bg-white px-4 py-2.5 text-[0.9375rem] text-[#0F1722]"
              >
                {household.memberUids.map((uid) => (
                  <option key={uid} value={uid}>
                    Titular: {getMemberName(household, uid, myUid)}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {statementError && (
            <div
              role="alert"
              className="rounded-xl border border-[#FECDCA] bg-[#FEF3F2] px-4 py-3 text-[0.875rem] text-[#B42318] flex items-center gap-2"
            >
              <AlertCircle className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span>{statementError}</span>
            </div>
          )}

          {statementMessage && (
            <div
              role="status"
              className="rounded-xl border border-[#B7DFD3] bg-[#E3F0EC] px-4 py-3 text-[0.875rem] text-[#0A3D34] flex items-center gap-2"
            >
              <CheckCircle2 className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span>{statementMessage}</span>
            </div>
          )}

          {rows.length > 0 && (
            <div className="bg-white border border-[#DFE3E8] rounded-2xl p-5 sm:p-6 space-y-5">
              <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 pb-4 border-b border-[#DFE3E8]">
                <div>
                  <h3 className="text-[1.25rem] font-semibold text-[#0F1722]">
                    Pré-visualização editável
                  </h3>
                  <p className="text-[0.8125rem] text-[#64707D] mt-0.5 tabular-nums">
                    {selectedCount} de {rows.length} selecionados
                    {dupCount > 0 ? ` · ${dupCount} possível(is) duplicado(s) desmarcado(s)` : ''}
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setRows([])}
                    className="rounded-lg border border-[#DFE3E8] px-4 py-2 text-[0.8125rem] font-medium text-[#4C5663] hover:bg-[#F5F6F8] transition-colors cursor-pointer"
                  >
                    Descartar
                  </button>
                  <button
                    type="button"
                    disabled={selectedCount === 0 || importing}
                    onClick={() => void handleConfirmImport()}
                    className="rounded-lg bg-[#0E5A4C] px-5 py-2 text-[0.8125rem] font-semibold text-white hover:bg-[#0B473C] disabled:opacity-50 transition-colors cursor-pointer"
                  >
                    {importing ? 'Importando...' : `Confirmar (${selectedCount})`}
                  </button>
                </div>
              </div>

              <div className="overflow-x-auto scrollbar-thin">
                <table className="w-full text-left border-collapse text-[0.8125rem]">
                  <thead>
                    <tr className="text-[#4C5663] border-b border-[#DFE3E8]">
                      <th scope="col" className="py-2.5 pr-2 font-semibold w-9">Incluir</th>
                      <th scope="col" className="py-2.5 px-2 font-semibold">Descrição</th>
                      <th scope="col" className="py-2.5 px-2 font-semibold">Data</th>
                      <th scope="col" className="py-2.5 px-2 font-semibold">Valor (R$)</th>
                      <th scope="col" className="py-2.5 px-2 font-semibold">Categoria</th>
                      <th scope="col" className="py-2.5 pl-2 font-semibold">Escopo</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#DFE3E8]">
                    {rows.map((row) => {
                      const catOptions =
                        row.type === 'INCOME' ? INCOME_CATEGORIES : EXPENSE_CATEGORIES;
                      return (
                        <tr
                          key={row.tempId}
                          className={row.isDuplicate ? 'bg-[#FFFAEB]' : ''}
                        >
                          <td className="py-3 pr-2 align-middle">
                            <input
                              type="checkbox"
                              checked={row.selected}
                              onChange={(e) =>
                                updateRow(row.tempId, { selected: e.target.checked })
                              }
                              aria-label={`Selecionar ${row.description}`}
                              className="w-4 h-4 accent-[#0E5A4C]"
                            />
                          </td>
                          <td className="py-3 px-2 min-w-[200px]">
                            <input
                              type="text"
                              value={row.description}
                              aria-label="Descrição do lançamento"
                              onChange={(e) =>
                                updateRow(row.tempId, { description: e.target.value })
                              }
                              className="w-full rounded-md border border-[#C9D0D9] bg-white px-2.5 py-1.5 text-[0.8125rem] text-[#0F1722]"
                            />
                            {row.isDuplicate && (
                              <span className="block mt-1 text-[0.8125rem] font-medium text-[#B54708]">
                                Duplicado: {row.duplicateReason}
                              </span>
                            )}
                          </td>
                          <td className="py-3 px-2 whitespace-nowrap">
                            <input
                              type="date"
                              aria-label="Data do lançamento"
                              value={toDateInputValue(row.dateMillis)}
                              onChange={(e) => {
                                const ms = parseDateInputToMillis(e.target.value);
                                updateRow(row.tempId, {
                                  dateMillis: ms,
                                  yearMonth: toYearMonth(ms),
                                });
                              }}
                              className="rounded-md border border-[#C9D0D9] bg-white px-2 py-1.5 text-[0.8125rem]"
                            />
                          </td>
                          <td className="py-3 px-2 whitespace-nowrap">
                            <input
                              type="text"
                              aria-label="Valor do lançamento"
                              value={row.amount.toFixed(2).replace('.', ',')}
                              onChange={(e) => {
                                const num = Number.parseFloat(
                                  e.target.value.replace(/\./g, '').replace(',', '.')
                                );
                                if (Number.isFinite(num) && num >= 0) {
                                  updateRow(row.tempId, { amount: num });
                                }
                              }}
                              className={`w-24 rounded-md border border-[#C9D0D9] bg-white px-2 py-1.5 text-[0.8125rem] font-semibold tabular-nums ${
                                row.type === 'INCOME' ? 'text-[#0E5A4C]' : 'text-[#B42318]'
                              }`}
                            />
                          </td>
                          <td className="py-3 px-2">
                            <select
                              aria-label="Categoria do lançamento"
                              value={row.category}
                              onChange={(e) =>
                                updateRow(row.tempId, { category: e.target.value })
                              }
                              className="rounded-md border border-[#C9D0D9] bg-white px-2 py-1.5 text-[0.8125rem]"
                            >
                              {catOptions.map((c) => (
                                <option key={c} value={c}>{c}</option>
                              ))}
                            </select>
                          </td>
                          <td className="py-3 pl-2">
                            <select
                              aria-label="Escopo do lançamento"
                              value={row.scope}
                              onChange={(e) =>
                                updateRow(row.tempId, {
                                  scope: e.target.value as FinanceScope,
                                })
                              }
                              className="rounded-md border border-[#C9D0D9] bg-white px-2 py-1.5 text-[0.8125rem]"
                            >
                              <option value="SHARED">Juntos</option>
                              <option value="PERSONAL">Individual</option>
                            </select>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
              <p className="text-[0.8125rem] text-[#4C5663] text-right tabular-nums">
                Soma selecionada:{' '}
                <strong className="text-[#0F1722]">
                  {formatBRL(
                    rows
                      .filter((r) => r.selected)
                      .reduce((acc, r) => acc + (r.type === 'INCOME' ? r.amount : -r.amount), 0)
                  )}
                </strong>
              </p>
            </div>
          )}
        </section>
      ) : (
        <section className="space-y-5">
          <div className="bg-white border border-dashed border-[#C9D0D9] rounded-2xl p-8 text-center">
            <Camera className="w-7 h-7 text-[#0E5A4C] mx-auto" aria-hidden="true" />
            <h2 className="mt-3 text-[1.25rem] font-semibold text-[#0F1722]">
              Ler nota fiscal ou comprovante com IA
            </h2>
            <p className="mt-1.5 text-[0.9375rem] text-[#4C5663] max-w-md mx-auto">
              Envie JPG, PNG, WEBP ou PDF de cupom, Pix ou recibo para preencher valor, data e
              categoria automaticamente.
            </p>
            <div className="mt-5">
              <label className="inline-flex items-center justify-center gap-2 rounded-lg bg-[#0E5A4C] px-5 py-2.5 text-[0.875rem] font-semibold text-white hover:bg-[#0B473C] transition-colors cursor-pointer">
                {extracting ? (
                  <>
                    <Loader2 className="w-4 h-4 nb-spin" aria-hidden="true" />
                    <span>Lendo comprovante...</span>
                  </>
                ) : (
                  <span>Enviar foto ou PDF</span>
                )}
                <input
                  type="file"
                  accept="image/*,application/pdf"
                  className="sr-only"
                  onChange={handleReceiptFile}
                  disabled={extracting}
                />
              </label>
            </div>
          </div>

          {receiptError && (
            <div
              role="alert"
              className="rounded-xl border border-[#FECDCA] bg-[#FEF3F2] px-4 py-3 text-[0.875rem] text-[#B42318]"
            >
              {receiptError}
            </div>
          )}

          {receiptSuccess && (
            <div
              role="status"
              className="rounded-xl border border-[#B7DFD3] bg-[#E3F0EC] px-4 py-3 text-[0.875rem] text-[#0A3D34] flex items-center gap-2"
            >
              <CheckCircle2 className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span>{receiptSuccess}</span>
            </div>
          )}

          {receiptDraft && (
            <form
              onSubmit={handleSaveReceipt}
              className="bg-white border border-[#DFE3E8] rounded-2xl p-6 space-y-4"
            >
              <h3 className="text-[1.25rem] font-semibold text-[#0F1722]">
                Revisar dados extraídos
              </h3>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label htmlFor="rc-desc" className="block text-[0.8125rem] font-medium text-[#0F1722] mb-1.5">
                    Estabelecimento / Descrição
                  </label>
                  <input
                    id="rc-desc"
                    type="text"
                    required
                    value={receiptDraft.description}
                    onChange={(e) =>
                      setReceiptDraft({ ...receiptDraft, description: e.target.value })
                    }
                    className="w-full rounded-lg border border-[#C9D0D9] bg-white px-3.5 py-2.5 text-[0.9375rem]"
                  />
                </div>
                <div>
                  <label htmlFor="rc-amount" className="block text-[0.8125rem] font-medium text-[#0F1722] mb-1.5">
                    Valor total (R$)
                  </label>
                  <input
                    id="rc-amount"
                    type="text"
                    inputMode="decimal"
                    required
                    value={receiptDraft.amount}
                    onChange={(e) =>
                      setReceiptDraft({ ...receiptDraft, amount: e.target.value })
                    }
                    className="w-full rounded-lg border border-[#C9D0D9] bg-white px-3.5 py-2.5 text-[0.9375rem] font-semibold tabular-nums"
                  />
                </div>
                <div>
                  <label htmlFor="rc-date" className="block text-[0.8125rem] font-medium text-[#0F1722] mb-1.5">
                    Data
                  </label>
                  <input
                    id="rc-date"
                    type="date"
                    required
                    value={receiptDraft.date}
                    onChange={(e) =>
                      setReceiptDraft({ ...receiptDraft, date: e.target.value })
                    }
                    className="w-full rounded-lg border border-[#C9D0D9] bg-white px-3.5 py-2.5 text-[0.9375rem]"
                  />
                </div>
                <div>
                  <label htmlFor="rc-cat" className="block text-[0.8125rem] font-medium text-[#0F1722] mb-1.5">
                    Categoria sugerida
                  </label>
                  <select
                    id="rc-cat"
                    value={receiptDraft.category}
                    onChange={(e) =>
                      setReceiptDraft({ ...receiptDraft, category: e.target.value })
                    }
                    className="w-full rounded-lg border border-[#C9D0D9] bg-white px-3.5 py-2.5 text-[0.9375rem]"
                  >
                    {EXPENSE_CATEGORIES.map((c) => (
                      <option key={c} value={c}>{c}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label htmlFor="rc-paidby" className="block text-[0.8125rem] font-medium text-[#0F1722] mb-1.5">
                    Pago por
                  </label>
                  <select
                    id="rc-paidby"
                    value={receiptDraft.paidByUid}
                    onChange={(e) =>
                      setReceiptDraft({ ...receiptDraft, paidByUid: e.target.value })
                    }
                    className="w-full rounded-lg border border-[#C9D0D9] bg-white px-3.5 py-2.5 text-[0.9375rem]"
                  >
                    {household.memberUids.map((uid) => (
                      <option key={uid} value={uid}>
                        {getMemberName(household, uid, myUid)}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label htmlFor="rc-scope" className="block text-[0.8125rem] font-medium text-[#0F1722] mb-1.5">
                    Escopo
                  </label>
                  <select
                    id="rc-scope"
                    value={receiptDraft.scope}
                    onChange={(e) =>
                      setReceiptDraft({
                        ...receiptDraft,
                        scope: e.target.value as FinanceScope,
                      })
                    }
                    className="w-full rounded-lg border border-[#C9D0D9] bg-white px-3.5 py-2.5 text-[0.9375rem]"
                  >
                    <option value="SHARED">Compartilhado</option>
                    <option value="PERSONAL">Individual</option>
                  </select>
                </div>
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setReceiptDraft(null)}
                  className="rounded-lg border border-[#DFE3E8] px-4 py-2.5 text-[0.875rem] font-medium text-[#4C5663] hover:bg-[#F5F6F8] transition-colors cursor-pointer"
                >
                  Descartar
                </button>
                <button
                  type="submit"
                  disabled={savingReceipt}
                  className="rounded-lg bg-[#0E5A4C] px-5 py-2.5 text-[0.875rem] font-semibold text-white hover:bg-[#0B473C] disabled:opacity-60 transition-colors cursor-pointer"
                >
                  {savingReceipt ? 'Salvando...' : 'Salvar no extrato'}
                </button>
              </div>
            </form>
          )}
        </section>
      )}
    </div>
  );
};
