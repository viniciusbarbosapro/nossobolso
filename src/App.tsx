import { useEffect, useRef, useState } from 'react';
import type { User } from '@supabase/supabase-js';
import { isSupabaseConfigured, supabase } from './lib/supabase';
import {
  addGoalContributionBatch,
  createHousehold,
  deleteBudget,
  deleteGoalContributionBatch,
  deleteGoalWithContributions,
  deleteRecurringBill,
  deleteTransaction,
  ensureUserProfile,
  getUserDisplayName,
  importTransactionsBatch,
  joinHouseholdByCode,
  payRecurringBillBatch,
  saveBudget,
  saveGoal,
  saveRecurringBill,
  saveTransaction,
  subscribeBillPayments,
  subscribeBudgets,
  subscribeGoalContributions,
  subscribeGoals,
  subscribeHousehold,
  subscribeRecurringBills,
  subscribeTransactions,
  undoBillPaymentBatch,
  updateHouseholdSettings,
} from './services/supabaseService';
import type {
  BillPaymentRecord,
  BudgetRecord,
  FinanceScope,
  GoalContributionRecord,
  GoalRecord,
  Household,
  NavTab,
  ParsedStatementRow,
  RecurringBillRecord,
  TransactionRecord,
  ViewFilter,
} from './types/finance';
import { generateDocId, toYearMonth } from './utils/finance';
import { buildDemoData, DEMO_HOUSEHOLD, DEMO_MY_UID } from './data/demoData';
import { ErrorBoundary } from './components/ErrorBoundary';
import { LandingPage } from './components/LandingPage';
import { LoginScreen } from './components/LoginScreen';
import { HouseholdOnboarding } from './components/HouseholdOnboarding';
import { AppShell } from './components/AppShell';
import { TransactionModal, type TransactionDraft } from './components/TransactionModal';
import { HomeView } from './views/HomeView';
import { AnalyticsView } from './views/AnalyticsView';
import { LedgerView } from './views/LedgerView';
import { GoalsView } from './views/GoalsView';
import { ImportView } from './views/ImportView';
import { SpaceView } from './views/SpaceView';

function getAuthErrorMessage(err: unknown, fallback: string): string {
  const raw = err instanceof Error ? err.message : String(err || '');
  const lower = raw.toLowerCase();
  if (lower.includes('invalid login credentials')) {
    return 'E-mail ou senha incorretos.';
  }
  if (lower.includes('user already registered') || lower.includes('already been registered')) {
    return 'Este e-mail já está cadastrado. Tente entrar ou recuperar sua senha.';
  }
  if (lower.includes('password should be at least')) {
    return 'A senha deve ter pelo menos 6 caracteres.';
  }
  if (lower.includes('email not confirmed')) {
    return 'Confirme seu e-mail pelo link enviado antes de entrar.';
  }
  if (lower.includes('invalid email') || lower.includes('unable to validate email')) {
    return 'Informe um endereço de e-mail válido.';
  }
  if (lower.includes('rate limit') || lower.includes('too many requests')) {
    return 'Muitas tentativas em sequência. Aguarde alguns minutos e tente novamente.';
  }
  if (lower.includes('failed to fetch') || lower.includes('network')) {
    return 'Sem conexão com o Supabase. Verifique sua rede e as credenciais do projeto.';
  }
  return raw || fallback;
}

