import { useState, type FormEvent } from 'react';
import {
  ArrowLeft,
  FileText,
  MapPin,
  Phone,
  Save,
  User,
} from 'lucide-react';
import type {
  ContactPreference,
  Customer,
  CustomerAddress,
  CustomerStatus,
  CustomerTag,
  CustomerUpsertPayload,
  PersonType,
} from '../../../types/customer';
import { CUSTOMER_MODULE_CONFIG, TAG_COLOR_STYLES } from '../../../data/customerConfig';
import { AddressManager } from '../../common/AddressManager';
import { isValidEmail } from '../../../utils/formatters';
import { isValidDocumentFormat, isValidPhone } from '../../../utils/validators';
import { useToast } from '../../../contexts/ToastContext';

interface CustomerFormProps {
  initialCustomer?: Customer | null;
  tags: CustomerTag[];
  isSaving: boolean;
  onCancel: () => void;
  onSubmit: (payload: CustomerUpsertPayload) => Promise<void>;
}

export function CustomerForm({
  initialCustomer,
  tags,
  isSaving,
  onCancel,
  onSubmit,
}: CustomerFormProps) {
  const { showToast } = useToast();
  const isEditing = Boolean(initialCustomer);

  const [personType, setPersonType] = useState<PersonType>(
    initialCustomer?.personType ?? 'PF'
  );
  const [name, setName] = useState(initialCustomer?.name ?? '');
  const [tradeName, setTradeName] = useState(initialCustomer?.tradeName ?? '');
  const [document, setDocument] = useState(initialCustomer?.document ?? '');
  const [birthDate, setBirthDate] = useState(initialCustomer?.birthDate ?? '');
  const [stateRegistration, setStateRegistration] = useState(
    initialCustomer?.stateRegistration ?? ''
  );
  const [status, setStatus] = useState<CustomerStatus>(
    initialCustomer?.status ?? 'active'
  );

  const [phone, setPhone] = useState(initialCustomer?.phone ?? '');
  const [secondaryPhone, setSecondaryPhone] = useState(
    initialCustomer?.secondaryPhone ?? ''
  );
  const [whatsapp, setWhatsapp] = useState(initialCustomer?.whatsapp ?? '');
  const [email, setEmail] = useState(initialCustomer?.email ?? '');
  const [contactPreference, setContactPreference] = useState<ContactPreference>(
    initialCustomer?.contactPreference ?? 'WhatsApp'
  );

  const [addresses, setAddresses] = useState<CustomerAddress[]>(
    initialCustomer?.addresses ?? []
  );

  const [origin, setOrigin] = useState(
    initialCustomer?.origin ?? CUSTOMER_MODULE_CONFIG.origins[0]
  );
  const [purchasePreferences, setPurchasePreferences] = useState(
    initialCustomer?.purchasePreferences ?? ''
  );
  const [internalNotes, setInternalNotes] = useState(
    initialCustomer?.internalNotes ?? ''
  );
  const [marketingOptIn, setMarketingOptIn] = useState(
    initialCustomer?.privacy.marketingOptIn ?? true
  );
  const [tagIds, setTagIds] = useState<string[]>(
    initialCustomer?.tagIds ?? ['tag-new']
  );

  const [errors, setErrors] = useState<Record<string, string>>({});

  function validate(): boolean {
    const next: Record<string, string> = {};
    if (!name.trim()) {
      next.name =
        personType === 'PF'
          ? 'Informe o nome completo.'
          : 'Informe a razão social.';
    }
    if (!isValidEmail(email)) next.email = 'Informe um e-mail válido.';
    if (!isValidPhone(phone)) next.phone = 'Informe um telefone válido com DDD.';
    if (document && !isValidDocumentFormat(document, personType)) {
      next.document =
        personType === 'PF'
          ? 'CPF deve ter 11 dígitos.'
          : 'CNPJ deve ter 14 dígitos.';
    }
    setErrors(next);
    return Object.keys(next).length === 0;
  }

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    if (!validate()) {
      showToast('Revise os campos obrigatórios destacados.', 'error');
      return;
    }

    await onSubmit({
      personType,
      name,
      tradeName: personType === 'PJ' ? tradeName : undefined,
      document,
      birthDate: personType === 'PF' ? birthDate : undefined,
      stateRegistration: personType === 'PJ' ? stateRegistration : undefined,
      status,
      phone,
      secondaryPhone,
      whatsapp,
      email,
      contactPreference,
      addresses,
      origin,
      internalNotes,
      purchasePreferences,
      marketingOptIn,
      tagIds,
    });
  }

  return (
    <form onSubmit={handleSubmit} noValidate className="space-y-6 pb-8">
      {/* Barra superior */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-white rounded-2xl border border-stone-200/80 p-4 sm:p-5 shadow-xs">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={onCancel}
            className="p-2 rounded-xl border border-stone-200 hover:bg-stone-50 text-stone-700 cursor-pointer"
            aria-label="Voltar"
          >
            <ArrowLeft size={18} />
          </button>
          <div>
            <h1 className="text-xl sm:text-2xl font-extrabold text-brand-950">
              {isEditing
                ? `Editar Cliente: ${initialCustomer?.name}`
                : 'Cadastrar Novo Cliente'}
            </h1>
            <p className="text-xs text-stone-500">
              Dados demonstrativos preparados para sincronização futura com Laravel API.
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2.5 self-end sm:self-center">
          <button
            type="button"
            onClick={onCancel}
            className="px-4 py-2.5 rounded-xl border border-stone-200 bg-white text-xs font-semibold text-stone-700 cursor-pointer"
          >
            Cancelar
          </button>
          <button
            type="submit"
            disabled={isSaving}
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-brand-900 hover:bg-brand-800 text-white text-xs sm:text-sm font-bold cursor-pointer"
          >
            <Save size={16} />
            <span>{isEditing ? 'Salvar Alterações' : 'Cadastrar Cliente'}</span>
          </button>
        </div>
      </div>

      {/* 1. Dados Pessoais */}
      <section className="bg-white rounded-2xl border border-stone-200/80 p-5 sm:p-6 shadow-xs space-y-4">
        <div className="flex items-center gap-2 border-b border-stone-100 pb-3">
          <User size={18} className="text-brand-900" />
          <h2 className="text-base font-extrabold text-stone-900">1. Dados Pessoais</h2>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-12 gap-4">
          <div className="md:col-span-3">
            <label className="block text-xs font-bold text-stone-700 mb-1">
              Tipo de Pessoa
            </label>
            <select
              value={personType}
              onChange={(e) => setPersonType(e.target.value as PersonType)}
              className="w-full px-3.5 py-2.5 rounded-xl border border-stone-200 bg-white text-sm"
            >
              <option value="PF">Pessoa Física (PF)</option>
              <option value="PJ">Pessoa Jurídica (PJ)</option>
            </select>
          </div>

          <div className="md:col-span-6">
            <label className="block text-xs font-bold text-stone-700 mb-1">
              {personType === 'PF' ? 'Nome Completo *' : 'Razão Social *'}
            </label>
            <input
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              className={`w-full px-3.5 py-2.5 rounded-xl border text-sm ${
                errors.name ? 'border-rose-400 bg-rose-50/40' : 'border-stone-200'
              }`}
            />
            {errors.name && (
              <p className="text-[11px] text-rose-600 mt-1">{errors.name}</p>
            )}
          </div>

          <div className="md:col-span-3">
            <label className="block text-xs font-bold text-stone-700 mb-1">
              Status do Cadastro
            </label>
            <select
              value={status}
              onChange={(e) => setStatus(e.target.value as CustomerStatus)}
              className="w-full px-3.5 py-2.5 rounded-xl border border-stone-200 bg-white text-sm"
            >
              <option value="active">Ativo</option>
              <option value="inactive">Inativo</option>
            </select>
          </div>

          <div className="md:col-span-4">
            <label className="block text-xs font-bold text-stone-700 mb-1">
              {personType === 'PF' ? 'CPF (fictício/demo)' : 'CNPJ (fictício/demo)'}
            </label>
            <input
              type="text"
              value={document}
              onChange={(e) => setDocument(e.target.value)}
              placeholder={personType === 'PF' ? '000.000.000-00' : '00.000.000/0001-00'}
              className={`w-full px-3.5 py-2.5 rounded-xl border text-sm font-mono ${
                errors.document ? 'border-rose-400 bg-rose-50/40' : 'border-stone-200'
              }`}
            />
            {errors.document && (
              <p className="text-[11px] text-rose-600 mt-1">{errors.document}</p>
            )}
          </div>

          {personType === 'PF' ? (
            <div className="md:col-span-4">
              <label className="block text-xs font-bold text-stone-700 mb-1">
                Data de Nascimento (opcional)
              </label>
              <input
                type="date"
                value={birthDate}
                onChange={(e) => setBirthDate(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl border border-stone-200 text-sm"
              />
            </div>
          ) : (
            <>
              <div className="md:col-span-4">
                <label className="block text-xs font-bold text-stone-700 mb-1">
                  Nome Fantasia
                </label>
                <input
                  type="text"
                  value={tradeName}
                  onChange={(e) => setTradeName(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-stone-200 text-sm"
                />
              </div>
              <div className="md:col-span-4">
                <label className="block text-xs font-bold text-stone-700 mb-1">
                  Inscrição Estadual
                </label>
                <input
                  type="text"
                  value={stateRegistration}
                  onChange={(e) => setStateRegistration(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-stone-200 text-sm"
                />
              </div>
            </>
          )}
        </div>
      </section>

      {/* 2. Dados de Contato */}
      <section className="bg-white rounded-2xl border border-stone-200/80 p-5 sm:p-6 shadow-xs space-y-4">
        <div className="flex items-center gap-2 border-b border-stone-100 pb-3">
          <Phone size={18} className="text-brand-900" />
          <h2 className="text-base font-extrabold text-stone-900">2. Dados de Contato</h2>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-12 gap-4">
          <div className="md:col-span-3">
            <label className="block text-xs font-bold text-stone-700 mb-1">
              Telefone Principal *
            </label>
            <input
              type="text"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              placeholder="(11) 3333-4444"
              className={`w-full px-3.5 py-2.5 rounded-xl border text-sm ${
                errors.phone ? 'border-rose-400 bg-rose-50/40' : 'border-stone-200'
              }`}
            />
            {errors.phone && (
              <p className="text-[11px] text-rose-600 mt-1">{errors.phone}</p>
            )}
          </div>

          <div className="md:col-span-3">
            <label className="block text-xs font-bold text-stone-700 mb-1">
              Telefone Secundário
            </label>
            <input
              type="text"
              value={secondaryPhone}
              onChange={(e) => setSecondaryPhone(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-xl border border-stone-200 text-sm"
            />
          </div>

          <div className="md:col-span-3">
            <label className="block text-xs font-bold text-stone-700 mb-1">
              WhatsApp
            </label>
            <input
              type="text"
              value={whatsapp}
              onChange={(e) => setWhatsapp(e.target.value)}
              placeholder="(11) 9 9999-8888"
              className="w-full px-3.5 py-2.5 rounded-xl border border-stone-200 text-sm"
            />
          </div>

          <div className="md:col-span-3">
            <label className="block text-xs font-bold text-stone-700 mb-1">
              Preferência de Contato
            </label>
            <select
              value={contactPreference}
              onChange={(e) =>
                setContactPreference(e.target.value as ContactPreference)
              }
              className="w-full px-3.5 py-2.5 rounded-xl border border-stone-200 bg-white text-sm"
            >
              {CUSTOMER_MODULE_CONFIG.contactPreferences.map((pref) => (
                <option key={pref} value={pref}>
                  {pref}
                </option>
              ))}
            </select>
          </div>

          <div className="md:col-span-6">
            <label className="block text-xs font-bold text-stone-700 mb-1">
              E-mail *
            </label>
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="cliente@exemplo.com"
              className={`w-full px-3.5 py-2.5 rounded-xl border text-sm ${
                errors.email ? 'border-rose-400 bg-rose-50/40' : 'border-stone-200'
              }`}
            />
            {errors.email && (
              <p className="text-[11px] text-rose-600 mt-1">{errors.email}</p>
            )}
          </div>
        </div>
      </section>

      {/* 3. Endereços */}
      <section className="bg-white rounded-2xl border border-stone-200/80 p-5 sm:p-6 shadow-xs space-y-4">
        <div className="flex items-center gap-2 border-b border-stone-100 pb-3">
          <MapPin size={18} className="text-brand-900" />
          <h2 className="text-base font-extrabold text-stone-900">
            3. Endereços (Principal, Cobrança e Entrega)
          </h2>
        </div>

        <AddressManager addresses={addresses} onChange={setAddresses} />
      </section>

      {/* 4. Informações Complementares */}
      <section className="bg-white rounded-2xl border border-stone-200/80 p-5 sm:p-6 shadow-xs space-y-4">
        <div className="flex items-center gap-2 border-b border-stone-100 pb-3">
          <FileText size={18} className="text-brand-900" />
          <h2 className="text-base font-extrabold text-stone-900">
            4. Informações Complementares e Classificação
          </h2>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-12 gap-4">
          <div className="md:col-span-4">
            <label className="block text-xs font-bold text-stone-700 mb-1">
              Origem do Cliente
            </label>
            <select
              value={origin}
              onChange={(e) => setOrigin(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-xl border border-stone-200 bg-white text-sm"
            >
              {CUSTOMER_MODULE_CONFIG.origins.map((orig) => (
                <option key={orig} value={orig}>
                  {orig}
                </option>
              ))}
            </select>
          </div>

          <div className="md:col-span-8">
            <label className="block text-xs font-bold text-stone-700 mb-1">
              Preferências de Compra
            </label>
            <input
              type="text"
              value={purchasePreferences}
              onChange={(e) => setPurchasePreferences(e.target.value)}
              placeholder="Estilos, horários preferenciais, categorias de interesse..."
              className="w-full px-3.5 py-2.5 rounded-xl border border-stone-200 text-sm"
            />
          </div>

          <div className="md:col-span-12">
            <label className="block text-xs font-bold text-stone-700 mb-1">
              Observações Internas
            </label>
            <textarea
              rows={2}
              value={internalNotes}
              onChange={(e) => setInternalNotes(e.target.value)}
              className="w-full px-3.5 py-2 rounded-xl border border-stone-200 text-sm"
            />
          </div>
        </div>

        <div>
          <span className="block text-xs font-bold text-stone-700 mb-2">Etiquetas</span>
          <div className="flex flex-wrap gap-2">
            {tags.map((tag) => {
              const selected = tagIds.includes(tag.id);
              return (
                <button
                  key={tag.id}
                  type="button"
                  onClick={() =>
                    setTagIds((prev) =>
                      prev.includes(tag.id)
                        ? prev.filter((id) => id !== tag.id)
                        : [...prev, tag.id]
                    )
                  }
                  className={`px-3 py-1 rounded-full text-xs font-bold border transition-all cursor-pointer ${
                    selected
                      ? TAG_COLOR_STYLES[tag.color].badgeClass + ' ring-2 ring-brand-900/25'
                      : 'bg-white text-stone-500 border-stone-200'
                  }`}
                >
                  {tag.name}
                </button>
              );
            })}
          </div>
        </div>

        <label className="inline-flex items-center gap-2 text-xs font-semibold text-stone-700 cursor-pointer pt-1">
          <input
            type="checkbox"
            checked={marketingOptIn}
            onChange={(e) => setMarketingOptIn(e.target.checked)}
            className="rounded border-stone-300 text-brand-900"
          />
          <span>Autoriza receber comunicações promocionais e novidades (LGPD)</span>
        </label>
      </section>
    </form>
  );
}
