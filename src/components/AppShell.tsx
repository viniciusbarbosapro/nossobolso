import React, { useEffect, useState } from 'react';
import {
  ArrowLeft,
  FileUp,
  Home,
  PieChart,
  Plus,
  ReceiptText,
  Target,
  Users,
  WifiOff,
} from 'lucide-react';
import type { Household, NavTab } from '../types/finance';
import { useOnlineStatus } from '../hooks/useOnlineStatus';
import { BrandMark } from './BrandMark';
import { PWAInstallButton } from './PWAInstallButton';

interface AppShellProps {
  activeTab: NavTab;
  onSelectTab: (tab: NavTab) => void;
  onNewTransaction: () => void;
  household: Household;
  isDemo: boolean;
  onExitDemo: () => void;
  children: React.ReactNode;
}

const DESKTOP_NAV: { id: NavTab; label: string; icon: React.ComponentType<{ className?: string }> }[] = [
  { id: 'home', label: 'Início', icon: Home },
  { id: 'ledger', label: 'Extrato', icon: ReceiptText },
  { id: 'analytics', label: 'Gráficos', icon: PieChart },
  { id: 'goals', label: 'Metas', icon: Target },
  { id: 'import', label: 'Importar e IA', icon: FileUp },
  { id: 'space', label: 'Espaço', icon: Users },
];

const MOBILE_NAV: { id: NavTab; label: string; icon: React.ComponentType<{ className?: string }> }[] = [
  { id: 'home', label: 'Início', icon: Home },
  { id: 'ledger', label: 'Extrato', icon: ReceiptText },
  { id: 'analytics', label: 'Gráficos', icon: PieChart },
  { id: 'goals', label: 'Metas', icon: Target },
  { id: 'import', label: 'Importar', icon: FileUp },
];