function NossoBolsoApp() {
  const [authReady, setAuthReady] = useState(false);
  const [user, setUser] = useState<User | null>(null);
  const [profileName, setProfileName] = useState<string | null>(null);
  const [authLoading, setAuthLoading] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);
  const [showAuthScreen, setShowAuthScreen] = useState(false);
  const [authScreenMode, setAuthScreenMode] = useState<'login' | 'signup'>('login');
  const pendingDisplayNameRef = useRef<string | null>(null);

  // Modo demonstração local (ativado por ?autostart=1 ou clique em "Explorar demonstração")
  const [isDemo, setIsDemo] = useState(() => {
    if (typeof window === 'undefined') return false;
    return new URLSearchParams(window.location.search).get('autostart') === '1';
  });

  const [householdId, setHouseholdId] = useState<string | null>(null);
  const [household, setHousehold] = useState<Household | null>(null);
  const [profileLoaded, setProfileLoaded] = useState(false);

  const [transactions, setTransactions] = useState<TransactionRecord[]>([]);
  const [budgets, setBudgets] = useState<BudgetRecord[]>([]);
  const [recurringBills, setRecurringBills] = useState<RecurringBillRecord[]>([]);
  const [billPayments, setBillPayments] = useState<BillPaymentRecord[]>([]);
  const [goals, setGoals] = useState<GoalRecord[]>([]);
  const [contributionsByGoal, setContributionsByGoal] = useState<
    Record<string, GoalContributionRecord[]>
  >({});

  const [activeTab, setActiveTab] = useState<NavTab>('home');
  const handleSelectTab = (tab: NavTab) => {
    setActiveTab(tab);
    if (typeof window !== 'undefined') {
      window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior });
    }
  };
  const [yearMonth, setYearMonth] = useState(() => toYearMonth(new Date()));
  const [viewFilter, setViewFilter] = useState<ViewFilter>('ALL');
  const [selectedGoalId, setSelectedGoalId] = useState<string | null>(null);

  const [txModalOpen, setTxModalOpen] = useState(false);
  const [editingTx, setEditingTx] = useState<TransactionRecord | null>(null);
  const [toast, setToast] = useState<string | null>(null);

  const showToast = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast((cur) => (cur === msg ? null : cur)), 3000);
  };

  // Inicializa dados demo se ?autostart=1
  useEffect(() => {
    if (!isDemo) return;
    const demo = buildDemoData();
    setHousehold(DEMO_HOUSEHOLD);
    setHouseholdId(DEMO_HOUSEHOLD.id);
    setTransactions(demo.transactions);
    setBudgets(demo.budgets);
    setRecurringBills(demo.recurringBills);
    setBillPayments(demo.billPayments);
    setGoals(demo.goals);
    setContributionsByGoal(demo.contributions);
    setSelectedGoalId(demo.goals[0]?.id ?? null);
    setProfileLoaded(true);
    setAuthReady(true);
  }, [isDemo]);

  // Monitora autenticação Supabase
  useEffect(() => {
    if (isDemo) return;
    if (!supabase) {
      setUser(null);
      setProfileLoaded(true);
      setAuthReady(true);
      return;
    }

    let cancelled = false;

    const syncSession = async (nextUser: User | null) => {
      if (cancelled) return;
      setUser(nextUser);
      if (!nextUser) {
        setProfileName(null);
        setHouseholdId(null);
        setHousehold(null);
        setTransactions([]);
        setBudgets([]);
        setRecurringBills([]);
        setBillPayments([]);
        setGoals([]);
        setContributionsByGoal({});
        setProfileLoaded(true);
        setAuthReady(true);
        return;
      }
      try {
        const preferredName = pendingDisplayNameRef.current ?? undefined;
        pendingDisplayNameRef.current = null;
        const profile = await ensureUserProfile(nextUser, preferredName);
        if (!cancelled) {
          setProfileName(profile.displayName || null);
          setHouseholdId(profile.householdId ?? null);
        }
      } catch (err) {
        if (!cancelled) {
          setAuthError(
            err instanceof Error ? err.message : 'Erro ao carregar perfil do usuário.'
          );
        }
      } finally {
        if (!cancelled) {
          setProfileLoaded(true);
          setAuthReady(true);
        }
      }
    };

    void supabase.auth.getSession().then(({ data }) => {
      void syncSession(data.session?.user ?? null);
    });

    const { data: listener } = supabase.auth.onAuthStateChange((_event, session) => {
      void syncSession(session?.user ?? null);
    });

    return () => {
      cancelled = true;
      listener.subscription.unsubscribe();
    };
  }, [isDemo]);

  // Assinaturas Supabase Realtime em tempo real
  const activeUid = user?.id;
  useEffect(() => {
    if (isDemo || !authReady || !activeUid || !householdId) return;

    const unsubs = [
      subscribeHousehold(householdId, (hh) => setHousehold(hh)),
      subscribeTransactions(householdId, activeUid, (items) => setTransactions(items)),
      subscribeBudgets(householdId, activeUid, (items) => setBudgets(items)),
      subscribeRecurringBills(householdId, activeUid, (items) => setRecurringBills(items)),
      subscribeBillPayments(householdId, activeUid, (items) => setBillPayments(items)),
      subscribeGoals(householdId, activeUid, (items) => {
        setGoals(items);
        setSelectedGoalId((prev) => prev ?? items[0]?.id ?? null);
      }),
    ];

    return () => {
      for (const u of unsubs) u();
    };
  }, [isDemo, authReady, activeUid, householdId]);

  // Assina contribuições da meta selecionada
  useEffect(() => {
    if (isDemo || !authReady || !activeUid || !householdId || !selectedGoalId) return;
    return subscribeGoalContributions(householdId, selectedGoalId, activeUid, (items) => {
      setContributionsByGoal((prev) => ({ ...prev, [selectedGoalId]: items }));
    });
  }, [isDemo, authReady, activeUid, householdId, selectedGoalId]);

  const handleEmailLogin = async (email: string, password: string) => {
    if (!supabase) return;
    setAuthError(null);
    setAuthLoading(true);
    try {
      const { error } = await supabase.auth.signInWithPassword({ email, password });
      if (error) throw error;
    } catch (err) {
      setAuthError(getAuthErrorMessage(err, 'Não foi possível entrar. Tente novamente.'));
    } finally {
      setAuthLoading(false);
    }
  };

  const handleEmailRegister = async (
    name: string,
    email: string,
    password: string
  ): Promise<string | null> => {
    if (!supabase) return null;
    setAuthError(null);
    setAuthLoading(true);
    const trimmedName = name.trim().slice(0, 120);
    pendingDisplayNameRef.current = trimmedName;
    try {
      const { data, error } = await supabase.auth.signUp({
        email,
        password,
        options: {
          data: { display_name: trimmedName },
        },
      });
      if (error) throw error;
      if (data.session) {
        setProfileName(trimmedName);
        return null;
      }
      pendingDisplayNameRef.current = null;
      return `Conta criada! Enviamos um link de confirmação para ${email}. Confirme para fazer login.`;
    } catch (err) {
      pendingDisplayNameRef.current = null;
      setAuthError(getAuthErrorMessage(err, 'Não foi possível criar sua conta. Tente novamente.'));
      return null;
    } finally {
      setAuthLoading(false);
    }
  };

  const handlePasswordReset = async (email: string): Promise<boolean> => {
    if (!supabase) return false;
    setAuthError(null);
    setAuthLoading(true);
    try {
      const { error } = await supabase.auth.resetPasswordForEmail(email, {
        redirectTo: window.location.origin,
      });
      if (error) throw error;
      return true;
    } catch (err) {
      setAuthError(
        getAuthErrorMessage(err, 'Não foi possível enviar o e-mail de redefinição.')
      );
      return false;
    } finally {
      setAuthLoading(false);
    }
  };

  const handleOpenAuth = (mode: 'login' | 'signup' = 'login') => {
    setAuthError(null);
    setAuthScreenMode(mode);
    setShowAuthScreen(true);
    if (typeof window !== 'undefined') {
      window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior });
    }
  };

  const handleBackToLanding = () => {
    setAuthError(null);
    setShowAuthScreen(false);
    if (typeof window !== 'undefined') {
      window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior });
    }
  };

  const handleStartDemo = () => {
    setAuthError(null);
    setShowAuthScreen(false);
    setIsDemo(true);
    setActiveTab('home');
    if (typeof window !== 'undefined') {
      window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior });
    }
  };

  const handleSignOut = async () => {
    setAuthError(null);
    setShowAuthScreen(false);
    if (isDemo) {
      setIsDemo(false);
      if (typeof window !== 'undefined' && new URLSearchParams(window.location.search).has('autostart')) {
        const url = new URL(window.location.href);
        url.searchParams.delete('autostart');
        window.history.replaceState({}, '', url.pathname + url.search + url.hash);
      }
      setHousehold(null);
      setHouseholdId(null);
      setTransactions([]);
      setBudgets([]);
      setRecurringBills([]);
      setBillPayments([]);
      setGoals([]);
      setContributionsByGoal({});
      setActiveTab('home');
      return;
    }
    if (supabase) {
      await supabase.auth.signOut();
    }
  };

  const myUid = isDemo ? DEMO_MY_UID : user?.id ?? '';

  // ---------- Handlers (alternam entre Supabase real e estado demo local) ----------

  const handleCreateHousehold = async (name: string, splitRatio: number) => {
    if (!user) return;
    const hh = await createHousehold(user, name, splitRatio);
    setHousehold(hh);
    setHouseholdId(hh.id);
    showToast(`Espaço "${hh.name}" criado!`);
  };

  const handleJoinHousehold = async (code: string) => {
    if (!user) return;
    const hh = await joinHouseholdByCode(user, code);
    if (hh.id !== householdId) {
      // Limpa os dados do espaço anterior antes de assinar o novo
      setTransactions([]);
      setBudgets([]);
      setRecurringBills([]);
      setBillPayments([]);
      setGoals([]);
      setContributionsByGoal({});
      setSelectedGoalId(null);
    }
    setHousehold(hh);
    setHouseholdId(hh.id);
    showToast(`Você entrou em "${hh.name}".`);
  };

  const handleSaveTransaction = async (draft: TransactionDraft & { yearMonth: string }) => {
    if (!household) return;
    if (isDemo) {
      const id = draft.id ?? generateDocId('demo_tx');
      const next: TransactionRecord = {
        id,
        memberUids: household.memberUids,
        type: draft.type,
        amount: draft.amount,
        category: draft.category,
        scope: draft.scope,
        ownerUid: draft.ownerUid,
        paidByUid: draft.paidByUid,
        description: draft.description,
        yearMonth: draft.yearMonth,
        dateMillis: draft.dateMillis,
        recurringBillId: draft.recurringBillId ?? null,
        createdByUid: myUid,
      };
      setTransactions((prev) =>
        [next, ...prev.filter((t) => t.id !== id)].sort((a, b) => b.dateMillis - a.dateMillis)
      );
      showToast(draft.id ? 'Lançamento atualizado.' : 'Lançamento adicionado.');
      return;
    }
    await saveTransaction(household, myUid, draft);
    showToast(draft.id ? 'Lançamento atualizado.' : 'Lançamento adicionado.');
  };

  const handleDeleteTransaction = async (txId: string) => {
    if (!household) return;
    if (isDemo) {
      setTransactions((prev) => prev.filter((t) => t.id !== txId));
      showToast('Lançamento excluído.');
      return;
    }
    await deleteTransaction(household.id, txId);
    showToast('Lançamento excluído.');
  };

  const handleSaveBudget = async (category: string, monthlyLimit: number, existingId?: string) => {
    if (!household) return;
    if (isDemo) {
      const id = existingId ?? generateDocId('demo_bud');
      const next: BudgetRecord = {
        id,
        memberUids: household.memberUids,
        category,
        monthlyLimit,
        updatedByUid: myUid,
      };
      setBudgets((prev) => [next, ...prev.filter((b) => b.id !== id && b.category !== category)]);
      showToast(`Teto de ${category} salvo.`);
      return;
    }
    await saveBudget(household, myUid, category, monthlyLimit, existingId);
    showToast(`Teto de ${category} salvo.`);
  };

  const handleDeleteBudget = async (budgetId: string) => {
    if (!household) return;
    if (isDemo) {
      setBudgets((prev) => prev.filter((b) => b.id !== budgetId));
      showToast('Orçamento removido.');
      return;
    }
    await deleteBudget(household.id, budgetId);
    showToast('Orçamento removido.');
  };

  const handleSaveBill = async (input: {
    id?: string;
    title: string;
    amount: number;
    category: string;
    scope: FinanceScope;
    ownerUid: string | null;
    dueDay: number;
    active: boolean;
  }) => {
    if (!household) return;
    if (isDemo) {
      const id = input.id ?? generateDocId('demo_bill');
      const next: RecurringBillRecord = {
        id,
        memberUids: household.memberUids,
        ...input,
        createdByUid: myUid,
      };
      setRecurringBills((prev) =>
        [next, ...prev.filter((b) => b.id !== id)].sort((a, b) => a.dueDay - b.dueDay)
      );
      showToast(input.id ? 'Conta fixa atualizada.' : 'Conta fixa adicionada.');
      return;
    }
    await saveRecurringBill(household, myUid, input);
    showToast(input.id ? 'Conta fixa atualizada.' : 'Conta fixa adicionada.');
  };

  const handleDeleteBill = async (billId: string) => {
    if (!household) return;
    if (isDemo) {
      setRecurringBills((prev) => prev.filter((b) => b.id !== billId));
      showToast('Conta fixa removida.');
      return;
    }
    await deleteRecurringBill(household.id, billId);
    showToast('Conta fixa removida.');
  };

  const handlePayBill = async (bill: RecurringBillRecord) => {
    if (!household) return;
    const [y, m] = yearMonth.split('-').map(Number);
    const clampedDay = Math.min(bill.dueDay, 28);
    const dateMillis = new Date(y, m - 1, clampedDay, 12, 0, 0).getTime();

    if (isDemo) {
      const txId = generateDocId('demo_tx');
      const paymentId = `${bill.id}_${yearMonth}`;
      const newTx: TransactionRecord = {
        id: txId,
        memberUids: household.memberUids,
        type: 'EXPENSE',
        amount: bill.amount,
        category: bill.category,
        scope: bill.scope,
        ownerUid: bill.scope === 'PERSONAL' ? myUid : null,
        paidByUid: myUid,
        description: bill.title,
        yearMonth,
        dateMillis,
        recurringBillId: bill.id,
        createdByUid: myUid,
      };
      const newPay: BillPaymentRecord = {
        id: paymentId,
        memberUids: household.memberUids,
        billId: bill.id,
        yearMonth,
        transactionId: txId,
        paidByUid: myUid,
        amount: bill.amount,
      };
      setTransactions((prev) => [newTx, ...prev].sort((a, b) => b.dateMillis - a.dateMillis));
      setBillPayments((prev) => [newPay, ...prev]);
      showToast(`${bill.title} marcada como paga.`);
      return;
    }

    await payRecurringBillBatch(household, myUid, bill, yearMonth, myUid, bill.amount, dateMillis);
    showToast(`${bill.title} marcada como paga.`);
  };

  const handleUndoBillPayment = async (payment: BillPaymentRecord) => {
    if (!household) return;
    if (isDemo) {
      setBillPayments((prev) => prev.filter((p) => p.id !== payment.id));
      setTransactions((prev) => prev.filter((t) => t.id !== payment.transactionId));
      showToast('Pagamento desfeito.');
      return;
    }
    await undoBillPaymentBatch(household.id, payment);
    showToast('Pagamento desfeito.');
  };

  const handleSaveGoal = async (input: {
    id?: string;
    title: string;
    category: string;
    targetAmount: number;
    currentAmount: number;
    targetDate: string | null;
    note: string | null;
  }) => {
    if (!household) return;
    if (isDemo) {
      const id = input.id ?? generateDocId('demo_goal');
      const next: GoalRecord = {
        id,
        memberUids: household.memberUids,
        ...input,
        createdByUid: myUid,
      };
      setGoals((prev) => [next, ...prev.filter((g) => g.id !== id)]);
      setSelectedGoalId(id);
      showToast(input.id ? 'Meta atualizada.' : 'Meta criada.');
      return;
    }
    const id = await saveGoal(household, myUid, input);
    setSelectedGoalId(id);
    showToast(input.id ? 'Meta atualizada.' : 'Meta criada.');
  };

  const handleDeleteGoal = async (goal: GoalRecord) => {
    if (!household) return;
    const contribIds = (contributionsByGoal[goal.id] ?? []).map((c) => c.id);
    if (isDemo) {
      setGoals((prev) => prev.filter((g) => g.id !== goal.id));
      setContributionsByGoal((prev) => {
        const copy = { ...prev };
        delete copy[goal.id];
        return copy;
      });
      if (selectedGoalId === goal.id) setSelectedGoalId(null);
      showToast('Meta excluída.');
      return;
    }
    await deleteGoalWithContributions(household.id, goal.id, contribIds);
    if (selectedGoalId === goal.id) setSelectedGoalId(null);
    showToast('Meta excluída.');
  };

  const handleAddContribution = async (
    goalId: string,
    amount: number,
    contributedByUid: string,
    note: string | null,
    dateMillis: number
  ) => {
    if (!household) return;
    if (isDemo) {
      const contrib: GoalContributionRecord = {
        id: generateDocId('demo_cnt'),
        memberUids: household.memberUids,
        goalId,
        amount,
        contributedByUid,
        note,
        dateMillis,
        createdByUid: myUid,
      };
      setContributionsByGoal((prev) => ({
        ...prev,
        [goalId]: [contrib, ...(prev[goalId] ?? [])].sort((a, b) => b.dateMillis - a.dateMillis),
      }));
      setGoals((prev) =>
        prev.map((g) =>
          g.id === goalId ? { ...g, currentAmount: g.currentAmount + amount } : g
        )
      );
      showToast('Aporte registrado.');
      return;
    }
    await addGoalContributionBatch(
      household,
      myUid,
      goalId,
      amount,
      contributedByUid,
      note,
      dateMillis
    );
    showToast('Aporte registrado.');
  };

  const handleDeleteContribution = async (
    goal: GoalRecord,
    contribution: GoalContributionRecord
  ) => {
    if (!household) return;
    if (isDemo) {
      setContributionsByGoal((prev) => ({
        ...prev,
        [goal.id]: (prev[goal.id] ?? []).filter((c) => c.id !== contribution.id),
      }));
      setGoals((prev) =>
        prev.map((g) =>
          g.id === goal.id
            ? { ...g, currentAmount: Math.max(0, g.currentAmount - contribution.amount) }
            : g
        )
      );
      showToast('Aporte removido.');
      return;
    }
    await deleteGoalContributionBatch(household.id, goal, contribution);
    showToast('Aporte removido.');
  };

  const handleImportRows = async (
    rows: ParsedStatementRow[],
    paidByUid: string
  ): Promise<number> => {
    if (!household) return 0;
    if (isDemo) {
      const selected = rows.filter((r) => r.selected);
      const newItems: TransactionRecord[] = selected.map((r) => ({
        id: generateDocId('demo_imp'),
        memberUids: household.memberUids,
        type: r.type,
        amount: r.amount,
        category: r.category,
        scope: r.scope,
        ownerUid: r.scope === 'PERSONAL' ? paidByUid : null,
        paidByUid,
        description: r.description,
        yearMonth: r.yearMonth,
        dateMillis: r.dateMillis,
        recurringBillId: null,
        createdByUid: myUid,
      }));
      setTransactions((prev) =>
        [...newItems, ...prev].sort((a, b) => b.dateMillis - a.dateMillis)
      );
      showToast(`${newItems.length} lançamentos importados.`);
      return newItems.length;
    }
    const count = await importTransactionsBatch(household, myUid, rows, paidByUid);
    showToast(`${count} lançamentos importados.`);
    return count;
  };

  const handleUpdateSettings = async (updates: {
    name?: string;
    splitRatioOwner?: number;
    memberNames?: Record<string, string>;
  }) => {
    if (!household) return;
    if (isDemo) {
      setHousehold({ ...household, ...updates });
      showToast('Configurações salvas.');
      return;
    }
    await updateHouseholdSettings(household.id, updates);
    showToast('Configurações salvas.');
  };

  // ---------- Renderização de estados ----------

  if (!authReady || !profileLoaded) {
    return (
      <div className="min-h-dvh bg-[#F5F6F8] flex items-center justify-center">
        <p className="text-[0.9375rem] font-medium text-[#0E5A4C]">Carregando NossoBolso...</p>
      </div>
    );
  }

  if (!isDemo && !user) {
    if (!showAuthScreen) {
      return (
        <LandingPage
          onOpenAuth={handleOpenAuth}
          onStartDemo={handleStartDemo}
        />
      );
    }
    return (
      <LoginScreen
        initialMode={authScreenMode}
        onBackToLanding={handleBackToLanding}
        onEmailLogin={handleEmailLogin}
        onEmailRegister={handleEmailRegister}
        onPasswordReset={handlePasswordReset}
        onClearError={() => setAuthError(null)}
        onStartDemo={handleStartDemo}
        supabaseConfigured={isSupabaseConfigured}
        loading={authLoading}
        error={authError}
      />
    );
  }

  if (!household) {
    return (
      <HouseholdOnboarding
        userName={profileName || (user ? getUserDisplayName(user, 'Você') : 'Você')}
        userEmail={user?.email || ''}
        onCreate={handleCreateHousehold}
        onJoin={handleJoinHousehold}
        onSignOut={handleSignOut}
      />
    );
  }

  return (
    <AppShell
      activeTab={activeTab}
      onSelectTab={handleSelectTab}
      onNewTransaction={() => {
        setEditingTx(null);
        setTxModalOpen(true);
      }}
      household={household}
      isDemo={isDemo}
      onExitDemo={handleSignOut}
    >
      {activeTab === 'home' && (
        <HomeView
          household={household}
          myUid={myUid}
          yearMonth={yearMonth}
          onChangeMonth={setYearMonth}
          viewFilter={viewFilter}
          onChangeFilter={setViewFilter}
          transactions={transactions}
          budgets={budgets}
          recurringBills={recurringBills}
          billPayments={billPayments}
          onNavigate={handleSelectTab}
          onPayBill={handlePayBill}
          onEditTransaction={(tx) => {
            setEditingTx(tx);
            setTxModalOpen(true);
          }}
        />
      )}

      {activeTab === 'analytics' && (
        <AnalyticsView
          household={household}
          myUid={myUid}
          yearMonth={yearMonth}
          onChangeMonth={setYearMonth}
          viewFilter={viewFilter}
          onChangeFilter={setViewFilter}
          transactions={transactions}
          budgets={budgets}
          onSaveBudget={handleSaveBudget}
          onDeleteBudget={handleDeleteBudget}
        />
      )}

      {activeTab === 'ledger' && (
        <LedgerView
          household={household}
          myUid={myUid}
          yearMonth={yearMonth}
          onChangeMonth={setYearMonth}
          viewFilter={viewFilter}
          onChangeFilter={setViewFilter}
          transactions={transactions}
          recurringBills={recurringBills}
          billPayments={billPayments}
          onNewTransaction={() => {
            setEditingTx(null);
            setTxModalOpen(true);
          }}
          onEditTransaction={(tx) => {
            setEditingTx(tx);
            setTxModalOpen(true);
          }}
          onDeleteTransaction={handleDeleteTransaction}
          onSaveBill={handleSaveBill}
          onDeleteBill={handleDeleteBill}
          onPayBill={handlePayBill}
          onUndoBillPayment={handleUndoBillPayment}
        />
      )}

      {activeTab === 'goals' && (
        <GoalsView
          household={household}
          myUid={myUid}
          goals={goals}
          contributionsByGoal={contributionsByGoal}
          selectedGoalId={selectedGoalId}
          onSelectGoal={setSelectedGoalId}
          onSaveGoal={handleSaveGoal}
          onDeleteGoal={handleDeleteGoal}
          onAddContribution={handleAddContribution}
          onDeleteContribution={handleDeleteContribution}
        />
      )}

      {activeTab === 'import' && (
        <ImportView
          household={household}
          myUid={myUid}
          existingTransactions={transactions}
          onImportRows={handleImportRows}
          onSaveReceiptTransaction={handleSaveTransaction}
        />
      )}

      {activeTab === 'space' && (
        <SpaceView
          household={household}
          myUid={myUid}
          userEmail={user?.email || ''}
          isDemo={isDemo}
          onUpdateSettings={handleUpdateSettings}
          onJoinByCode={handleJoinHousehold}
          onSignOut={handleSignOut}
        />
      )}

      <TransactionModal
        open={txModalOpen}
        household={household}
        myUid={myUid}
        initial={editingTx}
        onClose={() => {
          setTxModalOpen(false);
          setEditingTx(null);
        }}
        onSave={handleSaveTransaction}
      />

      {toast && (
        <div
          role="status"
          className="fixed bottom-20 lg:bottom-6 right-4 lg:right-6 z-50 rounded-lg bg-[#0F1722] px-4 py-2.5 text-[0.8125rem] font-medium text-white shadow-lg"
        >
          {toast}
        </div>
      )}
    </AppShell>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <NossoBolsoApp />
    </ErrorBoundary>
  );
}
