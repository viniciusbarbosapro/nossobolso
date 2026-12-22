import React, { useEffect, useState } from 'react';
import {
  ArrowRight,
  BellRing,
  CalendarCheck2,
  Camera,
  Check,
  EyeOff,
  Scale,
  ShieldCheck,
  Smartphone,
  Wallet,
} from 'lucide-react';
import { BrandMark } from './BrandMark';
import { ShaderBackground } from './ShaderBackground';
import coupleHomeImg from '../assets/images/couple_home_overview.jpg';
import receiptCaptureImg from '../assets/images/receipt_capture_editorial.jpg';

interface LandingPageProps {
  onOpenAuth: (mode?: 'login' | 'signup') => void;
  onStartDemo: () => void;
}

type PreviewTabId = 'settlement' | 'bills' | 'ai';

const PREVIEW_TABS: { id: PreviewTabId; label: string }[] = [
  { id: 'settlement', label: 'Acerto do mês' },
  { id: 'bills', label: 'Contas e extrato' },
  { id: 'ai', label: 'Metas e IA' },
];

const FEATURE_ITEMS = [
  { icon: Scale, title: 'Acerto proporcional configurável', description: 'Ajustem o percentual do casal (50/50, 60/40 ou outro acordo) e vejam a diferença do mês na hora.' },
  { icon: EyeOff, title: 'Visão conjunta ou individual', description: 'Alternem entre todos os gastos do casal, apenas despesas juntas ou os lançamentos de cada pessoa.' },
  { icon: CalendarCheck2, title: 'Checklist de contas fixas', description: 'Aluguel, luz, internet e condomínio organizados por vencimento, com baixa direta no extrato.' },
  { icon: BellRing, title: 'Tetos de gasto e gráficos claros', description: 'Limites mensais por categoria com avisos aos 80% e 100%, mais comparativo dos últimos 6 meses.' },
  { icon: Camera, title: 'Importação CSV, OFX e PDF', description: 'Revisem tudo em tabela editável com proteção contra lançamentos repetidos antes de salvar.' },
  { icon: Smartphone, title: 'Metas e app instalável', description: 'Acompanhem reserva de emergência e planos futuros em conjunto direto pela tela inicial do celular.' },
];

