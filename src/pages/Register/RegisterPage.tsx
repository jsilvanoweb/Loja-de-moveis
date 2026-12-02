import { useState, type FormEvent } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ArrowRight, Info, Lock, Mail, Phone, User } from 'lucide-react';
import { useCustomerSession } from '../../contexts/CustomerSessionContext';
import { useToast } from '../../contexts/ToastContext';
import { isValidEmail } from '../../utils/formatters';
import { isValidPhone } from '../../utils/validators';

export function RegisterPage() {
  const navigate = useNavigate();
  const { showToast } = useToast();
  const { registerStoreCustomer } = useCustomerSession();

  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');
  const [marketingOptIn, setMarketingOptIn] = useState(true);

  function handleSubmit(e: FormEvent) {
    e.preventDefault();
    if (!name.trim()) {
      showToast('Informe seu nome completo.', 'error');
      return;
    }
    if (!isValidEmail(email)) {
      showToast('Informe um e-mail válido.', 'error');
      return;
    }
    if (!isValidPhone(phone)) {
      showToast('Informe um telefone/WhatsApp válido com DDD.', 'error');
      return;
    }

    registerStoreCustomer({
      name,
      email,
      phone,
      marketingOptIn,
    });
    navigate('/minha-conta');
  }

  return (
    <div className="max-w-md mx-auto px-4 py-12 sm:py-16">
      <div className="bg-white rounded-3xl border border-stone-200/80 p-7 sm:p-9 shadow-sm">
        <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-brand-50 text-brand-900 text-[11px] font-bold mb-3">
          <Info size={13} />
          <span>Cadastro Demo sincronizado com o Painel</span>
        </div>

        <h1 className="text-2xl font-extrabold text-brand-900">Criar Conta</h1>
        <p className="text-sm text-stone-500 mt-1">
          Cadastre-se com dados fictícios para testar a sincronização com o painel administrativo.
        </p>

        <form onSubmit={handleSubmit} noValidate className="mt-6 space-y-4">
          <div>
            <label className="block text-xs font-bold text-stone-700 mb-1.5">
              Nome completo *
            </label>
            <div className="relative">
              <User size={16} className="absolute left-3.5 top-3 text-stone-400" />
              <input
                required
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Maria Silva (Demo)"
                className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-stone-200 text-sm focus:outline-none focus:border-brand-700"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-bold text-stone-700 mb-1.5">
              E-mail *
            </label>
            <div className="relative">
              <Mail size={16} className="absolute left-3.5 top-3 text-stone-400" />
              <input
                required
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="maria.demo@exemplo.com"
                className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-stone-200 text-sm focus:outline-none focus:border-brand-700"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-bold text-stone-700 mb-1.5">
              Telefone / WhatsApp *
            </label>
            <div className="relative">
              <Phone size={16} className="absolute left-3.5 top-3 text-stone-400" />
              <input
                required
                type="tel"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="(11) 9 9999-8888"
                className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-stone-200 text-sm focus:outline-none focus:border-brand-700"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-bold text-stone-700 mb-1.5">
              Senha (não armazenada nesta etapa)
            </label>
            <div className="relative">
              <Lock size={16} className="absolute left-3.5 top-3 text-stone-400" />
              <input
                required
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Mínimo 6 caracteres"
                className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-stone-200 text-sm focus:outline-none focus:border-brand-700"
              />
            </div>
          </div>

          <label className="flex items-start gap-2 text-xs text-stone-600 cursor-pointer">
            <input
              type="checkbox"
              checked={marketingOptIn}
              onChange={(e) => setMarketingOptIn(e.target.checked)}
              className="mt-0.5 rounded border-stone-300 text-brand-900"
            />
            <span>Desejo receber ofertas e novidades por e-mail ou WhatsApp.</span>
          </label>

          <button
            type="submit"
            className="w-full inline-flex items-center justify-center gap-2 py-3 rounded-xl bg-brand-900 hover:bg-brand-800 text-white font-bold text-sm transition-colors cursor-pointer"
          >
            <span>Criar Conta</span>
            <ArrowRight size={16} />
          </button>
        </form>

        <p className="mt-6 text-center text-xs text-stone-500">
          Já possui conta?{' '}
          <Link to="/login" className="font-bold text-brand-900 hover:underline">
            Fazer login
          </Link>
        </p>
      </div>
    </div>
  );
}
