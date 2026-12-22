import React, { useEffect, useState } from 'react';
import { ArrowLeft, ArrowRight, Eye, EyeOff } from 'lucide-react';
import { BrandMark } from './BrandMark';
import { PWAInstallButton } from './PWAInstallButton';
import { ShaderBackground } from './ShaderBackground';

type AuthMode = 'login' | 'signup';

interface LoginScreenProps {
  initialMode?: AuthMode;
  onBackToLanding?: () => void;
  onEmailLogin: (email: string, password: string) => Promise<void>;
  onEmailRegister: (name: string, email: string, password: string) => Promise<string | null>;
  onPasswordReset: (email: string) => Promise<boolean>;
  onClearError: () => void;
  onStartDemo: () => void;
  supabaseConfigured: boolean;
  loading: boolean;
  error: string | null;
}

export const LoginScreen: React.FC<LoginScreenProps> = ({
  initialMode = 'login',
  onBackToLanding,
  onEmailLogin,
  onEmailRegister,
  onPasswordReset,
  onClearError,
  onStartDemo,
  supabaseConfigured,
  loading,
  error,
}) => {
  const [mode, setMode] = useState<AuthMode>(initialMode);

  useEffect(() => {
    setMode(initialMode);
  }, [initialMode]);
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [localError, setLocalError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const switchMode = (next: AuthMode) => {
    setMode(next);
    setLocalError(null);
    setNotice(null);
    onClearError();
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLocalError(null);
    setNotice(null);
    onClearError();

    if (!supabaseConfigured) {
      setLocalError(
        'Configure VITE_SUPABASE_URL e VITE_SUPABASE_ANON_KEY no arquivo .env.local para ativar o login.'
      );
      return;
    }

    const trimmedEmail = email.trim();
    if (!trimmedEmail || !trimmedEmail.includes('@')) {
      setLocalError('Informe um endereço de e-mail válido.');
      return;
    }

    if (mode === 'signup') {
      const trimmedName = name.trim();
      if (!trimmedName) {
        setLocalError('Informe seu nome.');
        return;
      }
      if (password.length < 6) {
        setLocalError('A senha precisa ter pelo menos 6 caracteres.');
        return;
      }
      const message = await onEmailRegister(trimmedName, trimmedEmail, password);
      if (message) {
        setNotice(message);
      }
    } else {
      if (!password) {
        setLocalError('Informe sua senha.');
        return;
      }
      await onEmailLogin(trimmedEmail, password);
    }
  };

  const handleReset = async () => {
    setLocalError(null);
    setNotice(null);
    onClearError();

    if (!supabaseConfigured) {
      setLocalError(
        'Configure VITE_SUPABASE_URL e VITE_SUPABASE_ANON_KEY no arquivo .env.local para redefinir a senha.'
      );
      return;
    }

    const trimmedEmail = email.trim();
    if (!trimmedEmail) {
      setLocalError('Digite seu e-mail acima para receber o link de redefinição.');
      return;
    }
    const ok = await onPasswordReset(trimmedEmail);
    if (ok) {
      setNotice(
        `Enviamos um link de redefinição para ${trimmedEmail}. Verifique sua caixa de entrada e o spam.`
      );
    }
  };

  const displayedError = localError ?? error;
  const inputsDisabled = loading || !supabaseConfigured;

  return (
    <div className="min-h-dvh bg-[#F5F6F8] flex flex-col">
      <div className="relative overflow-hidden bg-[#0F1722] text-white pb-24 sm:pb-28">
        <ShaderBackground className="absolute inset-0 pointer-events-none" />
        <div
          aria-hidden="true"
          className="absolute inset-0 pointer-events-none bg-gradient-to-b from-[#0F1722]/70 via-[#0F1722]/45 to-[#0F1722]/85"
        />

        <header className="relative z-10 w-full max-w-5xl mx-auto px-5 sm:px-8 py-5 flex items-center justify-between gap-4">
          <div className="flex items-center gap-4 min-w-0">
            {onBackToLanding && (
              <button
                type="button"
                onClick={onBackToLanding}
                aria-label="Voltar para a página inicial"
                className="inline-flex items-center gap-1.5 text-[0.8125rem] font-medium text-[#E2E8F0] hover:text-white transition-colors cursor-pointer whitespace-nowrap"
              >
                <ArrowLeft className="w-4 h-4" aria-hidden="true" />
                <span className="hidden sm:inline">Início</span>
              </button>
            )}
            <div className="flex items-center gap-2.5 shrink-0">
              <BrandMark className="w-8 h-8" />
              <span className="text-[1.125rem] font-bold tracking-tight text-white whitespace-nowrap">
                NossoBolso
              </span>
            </div>
          </div>
          <PWAInstallButton variant="onDark" />
        </header>

        <div className="relative z-10 w-full max-w-xl mx-auto px-5 sm:px-8 pt-6 sm:pt-10 text-center">
          <h1 className="text-3xl sm:text-4xl font-semibold tracking-tight leading-[1.1] text-white">
            As finanças da casa, em um só lugar.
          </h1>
          <p className="mt-3 text-[0.9375rem] text-[#E2E8F0] max-w-md mx-auto leading-relaxed">
            Receitas, contas fixas, metas e acerto mensal do casal com sincronização em tempo real.
          </p>
        </div>
      </div>

      <main className="relative z-10 flex-1 w-full max-w-md mx-auto px-4 sm:px-0 -mt-16 sm:-mt-20 pb-12">
        <div className="rounded-2xl bg-white border border-[#DFE3E8] shadow-[0_12px_32px_rgb(15_23_34_/_0.07)] p-6 sm:p-7">
          {!supabaseConfigured && (
            <div
              role="status"
              className="mb-5 rounded-xl border border-[#FEDF89] bg-[#FFFAEB] px-3.5 py-2.5 text-[0.8125rem] leading-relaxed text-[#7A2E0E]"
            >
              Configure VITE_SUPABASE_URL e VITE_SUPABASE_ANON_KEY em .env.local para conectar ao
              banco. O modo demonstração já funciona abaixo.
            </div>
          )}

          <div
            role="tablist"
            aria-label="Modo de acesso"
            className="grid grid-cols-2 rounded-lg bg-[#ECEFF3] p-1"
          >
            <button
              type="button"
              role="tab"
              aria-selected={mode === 'login'}
              onClick={() => switchMode('login')}
              className={`rounded-md py-2 text-[0.875rem] font-medium transition-colors cursor-pointer ${
                mode === 'login'
                  ? 'bg-white text-[#0F1722] shadow-[0_1px_2px_rgb(15_23_34_/_0.08)]'
                  : 'text-[#4C5663] hover:text-[#0F1722]'
              }`}
            >
              Entrar
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={mode === 'signup'}
              onClick={() => switchMode('signup')}
              className={`rounded-md py-2 text-[0.875rem] font-medium transition-colors cursor-pointer ${
                mode === 'signup'
                  ? 'bg-white text-[#0F1722] shadow-[0_1px_2px_rgb(15_23_34_/_0.08)]'
                  : 'text-[#4C5663] hover:text-[#0F1722]'
              }`}
            >
              Criar conta
            </button>
          </div>

          <form onSubmit={handleSubmit} className="mt-5 flex flex-col gap-4">
            {mode === 'signup' && (
              <div>
                <label
                  htmlFor="auth-name"
                  className="block text-[0.8125rem] font-medium text-[#0F1722] mb-1.5"
                >
                  Seu nome
                </label>
                <input
                  id="auth-name"
                  name="name"
                  type="text"
                  required
                  autoComplete="name"
                  enterKeyHint="next"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  disabled={inputsDisabled}
                  placeholder="Ex: Ana Paula"
                  maxLength={120}
                  className="w-full rounded-lg border border-[#C9D0D9] bg-white px-3.5 py-2.5 text-[0.9375rem] text-[#0F1722] placeholder:text-[#64707D] transition-colors focus:border-[#0E5A4C] disabled:bg-[#F5F6F8] disabled:opacity-70"
                />
              </div>
            )}

            <div>
              <label
                htmlFor="auth-email"
                className="block text-[0.8125rem] font-medium text-[#0F1722] mb-1.5"
              >
                E-mail
              </label>
              <input
                id="auth-email"
                name="email"
                type="email"
                required
                spellCheck={false}
                autoComplete={mode === 'login' ? 'username' : 'email'}
                enterKeyHint="next"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                disabled={inputsDisabled}
                placeholder="voce@exemplo.com"
                className="w-full rounded-lg border border-[#C9D0D9] bg-white px-3.5 py-2.5 text-[0.9375rem] text-[#0F1722] placeholder:text-[#64707D] transition-colors focus:border-[#0E5A4C] disabled:bg-[#F5F6F8] disabled:opacity-70"
              />
            </div>

            <div>
              <div className="flex items-center justify-between gap-2 mb-1">
                <label
                  htmlFor="auth-password"
                  className="text-[0.8125rem] font-medium text-[#0F1722]"
                >
                  Senha
                </label>
                {mode === 'login' && (
                  <button
                    type="button"
                    onClick={handleReset}
                    disabled={inputsDisabled}
                    className="text-[0.8125rem] font-medium text-[#0E5A4C] hover:underline disabled:opacity-60 cursor-pointer"
                  >
                    Esqueci minha senha
                  </button>
                )}
              </div>
              {mode === 'signup' && (
                <p id="auth-password-hint" className="text-[0.8125rem] text-[#64707D] mb-1.5">
                  Use pelo menos 6 caracteres.
                </p>
              )}
              <div className="relative">
                <input
                  id="auth-password"
                  name="password"
                  type={showPassword ? 'text' : 'password'}
                  required
                  minLength={mode === 'signup' ? 6 : undefined}
                  autoComplete={mode === 'signup' ? 'new-password' : 'current-password'}
                  enterKeyHint="done"
                  aria-describedby={mode === 'signup' ? 'auth-password-hint' : undefined}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  disabled={inputsDisabled}
                  placeholder={mode === 'signup' ? 'Crie uma senha' : 'Sua senha'}
                  className="w-full rounded-lg border border-[#C9D0D9] bg-white pl-3.5 pr-11 py-2.5 text-[0.9375rem] text-[#0F1722] placeholder:text-[#64707D] transition-colors focus:border-[#0E5A4C] disabled:bg-[#F5F6F8] disabled:opacity-70"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  aria-label={showPassword ? 'Ocultar senha' : 'Mostrar senha'}
                  aria-pressed={showPassword}
                  className="absolute right-2 top-1/2 -translate-y-1/2 p-1.5 rounded-md text-[#4C5663] hover:text-[#0F1722] hover:bg-[#ECEFF3] transition-colors cursor-pointer"
                >
                  {showPassword ? (
                    <EyeOff className="w-4 h-4" aria-hidden="true" />
                  ) : (
                    <Eye className="w-4 h-4" aria-hidden="true" />
                  )}
                </button>
              </div>
            </div>

            {displayedError && (
              <div
                role="alert"
                className="rounded-lg border border-[#FECDCA] bg-[#FEF3F2] px-3.5 py-2.5 text-[0.8125rem] leading-relaxed text-[#B42318]"
              >
                {displayedError}
              </div>
            )}

            {notice && (
              <div
                role="status"
                className="rounded-lg border border-[#B7DFD3] bg-[#E3F0EC] px-3.5 py-2.5 text-[0.8125rem] leading-relaxed text-[#0A3D34]"
              >
                {notice}
              </div>
            )}

            <button
              type="submit"
              disabled={inputsDisabled}
              className="mt-1 w-full inline-flex items-center justify-center rounded-lg bg-[#0E5A4C] px-5 py-2.5 text-[0.9375rem] font-semibold text-white hover:bg-[#0B473C] disabled:opacity-55 transition-colors cursor-pointer"
            >
              {loading
                ? mode === 'signup'
                  ? 'Criando conta...'
                  : 'Entrando...'
                : mode === 'signup'
                ? 'Criar conta'
                : 'Entrar'}
            </button>
          </form>

          <div className="mt-5 pt-5 border-t border-[#DFE3E8] flex items-center justify-between gap-3">
            <span className="text-[0.8125rem] text-[#64707D]">Quer conhecer primeiro?</span>
            <button
              type="button"
              onClick={onStartDemo}
              disabled={loading}
              className="inline-flex items-center gap-1.5 text-[0.8125rem] font-semibold text-[#0E5A4C] hover:underline disabled:opacity-60 cursor-pointer whitespace-nowrap"
            >
              <span>Abrir demonstração</span>
              <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
            </button>
          </div>
        </div>
      </main>
    </div>
  );
};