export const AppShell: React.FC<AppShellProps> = ({
  activeTab,
  onSelectTab,
  onNewTransaction,
  household,
  isDemo,
  onExitDemo,
  children,
}) => {
  const isOnline = useOnlineStatus();
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 4);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  return (
    <div className="min-h-dvh bg-[#F5F6F8] text-[#0F1722] flex flex-col lg:flex-row">
      {/* Sidebar Desktop */}
      <aside className="hidden lg:flex lg:flex-col lg:w-60 lg:shrink-0 bg-white border-r border-[#DFE3E8] sticky top-0 h-dvh">
        <div className="px-5 pt-6 pb-5 flex items-center gap-2.5">
          <BrandMark className="w-8 h-8 shrink-0" />
          <div className="min-w-0">
            <p className="text-[1.0625rem] font-bold tracking-tight leading-tight text-[#0F1722] truncate">
              NossoBolso
            </p>
            <p className="text-[0.8125rem] text-[#64707D] truncate">{household.name}</p>
          </div>
        </div>

        <div className="px-4 pb-5">
          <button
            type="button"
            onClick={onNewTransaction}
            className="w-full inline-flex items-center justify-center gap-2 rounded-lg bg-[#0E5A4C] px-3.5 py-2.5 text-[0.875rem] font-semibold text-white hover:bg-[#0B473C] transition-colors cursor-pointer"
          >
            <Plus className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span>Novo lançamento</span>
          </button>
        </div>

        <nav className="flex-1 px-3 space-y-0.5" aria-label="Navegação principal">
          {DESKTOP_NAV.map((item) => {
            const Icon = item.icon;
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                aria-current={active ? 'page' : undefined}
                onClick={() => onSelectTab(item.id)}
                className={`relative w-full flex items-center gap-3 rounded-lg px-3 py-2.5 text-[0.9375rem] transition-colors whitespace-nowrap cursor-pointer ${
                  active
                    ? 'bg-[#E3F0EC] text-[#0A3D34] font-semibold'
                    : 'text-[#4C5663] font-medium hover:bg-[#F5F6F8] hover:text-[#0F1722]'
                }`}
              >
                {active && (
                  <span
                    className="absolute left-0 top-2 bottom-2 w-[3px] rounded-full bg-[#0E5A4C]"
                    aria-hidden="true"
                  />
                )}
                <Icon
                  className={`w-[18px] h-[18px] shrink-0 ${active ? 'text-[#0E5A4C]' : 'text-[#64707D]'}`}
                  aria-hidden="true"
                />
                <span>{item.label}</span>
              </button>
            );
          })}
        </nav>

        <div className="p-4 border-t border-[#DFE3E8] space-y-3">
          {isDemo && (
            <div className="space-y-2">
              <button
                type="button"
                onClick={onExitDemo}
                className="w-full inline-flex items-center justify-center gap-2 rounded-lg border border-[#C9D0D9] bg-white px-3 py-2 text-[0.875rem] font-semibold text-[#0F1722] hover:bg-[#F5F6F8] transition-colors cursor-pointer"
              >
                <ArrowLeft className="w-4 h-4 shrink-0" aria-hidden="true" />
                <span>Voltar ao início</span>
              </button>
              <p className="text-[0.8125rem] text-[#64707D] text-center">
                Modo demonstração local
              </p>
            </div>
          )}
          <PWAInstallButton variant="sidebar" />
        </div>
      </aside>

      {/* Cabeçalho compacto Mobile */}
      <header
        className={`lg:hidden sticky top-0 z-30 bg-[#F5F6F8]/95 backdrop-blur-md px-4 h-14 flex items-center justify-between gap-3 transition-colors ${
          scrolled ? 'border-b border-[#DFE3E8]' : 'border-b border-transparent'
        }`}
      >
        <div className="flex items-center gap-2 min-w-0">
          {isDemo && (
            <button
              type="button"
              onClick={onExitDemo}
              className="inline-flex items-center gap-1 h-9 px-2.5 rounded-lg border border-[#DFE3E8] bg-white text-[0.8125rem] font-semibold text-[#0F1722] hover:bg-[#F5F6F8] transition-colors cursor-pointer shrink-0"
            >
              <ArrowLeft className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span>Voltar</span>
            </button>
          )}
          <BrandMark className="w-7 h-7 shrink-0" />
          <span className="text-[1rem] font-bold tracking-tight text-[#0F1722] truncate">
            NossoBolso
          </span>
        </div>
        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={onNewTransaction}
            aria-label="Novo lançamento"
            className="inline-flex items-center justify-center w-9 h-9 rounded-lg bg-[#0E5A4C] text-white hover:bg-[#0B473C] transition-colors cursor-pointer"
          >
            <Plus className="w-4 h-4" aria-hidden="true" />
          </button>
          <button
            type="button"
            onClick={() => onSelectTab('space')}
            aria-label="Configurações do espaço"
            aria-current={activeTab === 'space' ? 'page' : undefined}
            className={`inline-flex items-center justify-center w-9 h-9 rounded-lg border transition-colors cursor-pointer ${
              activeTab === 'space'
                ? 'border-[#0E5A4C] bg-[#E3F0EC] text-[#0E5A4C]'
                : 'border-[#DFE3E8] bg-white text-[#4C5663]'
            }`}
          >
            <Users className="w-4 h-4" aria-hidden="true" />
          </button>
        </div>
      </header>

      {/* Conteúdo principal */}
      <main className="flex-1 min-w-0 pb-24 lg:pb-12">
        <div className="w-full max-w-6xl mx-auto px-4 sm:px-6 lg:px-10 py-6 lg:py-8">
          {!isOnline && (
            <div
              role="status"
              className="mb-5 flex items-center gap-2 rounded-lg border border-[#FEDF89] bg-[#FFFAEB] px-4 py-2.5 text-[0.8125rem] font-medium text-[#7A2E0E]"
            >
              <WifiOff className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span>Sem conexão. Exibindo os últimos dados carregados.</span>
            </div>
          )}
          {children}
        </div>
      </main>

      {/* Barra inferior Mobile */}
      <nav
        aria-label="Navegação inferior"
        className="lg:hidden fixed bottom-0 left-0 right-0 z-40 bg-white/95 backdrop-blur-md border-t border-[#DFE3E8] grid grid-cols-5 pb-safe"
      >
        {MOBILE_NAV.map((item) => {
          const Icon = item.icon;
          const active = activeTab === item.id;
          return (
            <button
              key={item.id}
              type="button"
              aria-current={active ? 'page' : undefined}
              onClick={() => onSelectTab(item.id)}
              className={`min-h-[58px] flex flex-col items-center justify-center gap-1 text-[0.75rem] transition-colors cursor-pointer ${
                active ? 'text-[#0E5A4C] font-semibold' : 'text-[#64707D] font-medium'
              }`}
            >
              <Icon className="w-5 h-5" aria-hidden="true" />
              <span className="truncate max-w-full px-1">{item.label}</span>
            </button>
          );
        })}
      </nav>
    </div>
  );
};
