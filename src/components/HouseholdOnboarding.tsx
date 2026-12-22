import React, { useState } from 'react';
import { ArrowRight, KeyRound, LogOut, Users } from 'lucide-react';
import { BrandMark } from './BrandMark';

interface HouseholdOnboardingProps {
  userName: string;
  userEmail: string;
  onCreate: (name: string, splitPercent: number) => Promise<void>;
  onJoin: (code: string) => Promise<void>;
  onSignOut: () => Promise<void>;
}

export const HouseholdOnboarding: React.FC<HouseholdOnboardingProps> = ({
  userName,
  userEmail,
  onCreate,
  onJoin,
  onSignOut,
}) => {
  const [mode, setMode] = useState<'create' | 'join'>('create');
  const [householdName, setHouseholdName] = useState('Nosso Lar');
  const [splitPercent, setSplitPercent] = useState(50);
  const [inviteCode, setInviteCode] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSubmitting(true);
    try {
      if (mode === 'create') {
        if (!householdName.trim()) {
          throw new Error('Escolha um nome para o espaço do casal.');
        }
        await onCreate(householdName.trim(), splitPercent / 100);
      } else {
        const cleaned = inviteCode.trim().toUpperCase().replace(/[^A-Z0-9]/g, '');
        if (cleaned.length !== 6) {
          throw new Error('Digite o código de 6 caracteres enviado pelo parceiro(a).');
        }
        await onJoin(cleaned);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Não foi possível concluir a operação.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-dvh bg-[#F5F6F8] flex flex-col">
      <header className="w-full max-w-lg mx-auto px-5 pt-8 pb-4 flex items-center justify-between gap-4">
        <div className="flex items-center gap-2.5">
          <BrandMark className="w-8 h-8" />
          <span className="text-[1.125rem] font-bold tracking-tight text-[#0F1722]">NossoBolso</span>
        </div>
        <button
          type="button"
          onClick={() => void onSignOut()}
          className="inline-flex items-center gap-1.5 text-[0.8125rem] font-medium text-[#4C5663] hover:text-[#0F1722] transition-colors cursor-pointer"
        >
          <LogOut className="w-4 h-4" aria-hidden="true" />
          Sair
        </button>
      </header>

      <main className="flex-1 flex items-center justify-center px-5 pb-12">
        <div className="w-full max-w-lg bg-white border border-[#DFE3E8] rounded-2xl p-6 sm:p-8 shadow-[0_6px_20px_rgb(15_23_34_/_0.04)]">
          <h1 className="text-2xl sm:text-[1.75rem] font-semibold tracking-tight text-[#0F1722]">
            Configure o espaço do casal
          </h1>
          <p className="mt-2 text-[0.9375rem] text-[#4C5663]">
            Olá, {userName} ({userEmail}). Crie um espaço novo ou entre com o código compartilhado.
          </p>

          <div
            className="mt-6 grid grid-cols-2 rounded-lg bg-[#ECEFF3] p-1"
            role="tablist"
            aria-label="Tipo de configuração"
          >
            <button
              type="button"
              role="tab"
              aria-selected={mode === 'create'}
              onClick={() => { setMode('create'); setError(null); }}
              className={`flex items-center justify-center gap-2 rounded-md px-3 py-2 text-[0.8125rem] font-semibold transition-colors cursor-pointer ${
                mode === 'create'
                  ? 'bg-white text-[#0F1722] shadow-[0_1px_2px_rgb(15_23_34_/_0.08)]'
                  : 'text-[#4C5663] hover:text-[#0F1722]'
              }`}
            >
              <Users className="w-4 h-4" aria-hidden="true" />
              Criar espaço
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={mode === 'join'}
              onClick={() => { setMode('join'); setError(null); }}
              className={`flex items-center justify-center gap-2 rounded-md px-3 py-2 text-[0.8125rem] font-semibold transition-colors cursor-pointer ${
                mode === 'join'
                  ? 'bg-white text-[#0F1722] shadow-[0_1px_2px_rgb(15_23_34_/_0.08)]'
                  : 'text-[#4C5663] hover:text-[#0F1722]'
              }`}
            >
              <KeyRound className="w-4 h-4" aria-hidden="true" />
              Tenho um código
            </button>
          </div>

          <form onSubmit={handleSubmit} className="mt-6 space-y-5">
            {mode === 'create' ? (
              <>
                <div>
                  <label htmlFor="hh-name" className="block text-[0.8125rem] font-medium text-[#0F1722] mb-1.5">
                    Nome do espaço
                  </label>
                  <input
                    id="hh-name"
                    type="text"
                    required
                    maxLength={80}
                    value={householdName}
                    onChange={(e) => setHouseholdName(e.target.value)}
                    placeholder="Ex.: Casa Jardins"
                    className="w-full rounded-lg border border-[#C9D0D9] bg-white px-3.5 py-2.5 text-[0.9375rem] text-[#0F1722] placeholder:text-[#64707D] transition-colors focus:border-[#0E5A4C]"
                  />
                </div>
                <div>
                  <div className="flex items-center justify-between text-[0.8125rem] mb-2">
                    <label htmlFor="hh-split" className="font-medium text-[#0F1722]">
                      Divisão das despesas juntas
                    </label>
                    <span className="font-semibold text-[#0E5A4C] tabular-nums">
                      Você {splitPercent}% · Parceiro(a) {100 - splitPercent}%
                    </span>
                  </div>
                  <input
                    id="hh-split"
                    type="range"
                    min={0}
                    max={100}
                    step={5}
                    value={splitPercent}
                    onChange={(e) => setSplitPercent(Number(e.target.value))}
                    className="w-full accent-[#0E5A4C]"
                  />
                </div>
              </>
            ) : (
              <div>
                <label htmlFor="hh-code" className="block text-[0.8125rem] font-medium text-[#0F1722] mb-1.5">
                  Código de convite (6 caracteres)
                </label>
                <input
                  id="hh-code"
                  type="text"
                  required
                  maxLength={6}
                  spellCheck={false}
                  autoComplete="off"
                  value={inviteCode}
                  onChange={(e) =>
                    setInviteCode(e.target.value.toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 6))
                  }
                  placeholder="AB12CD"
                  className="w-full rounded-lg border border-[#C9D0D9] bg-white px-4 py-3 text-center text-2xl font-semibold tracking-[0.28em] text-[#0F1722] tabular-nums uppercase transition-colors focus:border-[#0E5A4C]"
                />
              </div>
            )}

            {error && (
              <div
                role="alert"
                className="rounded-lg border border-[#FECDCA] bg-[#FEF3F2] px-3.5 py-2.5 text-[0.8125rem] text-[#B42318]"
              >
                {error}
              </div>
            )}

            <button
              type="submit"
              disabled={submitting}
              className="w-full inline-flex items-center justify-center gap-2 rounded-lg bg-[#0E5A4C] px-5 py-2.5 text-[0.9375rem] font-semibold text-white hover:bg-[#0B473C] disabled:opacity-60 transition-colors cursor-pointer"
            >
              <span>
                {submitting
                  ? 'Salvando...'
                  : mode === 'create'
                    ? 'Criar espaço do casal'
                    : 'Entrar no espaço'}
              </span>
              <ArrowRight className="w-4 h-4" aria-hidden="true" />
            </button>
          </form>
        </div>
      </main>
    </div>
  );
};