export const LandingPage: React.FC<LandingPageProps> = ({ onOpenAuth, onStartDemo }) => {
  const [scrolled, setScrolled] = useState(false);
  const [activePreview, setActivePreview] = useState<PreviewTabId>('settlement');
  const [splitRatio, setSplitRatio] = useState<50 | 60>(50);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 12);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  const handleTabKeyDown = (e: React.KeyboardEvent, index: number) => {
    if (e.key !== 'ArrowRight' && e.key !== 'ArrowLeft') return;
    e.preventDefault();
    const delta = e.key === 'ArrowRight' ? 1 : -1;
    const nextIdx = (index + delta + PREVIEW_TABS.length) % PREVIEW_TABS.length;
    const nextTab = PREVIEW_TABS[nextIdx];
    setActivePreview(nextTab.id);
    document.getElementById('preview-tab-' + nextTab.id)?.focus();
  };

  const sharedTotal = 4200;
  const anaPaid = 2510;
  const brunoPaid = 1690;
  const anaShouldPay = Math.round((sharedTotal * splitRatio) / 100);
  const transferAmount = Math.abs(anaPaid - anaShouldPay);
  const debtor = anaPaid >= anaShouldPay ? 'Bruno' : 'Ana';
  const creditor = anaPaid >= anaShouldPay ? 'Ana' : 'Bruno';

  const navItems = [
    { href: '#como-funciona', label: 'Como funciona' },
    { href: '#recursos', label: 'Recursos' },
    { href: '#seguranca', label: 'Clareza & privacidade' },
  ];

  return (
    <div className="min-h-dvh bg-[#F5F6F8] text-[#0F1722] flex flex-col">
      <header className={scrolled ? 'fixed inset-x-0 top-0 z-40 transition-colors duration-150 bg-[#0F1722]/95 backdrop-blur-md border-b border-white/10' : 'fixed inset-x-0 top-0 z-40 transition-colors duration-150 bg-[#0F1722]/35 backdrop-blur-xs border-b border-transparent'}>
        <div className="w-full max-w-6xl mx-auto px-5 sm:px-8 h-16 grid grid-cols-[1fr_auto_1fr] items-center gap-4">
          <a href="#topo" className="flex items-center gap-2.5 shrink-0 justify-self-start">
            <BrandMark className="w-8 h-8" />
            <span className="text-[1.1875rem] font-bold tracking-[-0.03em] text-white whitespace-nowrap">NossoBolso</span>
          </a>
          <nav aria-label="Navegação da página" className="hidden md:flex items-center gap-7 justify-self-center">
            {navItems.map((item) => (
              <a key={item.href} href={item.href} className="text-[0.875rem] font-medium text-[#E2E8F0] hover:text-white transition-colors whitespace-nowrap">{item.label}</a>
            ))}
          </nav>
          <div className="flex items-center gap-3 shrink-0 justify-self-end">
            <button type="button" onClick={() => onOpenAuth('login')} className="inline-flex items-center justify-center rounded-lg bg-[#0E5A4C] px-4 py-2 text-[0.875rem] font-semibold text-white hover:bg-[#137361] transition-colors whitespace-nowrap cursor-pointer shadow-sm">Entrar ou criar conta</button>
          </div>
        </div>
      </header>

      <main id="topo" className="flex-1">
        <section className="relative overflow-hidden bg-[#0F1722] text-white pt-28 sm:pt-32 pb-28 sm:pb-36">
          <ShaderBackground className="absolute inset-0 pointer-events-none" />
          <div aria-hidden="true" className="absolute inset-0 pointer-events-none bg-gradient-to-b from-[#0F1722]/72 via-[#0F1722]/45 to-[#0F1722]/88" />
          <div className="relative z-10 w-full max-w-5xl mx-auto px-5 sm:px-8 text-center">
            <p className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/5 px-3 py-1 text-[0.75rem] sm:text-[0.8125rem] font-medium tracking-[0.06em] uppercase text-[#D7E2EE]">
              <span className="w-1.5 h-1.5 rounded-full bg-[#7CD4B9]" aria-hidden="true" />
              O novo padrão das finanças a dois
            </p>
            <h1 className="mt-6 text-[2.5rem] sm:text-[3.75rem] lg:text-[4.5rem] font-semibold tracking-[-0.045em] leading-[1.02] text-white text-balance">
              Mais que uma planilha.
              <br />
              <span className="text-[#7CD4B9]">Um jeito melhor de dividir.</span>
            </h1>
            <p className="mt-6 text-[1rem] sm:text-[1.125rem] text-[#D9E3ED] max-w-[52ch] mx-auto leading-relaxed text-pretty">
              Acompanhem gastos compartilhados, contas fixas e metas em um único lugar — com a privacidade dos gastos pessoais de cada um.
            </p>
            <div className="mt-8 flex flex-col sm:flex-row items-center justify-center gap-3 sm:gap-4">
              <button type="button" onClick={() => onOpenAuth('signup')} className="inline-flex items-center justify-center gap-2 rounded-lg bg-[#0E5A4C] px-6 py-3 text-[0.9375rem] font-semibold text-white hover:bg-[#137361] transition-colors cursor-pointer shadow-sm w-full sm:w-auto">
                <span>Criar conta do casal</span>
                <ArrowRight className="w-4 h-4" aria-hidden="true" />
              </button>
              <button type="button" onClick={onStartDemo} className="inline-flex items-center justify-center gap-2 rounded-lg bg-white/8 border border-white/20 px-6 py-3 text-[0.9375rem] font-semibold text-white hover:bg-white/14 transition-colors cursor-pointer w-full sm:w-auto">
                <span>Explorar demonstração</span>
              </button>
            </div>
            <p className="mt-6 text-[0.8125rem] text-[#B7C6D6]">Feito para casais que querem clareza em cada pagamento.</p>
          </div>
        </section>

        <section aria-label="Prévia interativa do NossoBolso" className="relative z-10 w-full max-w-5xl mx-auto px-4 sm:px-8 -mt-20 sm:-mt-24">
          <div className="rounded-2xl bg-white border border-[#DFE3E8] shadow-[0_20px_50px_rgb(15_23_34_/_0.12)] overflow-hidden">
            <div className="px-4 sm:px-6 pt-3 border-b border-[#DFE3E8] bg-[#F8FAFC] flex items-center justify-between gap-4 overflow-x-auto scrollbar-thin">
              <div role="tablist" aria-label="Exemplos de telas do sistema" className="flex items-center gap-3.5 sm:gap-6">
                {PREVIEW_TABS.map((tab, idx) => {
                  const selected = activePreview === tab.id;
                  return (
                    <button key={tab.id} id={'preview-tab-' + tab.id} type="button" role="tab" aria-selected={selected} tabIndex={selected ? 0 : -1} onClick={() => setActivePreview(tab.id)} onKeyDown={(e) => handleTabKeyDown(e, idx)} className={selected ? 'relative py-3 text-[0.8125rem] sm:text-[0.875rem] whitespace-nowrap transition-colors cursor-pointer text-[#0E5A4C] font-semibold' : 'relative py-3 text-[0.8125rem] sm:text-[0.875rem] whitespace-nowrap transition-colors cursor-pointer text-[#4C5663] font-medium hover:text-[#0F1722]'}>
                      {tab.label}
                      {selected && <span className="absolute inset-x-0 bottom-0 h-[3px] bg-[#0E5A4C]" aria-hidden="true" />}
                    </button>
                  );
                })}
              </div>
              <span className="hidden sm:inline text-[0.8125rem] text-[#64707D] whitespace-nowrap">Simulação interativa</span>
            </div>

            <div role="tabpanel" aria-labelledby="preview-tab-settlement" hidden={activePreview !== 'settlement'} className="p-6 sm:p-8">
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
                <div className="lg:col-span-7 space-y-5">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div>
                      <p className="text-[0.8125rem] font-medium text-[#64707D]">Regra de divisão das despesas juntas</p>
                      <p className="mt-1 text-[1.25rem] font-semibold text-[#0F1722]">{splitRatio === 50 ? 'Divisão igual (50% / 50%)' : 'Divisão proporcional à renda (60% / 40%)'}</p>
                    </div>
                    <div role="group" aria-label="Testar regra de divisão" className="inline-flex rounded-lg bg-[#ECEFF3] p-1">
                      <button type="button" aria-pressed={splitRatio === 50} onClick={() => setSplitRatio(50)} className={splitRatio === 50 ? 'px-3 py-1.5 text-[0.8125rem] font-semibold rounded-md transition-colors cursor-pointer bg-white text-[#0F1722] shadow-[0_1px_2px_rgb(15_23_34_/_0.08)]' : 'px-3 py-1.5 text-[0.8125rem] font-semibold rounded-md transition-colors cursor-pointer text-[#4C5663]'}>50 / 50</button>
                      <button type="button" aria-pressed={splitRatio === 60} onClick={() => setSplitRatio(60)} className={splitRatio === 60 ? 'px-3 py-1.5 text-[0.8125rem] font-semibold rounded-md transition-colors cursor-pointer bg-white text-[#0F1722] shadow-[0_1px_2px_rgb(15_23_34_/_0.08)]' : 'px-3 py-1.5 text-[0.8125rem] font-semibold rounded-md transition-colors cursor-pointer text-[#4C5663]'}>60 / 40</button>
                    </div>
                  </div>
                  <div className="divide-y divide-[#DFE3E8] border-y border-[#DFE3E8]">
                    <div className="py-3.5 flex items-center justify-between gap-3"><span className="text-[0.9375rem] text-[#4C5663]">Total gasto pelo casal no mês</span><span className="text-[0.9375rem] font-semibold tabular-nums text-[#0F1722] whitespace-nowrap shrink-0">R$ 4.200,00</span></div>
                    <div className="py-3.5 flex items-center justify-between gap-3"><span className="text-[0.9375rem] text-[#4C5663]">Ana pagou direto ({splitRatio}% esperado)</span><span className="text-[0.9375rem] font-semibold tabular-nums text-[#0F1722] whitespace-nowrap shrink-0">R$ {anaPaid.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}</span></div>
                    <div className="py-3.5 flex items-center justify-between gap-3"><span className="text-[0.9375rem] text-[#4C5663]">Bruno pagou direto ({100 - splitRatio}% esperado)</span><span className="text-[0.9375rem] font-semibold tabular-nums text-[#0F1722] whitespace-nowrap shrink-0">R$ {brunoPaid.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}</span></div>
                  </div>
                </div>
                <div className="lg:col-span-5 rounded-xl bg-[#0F1722] text-white p-6">
                  <p className="text-[0.8125rem] font-medium text-[#7CD4B9]">Resultado automático do acerto</p>
                  <p className="mt-2 text-[1.5rem] font-semibold leading-snug tabular-nums">{transferAmount === 0 ? 'Contas exatamente empatadas' : (<>{debtor} transfere <span className="whitespace-nowrap">R$ {transferAmount.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}</span> para {creditor}</>)}</p>
                  <p className="mt-3 text-[0.875rem] text-[#CBD5E1] leading-relaxed">{transferAmount === 0 ? 'Com a divisão 60/40, o valor que cada um já pagou durante o mês bate com a parte combinada.' : 'Sem precisar abrir planilha nem conferir comprovante por comprovante no fim do mês.'}</p>
                </div>
              </div>
            </div>

            <div role="tabpanel" aria-labelledby="preview-tab-bills" hidden={activePreview !== 'bills'} className="p-6 sm:p-8">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                <div>
                  <p className="text-[1.125rem] font-semibold text-[#0F1722]">Contas fixas da casa</p>
                  <p className="mt-1 text-[0.875rem] text-[#4C5663]">Marquem como paga em um clique e o lançamento já entra no mês.</p>
                  <ul className="mt-4 divide-y divide-[#DFE3E8] border-t border-[#DFE3E8]">
                    <li className="py-3 flex items-center justify-between gap-3"><div><p className="text-[0.9375rem] font-medium text-[#64707D] line-through">Aluguel + Condomínio</p><p className="text-[0.8125rem] text-[#64707D]">Dia 5 · Pago por Ana</p></div><span className="text-[0.9375rem] font-semibold tabular-nums text-[#0E5A4C] whitespace-nowrap">R$ 2.650,00</span></li>
                    <li className="py-3 flex items-center justify-between gap-3"><div><p className="text-[0.9375rem] font-medium text-[#0F1722]">Energia elétrica</p><p className="text-[0.8125rem] text-[#64707D]">Vence dia 15 · Juntos</p></div><span className="text-[0.9375rem] font-semibold tabular-nums text-[#0F1722] whitespace-nowrap">R$ 245,00</span></li>
                    <li className="py-3 flex items-center justify-between gap-3"><div><p className="text-[0.9375rem] font-medium text-[#0F1722]">Internet fibra</p><p className="text-[0.8125rem] text-[#64707D]">Vence dia 20 · Juntos</p></div><span className="text-[0.9375rem] font-semibold tabular-nums text-[#0F1722] whitespace-nowrap">R$ 139,90</span></li>
                  </ul>
                </div>
                <div>
                  <p className="text-[1.125rem] font-semibold text-[#0F1722]">Juntos e individuais no mesmo extrato</p>
                  <p className="mt-1 text-[0.875rem] text-[#4C5663]">Filtre por Casal, Juntos, Meus ou do seu parceiro(a) a qualquer momento.</p>
                  <ul className="mt-4 divide-y divide-[#DFE3E8] border-t border-[#DFE3E8]">
                    <li className="py-3 flex items-center justify-between gap-3"><div><p className="text-[0.9375rem] font-medium text-[#0F1722]">Supermercado da semana</p><p className="text-[0.8125rem] text-[#64707D]">Mercado · Juntos · Bruno</p></div><span className="text-[0.9375rem] font-semibold tabular-nums text-[#0F1722] whitespace-nowrap">-R$ 486,40</span></li>
                    <li className="py-3 flex items-center justify-between gap-3"><div><p className="text-[0.9375rem] font-medium text-[#0F1722]">Academia</p><p className="text-[0.8125rem] text-[#64707D]">Saúde · Individual · Ana</p></div><span className="text-[0.9375rem] font-semibold tabular-nums text-[#0F1722] whitespace-nowrap">-R$ 139,00</span></li>
                    <li className="py-3 flex items-center justify-between gap-3"><div><p className="text-[0.9375rem] font-medium text-[#0F1722]">Salário mensal</p><p className="text-[0.8125rem] text-[#64707D]">Salário · Individual · Ana</p></div><span className="text-[0.9375rem] font-semibold tabular-nums text-[#0E5A4C] whitespace-nowrap">+R$ 6.800,00</span></li>
                  </ul>
                </div>
              </div>
            </div>

            <div role="tabpanel" aria-labelledby="preview-tab-ai" hidden={activePreview !== 'ai'} className="p-6 sm:p-8">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                <div className="space-y-4">
                  <p className="text-[1.125rem] font-semibold text-[#0F1722]">Metas com histórico de aportes</p>
                  <div className="space-y-4 pt-1">
                    <div><div className="flex items-center justify-between text-[0.9375rem]"><span className="font-semibold text-[#0F1722]">Reserva de emergência</span><span className="font-semibold tabular-nums text-[#0E5A4C]">72%</span></div><div className="mt-2 h-2 rounded-full bg-[#ECEFF3] overflow-hidden"><div className="h-full w-[72%] rounded-full bg-[#0E5A4C]" /></div><p className="mt-1.5 text-[0.8125rem] text-[#64707D] tabular-nums">R$ 21.600,00 de R$ 30.000,00 guardados</p></div>
                    <div><div className="flex items-center justify-between text-[0.9375rem]"><span className="font-semibold text-[#0F1722]">Viagem de férias</span><span className="font-semibold tabular-nums text-[#0E5A4C]">45%</span></div><div className="mt-2 h-2 rounded-full bg-[#ECEFF3] overflow-hidden"><div className="h-full w-[45%] rounded-full bg-[#0E5A4C]" /></div><p className="mt-1.5 text-[0.8125rem] text-[#64707D] tabular-nums">R$ 4.500,00 de R$ 10.000,00 guardados</p></div>
                  </div>
                </div>
                <div>
                  <p className="text-[1.125rem] font-semibold text-[#0F1722]">Leitura automática de notas e extratos</p>
                  <p className="mt-1 text-[0.875rem] text-[#4C5663]">Envie o CSV, OFX ou PDF do banco ou tire foto de um cupom fiscal. Os campos vêm preenchidos para você só confirmar.</p>
                  <div className="mt-4 rounded-xl bg-[#F5F6F8] border border-[#DFE3E8] p-4 space-y-2.5 text-[0.875rem]">
                    <div className="flex items-center justify-between"><span className="text-[#64707D]">Estabelecimento</span><span className="font-semibold text-[#0F1722]">Hortifruti Central</span></div>
                    <div className="flex items-center justify-between"><span className="text-[#64707D]">Valor extraído</span><span className="font-semibold tabular-nums text-[#0F1722]">R$ 142,80</span></div>
                    <div className="flex items-center justify-between"><span className="text-[#64707D]">Categoria sugerida</span><span className="font-semibold text-[#0E5A4C]">Mercado</span></div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        <section id="como-funciona" className="scroll-mt-20 py-16 sm:py-24">
          <div className="w-full max-w-6xl mx-auto px-5 sm:px-8">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-14 items-start">
              <div className="lg:col-span-5">
                <p className="text-[0.8125rem] font-semibold tracking-[0.08em] uppercase text-[#0E5A4C]">01 — Feito para a vida a dois</p>
                <h2 className="mt-4 text-[2rem] sm:text-[3rem] font-semibold tracking-[-0.04em] leading-[1.08] text-[#0F1722] text-balance">Construído em torno<br /><span className="text-[#0E5A4C]">da forma como vocês vivem.</span></h2>
                <p className="mt-5 text-[0.9375rem] sm:text-[1rem] text-[#4C5663] leading-relaxed max-w-[46ch]">Quase todo casal começa com uma planilha ou um grupo de comprovantes. Depois de algumas semanas, ninguém lembra de atualizar e a conversa vira um quebra-cabeça.</p>
                <p className="mt-3 text-[0.9375rem] sm:text-[1rem] text-[#4C5663] leading-relaxed max-w-[46ch]">O NossoBolso substitui esse improviso por uma rotina simples: vocês registram o que é da casa e o sistema faz a matemática justa.</p>
                <button type="button" onClick={onStartDemo} className="mt-7 inline-flex items-center gap-2 text-[0.9375rem] font-semibold text-[#0E5A4C] hover:text-[#0B473C] transition-colors cursor-pointer"><span>Ver como funciona</span><ArrowRight className="w-4 h-4" aria-hidden="true" /></button>
              </div>
              <div className="lg:col-span-7">
                <div className="rounded-2xl overflow-hidden border border-[#DFE3E8] bg-[#ECEFF3] aspect-[16/10] shadow-[0_12px_32px_rgb(15_23_34_/_0.06)]">
                  <img src={coupleHomeImg} alt="Casal revisando com tranquilidade o orçamento da casa em um notebook e celular à mesa" loading="lazy" className="w-full h-full object-cover" />
                </div>
                <div className="mt-5 grid grid-cols-1 sm:grid-cols-3 gap-4">
                  <div className="rounded-xl border border-[#DFE3E8] bg-white p-4"><Wallet className="w-5 h-5 text-[#0E5A4C]" aria-hidden="true" /><p className="mt-3 text-[0.9375rem] font-semibold text-[#0F1722]">Pagamento compartilhado</p><p className="mt-1 text-[0.8125rem] text-[#4C5663] leading-relaxed">Registre gastos da casa em segundos.</p></div>
                  <div className="rounded-xl border border-[#DFE3E8] bg-white p-4"><Scale className="w-5 h-5 text-[#0E5A4C]" aria-hidden="true" /><p className="mt-3 text-[0.9375rem] font-semibold text-[#0F1722]">Acerto inteligente</p><p className="mt-1 text-[0.8125rem] text-[#4C5663] leading-relaxed">O saldo justo calculado no fim do mês.</p></div>
                  <div className="rounded-xl border border-[#DFE3E8] bg-white p-4"><ShieldCheck className="w-5 h-5 text-[#0E5A4C]" aria-hidden="true" /><p className="mt-3 text-[0.9375rem] font-semibold text-[#0F1722]">Privacidade pessoal</p><p className="mt-1 text-[0.8125rem] text-[#4C5663] leading-relaxed">Gastos individuais continuam só seus.</p></div>
                </div>
              </div>
            </div>
          </div>
        </section>

        <section className="bg-[#0F1722] text-white py-16 sm:py-24 overflow-hidden">
          <div className="w-full max-w-6xl mx-auto px-5 sm:px-8">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-center">
              <div className="lg:col-span-6">
                <p className="text-[0.8125rem] font-semibold tracking-[0.08em] uppercase text-[#7CD4B9]">02 — Precisão em cada detalhe</p>
                <h2 className="mt-4 text-[2rem] sm:text-[3rem] font-semibold tracking-[-0.04em] leading-[1.08] text-white text-balance">Clareza em<br /><span className="text-[#7CD4B9]">cada centavo.</span></h2>
                <p className="mt-5 text-[0.9375rem] sm:text-[1rem] text-[#C7D5E2] leading-relaxed max-w-[50ch]">Cada lançamento, conta fixa e meta foi pensado para dar uma visão confiável do dinheiro do casal — sem planilhas frágeis nem contas de cabeça.</p>
                <div className="mt-8 divide-y divide-white/10 border-y border-white/10">
                  <div className="py-4 flex items-start gap-3"><span className="mt-0.5 text-[0.75rem] font-semibold tracking-[0.06em] uppercase text-[#9FB0C2] w-28 shrink-0">Regra</span><p className="text-[0.9375rem] text-white">Divisão proporcional configurável (50/50, 60/40…)</p></div>
                  <div className="py-4 flex items-start gap-3"><span className="mt-0.5 text-[0.75rem] font-semibold tracking-[0.06em] uppercase text-[#9FB0C2] w-28 shrink-0">Visibilidade</span><p className="text-[0.9375rem] text-white">Filtros de Casal, Juntos, Meus e do parceiro(a)</p></div>
                  <div className="py-4 flex items-start gap-3"><span className="mt-0.5 text-[0.75rem] font-semibold tracking-[0.06em] uppercase text-[#9FB0C2] w-28 shrink-0">Lançamento</span><p className="text-[0.9375rem] text-white">Importação CSV/OFX/PDF e leitura de nota fiscal</p></div>
                  <div className="py-4 flex items-start gap-3"><span className="mt-0.5 text-[0.75rem] font-semibold tracking-[0.06em] uppercase text-[#9FB0C2] w-28 shrink-0">Experiência</span><p className="text-[0.9375rem] text-white">App instalável no celular, sincronizado em tempo real</p></div>
                </div>
                <button type="button" onClick={() => onOpenAuth('signup')} className="mt-8 inline-flex items-center justify-center gap-2 rounded-lg bg-[#0E5A4C] px-5 py-3 text-[0.9375rem] font-semibold text-white hover:bg-[#137361] transition-colors cursor-pointer"><span>Criar meu espaço</span><ArrowRight className="w-4 h-4" aria-hidden="true" /></button>
              </div>
              <div className="lg:col-span-6">
                <div className="rounded-2xl overflow-hidden border border-white/10 bg-[#162231] aspect-[4/5] sm:aspect-[5/4] shadow-[0_20px_60px_rgb(0_0_0_/_0.28)]">
                  <img src={receiptCaptureImg} alt="Celular fotografando um cupom fiscal sobre a mesa para lançamento automático" loading="lazy" className="w-full h-full object-cover opacity-90" />
                </div>
              </div>
            </div>
          </div>
        </section>

        <section id="recursos" className="scroll-mt-20 bg-white border-b border-[#DFE3E8] py-16 sm:py-24">
          <div className="w-full max-w-6xl mx-auto px-5 sm:px-8">
            <div className="max-w-2xl">
              <p className="text-[0.8125rem] font-semibold tracking-[0.08em] uppercase text-[#0E5A4C]">03 — Feito para o dia a dia</p>
              <h2 className="mt-4 text-[2rem] sm:text-[3rem] font-semibold tracking-[-0.04em] leading-[1.08] text-[#0F1722] text-balance">Tudo o que vocês precisam.<br /><span className="text-[#0E5A4C]">Nada do que atrapalha.</span></h2>
              <p className="mt-4 text-[0.9375rem] sm:text-[1rem] text-[#4C5663] leading-relaxed max-w-[58ch]">Uma forma mais inteligente de pagar, acompanhar e organizar o dinheiro do casal. Cada recurso foi pensado para manter vocês informados e no controle.</p>
            </div>
            <div className="mt-12 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-x-10 gap-y-10">
              {FEATURE_ITEMS.map((item) => {
                const Icon = item.icon;
                return (
                  <div key={item.title} className="flex flex-col items-start">
                    <div className="w-10 h-10 rounded-lg bg-[#E3F0EC] flex items-center justify-center"><Icon className="w-5 h-5 text-[#0E5A4C]" aria-hidden="true" /></div>
                    <h3 className="mt-4 text-[1.0625rem] font-semibold text-[#0F1722]">{item.title}</h3>
                    <p className="mt-2 text-[0.9375rem] text-[#4C5663] leading-relaxed">{item.description}</p>
                  </div>
                );
              })}
            </div>
          </div>
        </section>

        <section id="seguranca" className="scroll-mt-20 py-16 sm:py-24 bg-[#F5F6F8]">
          <div className="w-full max-w-6xl mx-auto px-5 sm:px-8">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-start">
              <div className="lg:col-span-5">
                <p className="text-[0.8125rem] font-semibold tracking-[0.08em] uppercase text-[#0E5A4C]">04 — Clareza em primeiro lugar</p>
                <h2 className="mt-4 text-[2rem] sm:text-[3rem] font-semibold tracking-[-0.04em] leading-[1.08] text-[#0F1722] text-balance">O dinheiro de vocês<br /><span className="text-[#0E5A4C]">merece mais clareza.</span></h2>
                <p className="mt-5 text-[0.9375rem] sm:text-[1rem] text-[#4C5663] leading-relaxed max-w-[46ch]">Do mercado do dia a dia às metas de longo prazo, o NossoBolso mantém o que é do casal e o que é individual bem separado — com transparência para os dois.</p>
              </div>
              <div className="lg:col-span-7 grid grid-cols-1 sm:grid-cols-2 gap-4">
                {[{ title: 'Acesso só de vocês dois', desc: 'Cada pessoa entra com sua própria conta e compartilha o mesmo espaço do casal.' }, { title: 'Privacidade por lançamento', desc: 'Marque despesas como individuais ou compartilhadas para controlar o que entra no acerto.' }, { title: 'Histórico sempre à mão', desc: 'Veja quem pagou, quando pagou e como o saldo do mês foi calculado.' }, { title: 'Sincronização em tempo real', desc: 'Quando um registra, o outro vê na hora — no celular ou no computador.' }].map((card) => (
                  <div key={card.title} className="rounded-xl border border-[#DFE3E8] bg-white p-5">
                    <div className="flex items-center gap-2"><Check className="w-4 h-4 text-[#0E5A4C]" aria-hidden="true" /><p className="text-[0.9375rem] font-semibold text-[#0F1722]">{card.title}</p></div>
                    <p className="mt-2 text-[0.875rem] text-[#4C5663] leading-relaxed">{card.desc}</p>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </section>

        <section className="relative overflow-hidden bg-[#0F1722] text-white py-16 sm:py-24">
          <ShaderBackground className="absolute inset-0 pointer-events-none" />
          <div aria-hidden="true" className="absolute inset-0 pointer-events-none bg-[#0F1722]/68" />
          <div className="relative z-10 w-full max-w-4xl mx-auto px-5 sm:px-8 text-center">
            <p className="text-[0.8125rem] font-semibold tracking-[0.08em] uppercase text-[#9FDCC8]">Comece hoje</p>
            <h2 className="mt-4 text-[2rem] sm:text-[3.25rem] font-semibold tracking-[-0.04em] leading-[1.08] text-white text-balance">Prontos para ter clareza<br /><span className="text-[#7CD4B9]">no dinheiro de vocês?</span></h2>
            <p className="mt-5 text-[0.9375rem] sm:text-[1.0625rem] text-[#D9E3ED] max-w-[48ch] mx-auto leading-relaxed">Criem a conta do casal em menos de dois minutos ou explorem a demonstração antes de cadastrar.</p>
            <div className="mt-8 flex flex-col sm:flex-row items-center justify-center gap-4">
              <button type="button" onClick={() => onOpenAuth('signup')} className="inline-flex items-center justify-center gap-2 rounded-lg bg-[#0E5A4C] px-6 py-3 text-[0.9375rem] font-semibold text-white hover:bg-[#137361] transition-colors cursor-pointer shadow-sm w-full sm:w-auto"><span>Criar conta do casal</span><ArrowRight className="w-4 h-4" aria-hidden="true" /></button>
              <button type="button" onClick={onStartDemo} className="inline-flex items-center justify-center gap-2 rounded-lg bg-transparent border border-white/25 px-6 py-3 text-[0.9375rem] font-semibold text-white hover:bg-white/8 transition-colors cursor-pointer w-full sm:w-auto">Explorar demonstração</button>
            </div>
          </div>
        </section>
      </main>

      <footer className="bg-[#0F1722] border-t border-white/10 text-[#94A3B8]">
        <div className="w-full max-w-6xl mx-auto px-5 sm:px-8 py-6 flex flex-col sm:flex-row items-center justify-between gap-3 text-[0.8125rem]">
          <div className="flex items-center gap-2"><BrandMark className="w-5 h-5" /><span className="font-semibold text-white">NossoBolso</span><span>· Finanças em casal</span></div>
          <a href="#topo" className="hover:text-white transition-colors">Voltar ao topo</a>
        </div>
      </footer>
    </div>
  );
};
