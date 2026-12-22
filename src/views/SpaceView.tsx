import React, { useState } from 'react';
import { Check, Copy, LogOut } from 'lucide-react';
import type { Household } from '../types/finance';
import { getMemberName, normalizeSplitRatio } from '../utils/finance';
import { PWAInstallButton } from '../components/PWAInstallButton';
import { ShaderBackground } from '../components/ShaderBackground';

interface SpaceViewProps {
  household: Household;
  myUid: string;
  userEmail: string;
  isDemo: boolean;
  onUpdateSettings: (updates: {
    name?: string;
    splitRatioOwner?: number;
    memberNames?: Record<string, string>;
  }) => Promise<void>;
  onSignOut: () => Promise<void>;
}

export const SpaceView: React.FC<SpaceViewProps> = ({
  household,
  myUid,
  userEmail,
  isDemo,
  onUpdateSettings,
  onSignOut,
}) => {
  const [name, setName] = useState(household.name);
  const [splitPercent, setSplitPercent] = useState(
    Math.round(normalizeSplitRatio(household.splitRatioOwner) * 100)
  );
  const [copied, setCopied] = useState(false);
  const [saving, setSaving] = useState(false);
  const [savedNotice, setSavedNotice] = useState(false);

  const ownerUid = household.createdByUid;
  const partnerUid = household.memberUids.find((id) => id !== ownerUid) ?? null;
  const ownerName = getMemberName(household, ownerUid, myUid);
  const partnerName = partnerUid ? getMemberName(household, partnerUid, myUid) : 'Parceiro(a)';

  const handleCopyCode = async () => {
    try {
      await navigator.clipboard.writeText(household.inviteCode);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      setCopied(false);
    }
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setSavedNotice(false);
    try {
      await onUpdateSettings({
        name: name.trim() || household.name,
        splitRatioOwner: splitPercent / 100,
      });
      setSavedNotice(true);
      setTimeout(() => setSavedNotice(false), 2500);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6 max-w-2xl">
      <h1 className="text-[1.75rem] sm:text-[2rem] font-semibold text-[#0F1722] tracking-[-0.03em] leading-tight">
        Espaço do casal
      </h1>

      {/* Convite */}
      <section className="relative overflow-hidden bg-[#0F1722] text-white rounded-2xl p-6 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <ShaderBackground className="absolute inset-0 pointer-events-none opacity-85" />
        <div
          aria-hidden="true"
          className="absolute inset-0 pointer-events-none bg-gradient-to-r from-[#0F1722]/75 via-[#0F1722]/60 to-[#0F1722]/80"
        />
        <div className="relative z-10">
          <p className="text-[0.8125rem] font-medium text-[#7CD4B9]">Código de convite</p>
          <p className="mt-1 text-[2rem] font-semibold tracking-[0.22em] text-white tabular-nums leading-tight">
            {household.inviteCode}
          </p>
          <p className="mt-1 text-[0.8125rem] text-[#E2E8F0]">
            Envie para conectar o parceiro(a) ao mesmo espaço.
          </p>
        </div>
        <button
          type="button"
          onClick={handleCopyCode}
          className="relative z-10 inline-flex items-center justify-center gap-2 rounded-lg bg-white px-4 py-2.5 text-[0.875rem] font-semibold text-[#0F1722] hover:bg-[#ECEFF3] transition-colors self-start sm:self-center cursor-pointer whitespace-nowrap"
        >
          {copied ? (
            <>
              <Check className="w-4 h-4 text-[#0E5A4C]" aria-hidden="true" />
              <span>Copiado</span>
            </>
          ) : (
            <>
              <Copy className="w-4 h-4 text-[#0E5A4C]" aria-hidden="true" />
              <span>Copiar código</span>
            </>
          )}
        </button>
      </section>

      {/* Configurações */}
      <form
        onSubmit={handleSave}
        className="bg-white border border-[#DFE3E8] rounded-2xl p-6 space-y-5"
      >
        <div>
          <label htmlFor="sp-name" className="block text-[0.8125rem] font-medium text-[#0F1722] mb-1.5">
            Nome do espaço
          </label>
          <input
            id="sp-name"
            type="text"
            maxLength={80}
            value={name}
            onChange={(e) => setName(e.target.value)}
            className="w-full rounded-lg border border-[#C9D0D9] bg-white px-3.5 py-2.5 text-[0.9375rem] text-[#0F1722]"
          />
        </div>

        <div>
          <div className="flex items-center justify-between text-[0.8125rem] mb-2">
            <label htmlFor="sp-split" className="font-medium text-[#0F1722]">
              Acerto proporcional das despesas juntas
            </label>
            <span className="font-semibold text-[#0E5A4C] tabular-nums">
              {ownerName} {splitPercent}% · {partnerName} {100 - splitPercent}%
            </span>
          </div>
          <input
            id="sp-split"
            type="range"
            min={0}
            max={100}
            step={5}
            value={splitPercent}
            onChange={(e) => setSplitPercent(Number(e.target.value))}
            className="w-full accent-[#0E5A4C]"
          />
        </div>

        <div className="pt-2 flex items-center justify-between gap-4">
          <div role="status" className="text-[0.8125rem] text-[#0E5A4C] font-medium">
            {savedNotice ? 'Alterações salvas.' : ''}
          </div>
          <button
            type="submit"
            disabled={saving}
            className="rounded-lg bg-[#0E5A4C] px-5 py-2.5 text-[0.875rem] font-semibold text-white hover:bg-[#0B473C] disabled:opacity-60 transition-colors cursor-pointer"
          >
            {saving ? 'Salvando...' : 'Salvar ajustes'}
          </button>
        </div>
      </form>

      {/* Membros e conta */}
      <section className="bg-white border border-[#DFE3E8] rounded-2xl p-6 space-y-5">
        <div>
          <h2 className="text-[1.25rem] font-semibold text-[#0F1722]">Membros</h2>
          <ul className="mt-3 divide-y divide-[#DFE3E8] text-[0.9375rem]">
            {household.memberUids.map((uid) => (
              <li key={uid} className="py-3 flex items-center justify-between gap-3">
                <span className="font-medium text-[#0F1722]">
                  {getMemberName(household, uid, myUid)}
                  {uid === myUid ? ' (Você)' : ''}
                </span>
                <span className="text-[0.8125rem] text-[#64707D]">
                  {uid === ownerUid ? 'Criador(a)' : 'Parceiro(a)'}
                </span>
              </li>
            ))}
          </ul>
        </div>

        <div className="pt-4 border-t border-[#DFE3E8] flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
          <div className="text-[0.8125rem] text-[#64707D]">
            {isDemo ? 'Sessão local de demonstração' : `Conectado como ${userEmail}`}
          </div>
          <div className="flex items-center gap-3">
            <PWAInstallButton variant="compact" />
            <button
              type="button"
              onClick={() => void onSignOut()}
              className="inline-flex items-center gap-1.5 rounded-lg border border-[#FECDCA] bg-[#FEF3F2] px-3 py-1.5 text-[0.8125rem] font-semibold text-[#B42318] hover:bg-[#FEE4E2] transition-colors cursor-pointer"
            >
              <LogOut className="w-3.5 h-3.5" aria-hidden="true" />
              {isDemo ? 'Sair da demo' : 'Sair'}
            </button>
          </div>
        </div>
      </section>
    </div>
  );
};
