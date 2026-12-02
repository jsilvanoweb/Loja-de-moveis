import { useEffect, useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import {
  Heart,
  LogIn,
  LogOut,
  MapPin,
  MessageCircle,
  Package,
  Save,
  Shield,
  ShieldCheck,
  ShoppingCart,
  Truck,
  User,
  UserPlus,
} from 'lucide-react';
import { useCart } from '../../contexts/CartContext';
import { useFavorites } from '../../contexts/FavoritesContext';
import { useCustomerSession } from '../../contexts/CustomerSessionContext';
import { AddressManager } from '../../components/common/AddressManager';
import { formatCurrencyBRL } from '../../utils/formatters';
import { formatDocumentMask } from '../../utils/validators';
import { CUSTOMER_MODULE_CONFIG } from '../../data/customerConfig';
import { ORDER_STATUS_STYLES, PAYMENT_STATUS_STYLES } from '../../data/orderConfig';
import { STORE_CONFIG } from '../../data/storeConfig';
import { orderRepository } from '../../services/orderRepository';
import { buildWhatsAppUrl } from '../../utils/whatsapp';
import type { ContactPreference } from '../../types/customer';

type AccountTab = 'overview' | 'data' | 'addresses' | 'orders';

interface AccountPageProps {
  defaultTab?: AccountTab;
}

export function AccountPage({ defaultTab = 'overview' }: AccountPageProps) {
  const { totalItems } = useCart();
  const { favoriteCount } = useFavorites();
  const {
    currentCustomer,
    loginDemoDefault,
    updateCurrentCustomerProfile,
    saveCurrentCustomerAddresses,
    requestPrivacyAction,
    logoutDemo,
  } = useCustomerSession();

  const [activeTab, setActiveTab] = useState<AccountTab>(defaultTab);
  const [nameDraft, setNameDraft] = useState(currentCustomer?.name ?? '');
  const [phoneDraft, setPhoneDraft] = useState(currentCustomer?.phone ?? '');
  const [whatsAppDraft, setWhatsAppDraft] = useState(
    currentCustomer?.whatsapp ?? ''
  );
  const [emailDraft, setEmailDraft] = useState(currentCustomer?.email ?? '');
  const [prefDraft, setPrefDraft] = useState<ContactPreference>(
    currentCustomer?.contactPreference ?? 'WhatsApp'
  );
  const [optInDraft, setOptInDraft] = useState(
    currentCustomer?.privacy.marketingOptIn ?? true
  );

  useEffect(() => {
    setActiveTab(defaultTab);
  }, [defaultTab]);

  useEffect(() => {
    if (currentCustomer) {
      setNameDraft(currentCustomer.name);
      setPhoneDraft(currentCustomer.phone);
      setWhatsAppDraft(currentCustomer.whatsapp);
      setEmailDraft(currentCustomer.email);
      setPrefDraft(currentCustomer.contactPreference);
      setOptInDraft(currentCustomer.privacy.marketingOptIn);
    }
  }, [currentCustomer]);

  function handleSavePersonalData(e: FormEvent) {
    e.preventDefault();
    if (!currentCustomer) return;
    updateCurrentCustomerProfile({
      personType: currentCustomer.personType,
      name: nameDraft,
      tradeName: currentCustomer.tradeName,
      document: currentCustomer.document,
      birthDate: currentCustomer.birthDate,
      stateRegistration: currentCustomer.stateRegistration,
      status: currentCustomer.status,
      phone: phoneDraft,
      secondaryPhone: currentCustomer.secondaryPhone,
      whatsapp: whatsAppDraft,
      email: emailDraft,
      contactPreference: prefDraft,
      addresses: currentCustomer.addresses,
      origin: currentCustomer.origin,
      internalNotes: currentCustomer.internalNotes,
      purchasePreferences: currentCustomer.purchasePreferences,
      marketingOptIn: optInDraft,
      tagIds: currentCustomer.tagIds,
    });
  }

  return (
    <div className="max-w-5xl mx-auto px-4 py-8 sm:py-12 space-y-8">
      {/* Cabeçalho */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-6 border-b border-stone-200">
        <div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-brand-900">
            {currentCustomer ? `Olá, ${currentCustomer.name}` : 'Minha Conta'}
          </h1>
          <p className="text-sm text-stone-500 mt-1">
            {currentCustomer
              ? `Cliente ${currentCustomer.code} • Modo demonstrativo sincronizado com o painel`
              : 'Gerencie seus dados pessoais, endereços, favoritos e pedidos.'}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          {currentCustomer ? (
            <button
              type="button"
              onClick={logoutDemo}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full border border-stone-200 bg-white text-xs sm:text-sm font-semibold text-stone-700 hover:border-rose-300 hover:text-rose-600 cursor-pointer"
            >
              <LogOut size={15} />
              <span>Sair (Demo)</span>
            </button>
          ) : (
            <>
              <button
                type="button"
                onClick={loginDemoDefault}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full border border-brand-200 bg-brand-50 text-xs sm:text-sm font-bold text-brand-900 hover:bg-brand-100 cursor-pointer"
              >
                <User size={15} />
                <span>Acessar Conta Demo</span>
              </button>
              <Link
                to="/login"
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full border border-stone-200 bg-white text-xs sm:text-sm font-semibold text-stone-800 hover:border-brand-700"
              >
                <LogIn size={15} />
                <span>Entrar</span>
              </Link>
              <Link
                to="/cadastro"
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-brand-900 text-white text-xs sm:text-sm font-semibold hover:bg-brand-800"
              >
                <UserPlus size={15} />
                <span>Cadastrar</span>
              </Link>
            </>
          )}
        </div>
      </div>

      {/* Navegação da Conta */}
      <div className="flex flex-wrap items-center gap-1 border-b border-stone-200">
        {[
          { id: 'overview', label: 'Resumo', to: '/minha-conta', icon: User },
          { id: 'data', label: 'Dados Pessoais', to: '/minha-conta/dados', icon: ShieldCheck },
          { id: 'addresses', label: 'Meus Endereços', to: '/minha-conta/enderecos', icon: MapPin },
          { id: 'orders', label: 'Meus Pedidos', to: '/minha-conta/pedidos', icon: Package },
        ].map((tab) => {
          const Icon = tab.icon;
          const active = activeTab === tab.id;
          return (
            <Link
              key={tab.id}
              to={tab.to}
              onClick={() => setActiveTab(tab.id as AccountTab)}
              className={`inline-flex items-center gap-1.5 px-4 py-2.5 text-xs sm:text-sm font-bold border-b-2 transition-colors ${
                active
                  ? 'border-brand-900 text-brand-900'
                  : 'border-transparent text-stone-500 hover:text-stone-800'
              }`}
            >
              <Icon size={15} />
              <span>{tab.label}</span>
            </Link>
          );
        })}
      </div>

      {/* Conteúdo */}
      {activeTab === 'overview' && (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
          <Link
            to="/produtos?favoritos=true"
            className="bg-white rounded-2xl border border-stone-200 p-5 hover:border-brand-700 transition-colors shadow-xs"
          >
            <Heart size={22} className="text-brand-900 mb-3" />
            <h2 className="font-bold text-stone-900">Favoritos ({favoriteCount})</h2>
            <p className="text-xs text-stone-500 mt-1">Móveis salvos para sua casa</p>
          </Link>

          <Link
            to="/carrinho"
            className="bg-white rounded-2xl border border-stone-200 p-5 hover:border-brand-700 transition-colors shadow-xs"
          >
            <ShoppingCart size={22} className="text-brand-900 mb-3" />
            <h2 className="font-bold text-stone-900">Carrinho ({totalItems})</h2>
            <p className="text-xs text-stone-500 mt-1">Itens aguardando finalização</p>
          </Link>

          <Link
            to="/minha-conta/enderecos"
            className="bg-white rounded-2xl border border-stone-200 p-5 hover:border-brand-700 transition-colors shadow-xs"
          >
            <MapPin size={22} className="text-brand-900 mb-3" />
            <h2 className="font-bold text-stone-900">
              Endereços ({currentCustomer?.addresses.length ?? 0})
            </h2>
            <p className="text-xs text-stone-500 mt-1">Entrega e cobrança</p>
          </Link>

          <Link
            to="/admin"
            className="bg-brand-50 rounded-2xl border border-brand-200 p-5 hover:border-brand-700 transition-colors shadow-xs"
          >
            <Shield size={22} className="text-brand-900 mb-3" />
            <h2 className="font-bold text-brand-900">Área Administrativa</h2>
            <p className="text-xs text-brand-800/80 mt-1">Acessar painel /admin</p>
          </Link>
        </div>
      )}

      {activeTab === 'data' && (
        <div className="bg-white rounded-2xl border border-stone-200 p-6 shadow-xs">
          {!currentCustomer ? (
            <div className="text-center py-8 space-y-3">
              <p className="text-sm text-stone-600">
                Entre com uma conta demonstrativa ou cadastre-se para gerenciar seus dados pessoais.
              </p>
              <button
                type="button"
                onClick={loginDemoDefault}
                className="px-5 py-2.5 rounded-xl bg-brand-900 text-white text-xs font-bold cursor-pointer"
              >
                Acessar Conta Demo
              </button>
            </div>
          ) : (
            <form onSubmit={handleSavePersonalData} className="space-y-5">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs sm:text-sm">
                <div>
                  <label className="block text-xs font-bold text-stone-700 mb-1">
                    Nome Completo
                  </label>
                  <input
                    type="text"
                    required
                    value={nameDraft}
                    onChange={(e) => setNameDraft(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-stone-200"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-stone-700 mb-1">
                    Documento (mascarado)
                  </label>
                  <input
                    type="text"
                    disabled
                    value={formatDocumentMask(currentCustomer.document, false)}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-stone-200 bg-stone-50 text-stone-500 font-mono"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-stone-700 mb-1">
                    E-mail
                  </label>
                  <input
                    type="email"
                    required
                    value={emailDraft}
                    onChange={(e) => setEmailDraft(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-stone-200"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-stone-700 mb-1">
                    Telefone
                  </label>
                  <input
                    type="text"
                    required
                    value={phoneDraft}
                    onChange={(e) => setPhoneDraft(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-stone-200"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-stone-700 mb-1">
                    WhatsApp
                  </label>
                  <input
                    type="text"
                    value={whatsAppDraft}
                    onChange={(e) => setWhatsAppDraft(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-stone-200"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-stone-700 mb-1">
                    Preferência de Contato
                  </label>
                  <select
                    value={prefDraft}
                    onChange={(e) => setPrefDraft(e.target.value as ContactPreference)}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-stone-200 bg-white"
                  >
                    {CUSTOMER_MODULE_CONFIG.contactPreferences.map((p) => (
                      <option key={p} value={p}>
                        {p}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <label className="flex items-center gap-2 text-xs font-semibold text-stone-700 cursor-pointer">
                <input
                  type="checkbox"
                  checked={optInDraft}
                  onChange={(e) => setOptInDraft(e.target.checked)}
                />
                <span>Autorizo receber ofertas e comunicações promocionais</span>
              </label>

              <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-stone-100">
                <div className="flex flex-wrap gap-2 text-xs">
                  <button
                    type="button"
                    onClick={() => requestPrivacyAction('update')}
                    className="px-3 py-2 rounded-xl border border-stone-200 text-stone-600 hover:border-brand-700 cursor-pointer"
                  >
                    Solicitar Atualização Cadastral
                  </button>
                  <button
                    type="button"
                    onClick={() => requestPrivacyAction('anonymization')}
                    className="px-3 py-2 rounded-xl border border-amber-200 bg-amber-50 text-amber-900 cursor-pointer"
                  >
                    Solicitar Exclusão / Anonimização (LGPD)
                  </button>
                </div>

                <button
                  type="submit"
                  className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-brand-900 hover:bg-brand-800 text-white text-xs font-bold cursor-pointer"
                >
                  <Save size={15} />
                  <span>Salvar Meus Dados</span>
                </button>
              </div>
            </form>
          )}
        </div>
      )}

      {activeTab === 'addresses' && (
        <div className="bg-white rounded-2xl border border-stone-200 p-6 shadow-xs">
          {!currentCustomer ? (
            <div className="text-center py-8 space-y-3">
              <p className="text-sm text-stone-600">
                Entre com uma conta demonstrativa para gerenciar seus endereços de entrega.
              </p>
              <button
                type="button"
                onClick={loginDemoDefault}
                className="px-5 py-2.5 rounded-xl bg-brand-900 text-white text-xs font-bold cursor-pointer"
              >
                Acessar Conta Demo
              </button>
            </div>
          ) : (
            <AddressManager
              addresses={currentCustomer.addresses}
              onChange={(next) => saveCurrentCustomerAddresses(next)}
            />
          )}
        </div>
      )}

      {activeTab === 'orders' && (() => {
        const myOrders = currentCustomer
          ? orderRepository.getByCustomerId(currentCustomer.id)
          : [];

        return (
          <div className="space-y-4">
            {!currentCustomer ? (
              <div className="bg-white rounded-2xl border border-stone-200 p-8 text-center space-y-3 shadow-xs">
                <p className="text-sm text-stone-600">
                  Entre na sua conta demonstrativa para consultar seus pedidos e
                  acompanhar entregas.
                </p>
                <button
                  type="button"
                  onClick={loginDemoDefault}
                  className="px-5 py-2.5 rounded-xl bg-brand-900 text-white text-xs font-bold cursor-pointer"
                >
                  Acessar Conta Demo
                </button>
              </div>
            ) : myOrders.length === 0 ? (
              <div className="bg-white rounded-2xl border border-stone-200 p-10 text-center text-xs text-stone-500 shadow-xs">
                Você ainda não possui pedidos registrados.
              </div>
            ) : (
              myOrders.map((ord) => (
                <div
                  key={ord.id}
                  className="bg-white rounded-2xl border border-stone-200 p-5 shadow-xs space-y-4"
                >
                  <div className="flex flex-wrap items-center justify-between gap-3 border-b border-stone-100 pb-3">
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="text-sm font-extrabold text-brand-950">
                          Pedido {ord.orderNumber}
                        </span>
                        <span
                          className={`px-2 py-0.5 rounded-full text-[11px] font-bold border ${
                            ORDER_STATUS_STYLES[ord.orderStatus]
                          }`}
                        >
                          {ord.orderStatus}
                        </span>
                        <span
                          className={`px-2 py-0.5 rounded-full text-[11px] font-bold border ${
                            PAYMENT_STATUS_STYLES[ord.paymentStatus]
                          }`}
                        >
                          Pagamento: {ord.paymentStatus}
                        </span>
                      </div>
                      <p className="text-xs text-stone-500 mt-1">
                        Realizado em{' '}
                        {new Date(ord.createdAt).toLocaleString('pt-BR')} •{' '}
                        {ord.paymentMethod}
                      </p>
                    </div>
                    <div className="text-right">
                      <span className="text-xs text-stone-400 block">Total</span>
                      <span className="text-base font-extrabold text-brand-950">
                        {formatCurrencyBRL(ord.total)}
                      </span>
                    </div>
                  </div>

                  <div className="divide-y divide-stone-100">
                    {ord.items.map((item) => (
                      <div
                        key={item.id}
                        className="py-2.5 flex items-center justify-between gap-3 text-xs"
                      >
                        <div className="flex items-center gap-3 min-w-0">
                          <img
                            src={item.productImage}
                            alt={item.productName}
                            className="w-11 h-11 rounded-lg object-cover border border-stone-100 shrink-0"
                          />
                          <div className="min-w-0">
                            <p className="font-bold text-brand-950 truncate">
                              {item.productName}
                            </p>
                            <p className="text-stone-500">
                              {item.quantity}x {formatCurrencyBRL(item.unitPrice)}
                              {item.variationLabel
                                ? ` • ${item.variationLabel}`
                                : ''}
                            </p>
                          </div>
                        </div>
                        <span className="font-bold text-brand-950 shrink-0">
                          {formatCurrencyBRL(item.subtotal)}
                        </span>
                      </div>
                    ))}
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-stone-100 text-xs">
                    <div className="flex items-center gap-2 text-stone-600">
                      <Truck className="w-4 h-4 text-brand-900 shrink-0" />
                      <span>
                        {ord.deliveryType}
                        {ord.estimatedDeliveryDate
                          ? ` • Previsão: ${new Date(
                              ord.estimatedDeliveryDate
                            ).toLocaleDateString('pt-BR')}`
                          : ''}
                      </span>
                    </div>
                    <div className="flex flex-wrap items-center gap-2">
                      <Link
                        to={`/rastreio/${encodeURIComponent(ord.orderNumber)}`}
                        className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-cream-100 hover:bg-cream-200 text-brand-950 font-bold transition-colors"
                      >
                        <Truck className="w-3.5 h-3.5" />
                        Rastrear entrega
                      </Link>
                      <a
                        href={buildWhatsAppUrl(
                          STORE_CONFIG.whatsapp,
                          `Olá! Gostaria de informações sobre o meu pedido ${ord.orderNumber}.`
                        )}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-emerald-50 hover:bg-emerald-100 border border-emerald-200 text-emerald-800 font-bold transition-colors"
                      >
                        <MessageCircle className="w-3.5 h-3.5" />
                        Falar sobre este pedido
                      </a>
                    </div>
                  </div>
                </div>
              ))
            )}
          </div>
        );
      })()}
    </div>
  );
}
