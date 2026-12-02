import { useState, type FormEvent } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  ArrowLeft,
  Eye,
  EyeOff,
  Info,
  Lock,
} from 'lucide-react';
import { useAdminAuthentication } from '../../../contexts/AuthSecurityContext';
import { AppearanceService } from '../../../services/appearanceService';
import { BackendAuthApi } from '../../../services/backendApiClient';
import { useToast } from '../../../contexts/ToastContext';
import logoDpHomeImg from '../../../assets/images/logo-dp-home.jpg';

interface AdminLoginPageProps {
  mode?: 'login' | 'forgot-password';
}

export function AdminLoginPage({ mode = 'login' }: AdminLoginPageProps) {
  const navigate = useNavigate();
  const { showToast } = useToast();
  const { allDemoUsers, loginDemo, loginWithApi } = useAdminAuthentication();
  const appearance = AppearanceService.getPublishedConfig();

  const [email, setEmail] = useState('admin@meularmoveis.com.br');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [keepConnected, setKeepConnected] = useState(true);
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [recoveryFeedback, setRecoveryFeedback] = useState<string | null>(null);

  async function handleLoginSubmit(e: FormEvent) {
    e.preventDefault();
    setErrorMsg(null);

    if (password.trim().length < 4) {
      setErrorMsg('Informe sua senha (mínimo 4 caracteres) para continuar.');
      return;
    }

    setLoading(true);

    const apiRes = await loginWithApi(email, password);
    if (apiRes.ok) {
      setLoading(false);
      showToast(apiRes.message, 'success');
      navigate('/admin');
      return;
    }
    if (!apiRes.backendOffline) {
      setLoading(false);
      setErrorMsg(apiRes.message);
      return;
    }

    const res = loginDemo(email);
    setLoading(false);
    if (res.ok) {
      showToast(`${res.message} (Modo demo sem servidor Laravel ativo)`, 'info');
      navigate('/admin');
    } else {
      setErrorMsg(res.message);
    }
  }

  async function handleForgotSubmit(e: FormEvent) {
    e.preventDefault();
    if (!email.trim()) {
      setErrorMsg('Informe o e-mail corporativo.');
      return;
    }
    try {
      const msg = await BackendAuthApi.forgotPassword(email.trim());
      setRecoveryFeedback(msg);
    } catch {
      setRecoveryFeedback(
        `Modo offline: servidor Laravel indisponível. Quando a API estiver ativa, o endpoint POST /api/v1/auth/forgot-password registrará a redefinição para "${email.trim()}".`
      );
    }
  }

  return (
    <div className="min-h-screen bg-[#f4f5f3] flex items-center justify-center p-4">
      <div className="max-w-md w-full bg-white rounded-3xl border border-stone-200 shadow-xl overflow-hidden">
        <div
          className="p-6 text-white text-center space-y-2.5"
          style={{ backgroundColor: appearance.colors.primaryDark }}
        >
          <div className="w-[74px] h-[88px] mx-auto rounded-lg bg-white shadow-md overflow-hidden flex items-center justify-center">
            <img
              src={appearance.brand.mainLogo || logoDpHomeImg}
              alt={appearance.brand.logoAltText || appearance.brand.storeName}
              className="w-full h-full object-contain scale-[1.06]"
            />
          </div>
          <p className="text-xs font-medium text-emerald-100/90">
            {mode === 'forgot-password'
              ? 'Recuperação de Senha Administrativa'
              : 'Acesso ao Painel Administrativo'}
          </p>
        </div>

        <div className="p-6 sm:p-7 space-y-5">
          <div className="rounded-xl bg-amber-50 border border-amber-200 p-3 flex items-start gap-2.5 text-[11px] text-amber-950">
            <Info size={16} className="text-amber-700 shrink-0 mt-0.5" />
            <span>
              <strong>Autenticação Segura (Laravel Sanctum):</strong> Utilize suas credenciais cadastradas no servidor. Caso a API local esteja desligada, o modo demonstrativo offline é ativado automaticamente.
            </span>
          </div>

          {errorMsg && (
            <div className="rounded-xl bg-red-50 border border-red-200 p-3 text-xs font-semibold text-red-800">
              {errorMsg}
            </div>
          )}

          {recoveryFeedback && (
            <div className="rounded-xl bg-sky-50 border border-sky-200 p-3 text-xs text-sky-900">
              {recoveryFeedback}
            </div>
          )}

          {mode === 'login' ? (
            <form onSubmit={handleLoginSubmit} className="space-y-4">
              <div>
                <label className="block text-xs font-bold text-stone-700 mb-1">
                  E-mail Administrativo
                </label>
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="w-full h-11 px-3.5 rounded-xl border border-stone-200 text-sm focus:outline-none focus:ring-2 focus:ring-brand-700"
                  required
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-stone-700 mb-1">
                  Senha
                </label>
                <div className="relative">
                  <input
                    type={showPassword ? 'text' : 'password'}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Digite sua senha"
                    minLength={4}
                    required
                    className="w-full h-11 pl-3.5 pr-10 rounded-xl border border-stone-200 text-sm focus:outline-none focus:ring-2 focus:ring-brand-700"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((prev) => !prev)}
                    aria-label="Mostrar ou ocultar senha"
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-stone-400 hover:text-stone-700 cursor-pointer"
                  >
                    {showPassword ? <EyeOff size={17} /> : <Eye size={17} />}
                  </button>
                </div>
              </div>

              <div className="flex items-center justify-between text-xs">
                <label className="inline-flex items-center gap-2 text-stone-700 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={keepConnected}
                    onChange={(e) => setKeepConnected(e.target.checked)}
                    className="accent-brand-900"
                  />
                  Manter conectado (demo)
                </label>
                <Link
                  to="/admin/recuperar-senha"
                  className="font-bold text-brand-900 hover:underline"
                >
                  Esqueci minha senha
                </Link>
              </div>

              <button
                type="submit"
                disabled={loading}
                className="w-full h-11 rounded-xl bg-brand-900 hover:bg-brand-800 text-white text-sm font-extrabold inline-flex items-center justify-center gap-2 cursor-pointer transition-colors"
              >
                <Lock size={16} />
                <span>{loading ? 'Autenticando...' : 'Entrar no Painel'}</span>
              </button>

              {/* Seletor rápido de perfil para testar permissões */}
              <div className="pt-3 border-t border-stone-100 space-y-2">
                <p className="text-[11px] font-bold text-stone-500">
                  Operadores Demonstrativos Disponíveis:
                </p>
                <div className="flex flex-wrap gap-1.5">
                  {allDemoUsers
                    .filter((u) => u.status === 'active')
                    .map((u) => (
                      <button
                        key={u.id}
                        type="button"
                        onClick={() => setEmail(u.email)}
                        className="px-2.5 py-1 rounded-lg bg-stone-100 hover:bg-brand-50 text-[11px] font-semibold text-stone-700 cursor-pointer"
                      >
                        {u.displayName} ({u.roleName})
                      </button>
                    ))}
                </div>
              </div>
            </form>
          ) : (
            <form onSubmit={handleForgotSubmit} className="space-y-4">
              <div>
                <label className="block text-xs font-bold text-stone-700 mb-1">
                  Informe seu E-mail Cadastrado
                </label>
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="w-full h-11 px-3.5 rounded-xl border border-stone-200 text-sm"
                  required
                />
              </div>
              <button
                type="submit"
                className="w-full h-11 rounded-xl bg-brand-900 text-white text-sm font-bold cursor-pointer"
              >
                Simular Envio de Recuperação
              </button>
              <Link
                to="/admin/login"
                className="inline-flex items-center gap-1.5 text-xs font-bold text-brand-900 hover:underline"
              >
                <ArrowLeft size={14} /> Voltar ao Login Administrativo
              </Link>
            </form>
          )}

          <div className="pt-2 border-t border-stone-100 text-center">
            <Link
              to="/"
              className="text-xs font-semibold text-stone-500 hover:text-brand-900"
            >
              ← Ir para a vitrine pública da loja
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
