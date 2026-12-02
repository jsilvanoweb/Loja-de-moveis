import { useState, type FormEvent } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ArrowRight, Info, Lock, Mail, Sparkles } from 'lucide-react';
import { useCustomerSession } from '../../contexts/CustomerSessionContext';
import { isValidEmail } from '../../utils/formatters';
import { useToast } from '../../contexts/ToastContext';

export function LoginPage() {
  const navigate = useNavigate();
  const { showToast } = useToast();
  const { loginDemoByEmail, loginDemoDefault } = useCustomerSession();
  const [email, setEmail] = useState('mariana.demo@exemplo.com');
  const [password, setPassword] = useState('');

  function handleSubmit(e: FormEvent) {
    e.preventDefault();
    if (!isValidEmail(email)) {
      showToast('Informe um e-mail válido.', 'error');
      return;
    }
    loginDemoByEmail(email);
    navigate('/minha-conta');
  }

  return (
    <div className="max-w-md mx-auto px-4 py-12 sm:py-16">
      <div className="bg-white rounded-3xl border border-stone-200/80 p-7 sm:p-9 shadow-sm">
        <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-brand-50 text-brand-900 text-[11px] font-bold mb-3">
          <Info size={13} />
          <span>Acesso Demonstrativo (sem autenticação real)</span>
        </div>

        <h1 className="text-2xl font-extrabold text-brand-900">Entrar na Minha Conta</h1>
        <p className="text-sm text-stone-500 mt-1">
          Acompanhe seus pedidos, favoritos, dados pessoais e endereços salvos.
        </p>

        <form onSubmit={handleSubmit} className="mt-6 space-y-4">
          <div>
            <label className="block text-xs font-bold text-stone-700 mb-1.5">
              E-mail
            </label>
            <div className="relative">
              <Mail size={16} className="absolute left-3.5 top-3 text-stone-400" />
              <input
                required
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="mariana.demo@exemplo.com"
                className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-stone-200 text-sm focus:outline-none focus:border-brand-700"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-bold text-stone-700 mb-1.5">
              Senha (demonstrativa — não é armazenada)
            </label>
            <div className="relative">
              <Lock size={16} className="absolute left-3.5 top-3 text-stone-400" />
              <input
                required
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-stone-200 text-sm focus:outline-none focus:border-brand-700"
              />
            </div>
          </div>

          <button
            type="submit"
            className="w-full inline-flex items-center justify-center gap-2 py-3 rounded-xl bg-brand-900 hover:bg-brand-800 text-white font-bold text-sm transition-colors cursor-pointer"
          >
            <span>Entrar</span>
            <ArrowRight size={16} />
          </button>
        </form>

        <button
          type="button"
          onClick={() => {
            loginDemoDefault();
            navigate('/minha-conta');
          }}
          className="mt-3 w-full inline-flex items-center justify-center gap-2 py-2.5 rounded-xl border border-brand-200 bg-brand-50/70 hover:bg-brand-100 text-brand-900 text-xs font-bold cursor-pointer"
        >
          <Sparkles size={14} />
          <span>Entrar rapidamente com Cliente Demo</span>
        </button>

        <p className="mt-6 text-center text-xs text-stone-500">
          Ainda não tem cadastro?{' '}
          <Link to="/cadastro" className="font-bold text-brand-900 hover:underline">
            Criar conta grátis
          </Link>
        </p>
      </div>
    </div>
  );
}
