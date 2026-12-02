import { useState, type FormEvent } from 'react';
import { ArrowLeft, Briefcase, Building2, Phone, Save } from 'lucide-react';
import { SUPPLIER_SEGMENTS } from '../../../data/suppliersSeed';
import type {
  Supplier,
  SupplierStatus,
  SupplierUpsertPayload,
} from '../../../types/supplier';
import { useToast } from '../../../contexts/ToastContext';
import { isValidEmail } from '../../../utils/formatters';

interface SupplierFormProps {
  initialSupplier?: Supplier | null;
  isSaving: boolean;
  onCancel: () => void;
  onSubmit: (payload: SupplierUpsertPayload) => Promise<void>;
}

export function SupplierForm({
  initialSupplier,
  isSaving,
  onCancel,
  onSubmit,
}: SupplierFormProps) {
  const { showToast } = useToast();
  const isEditing = Boolean(initialSupplier);

  const [companyName, setCompanyName] = useState(initialSupplier?.companyName ?? '');
  const [tradeName, setTradeName] = useState(initialSupplier?.tradeName ?? '');
  const [cnpj, setCnpj] = useState(initialSupplier?.cnpj ?? '');
  const [stateRegistration, setStateRegistration] = useState(
    initialSupplier?.stateRegistration ?? ''
  );
  const [segment, setSegment] = useState(
    initialSupplier?.segment ?? SUPPLIER_SEGMENTS[0]
  );
  const [status, setStatus] = useState<SupplierStatus>(
    initialSupplier?.status ?? 'active'
  );

  const [contactName, setContactName] = useState(initialSupplier?.contactName ?? '');
  const [phone, setPhone] = useState(initialSupplier?.phone ?? '');
  const [whatsapp, setWhatsapp] = useState(initialSupplier?.whatsapp ?? '');
  const [email, setEmail] = useState(initialSupplier?.email ?? '');
  const [website, setWebsite] = useState(initialSupplier?.website ?? '');
  const [zipCode, setZipCode] = useState(initialSupplier?.zipCode ?? '');
  const [address, setAddress] = useState(initialSupplier?.address ?? '');
  const [city, setCity] = useState(initialSupplier?.city ?? '');
  const [state, setState] = useState(initialSupplier?.state ?? '');

  const [avgDeliveryDays, setAvgDeliveryDays] = useState(
    initialSupplier ? String(initialSupplier.avgDeliveryDays) : '12'
  );
  const [paymentConditions, setPaymentConditions] = useState(
    initialSupplier?.paymentConditions ?? 'Boleto faturado ou Pix'
  );
  const [minOrderValue, setMinOrderValue] = useState(
    initialSupplier ? String(initialSupplier.minOrderValue) : '2000'
  );
  const [paymentTerm, setPaymentTerm] = useState(
    initialSupplier?.paymentTerm ?? '30 dias'
  );
  const [commercialNotes, setCommercialNotes] = useState(
    initialSupplier?.commercialNotes ?? ''
  );

  const [errors, setErrors] = useState<Record<string, string>>({});

  function validate(): boolean {
    const next: Record<string, string> = {};
    if (!companyName.trim()) next.companyName = 'Informe o nome da empresa.';
    if (!tradeName.trim()) next.tradeName = 'Informe o nome fantasia.';
    if (cnpj.replace(/\D/g, '').length < 14) {
      next.cnpj = 'Informe um CNPJ válido com 14 dígitos.';
    }
    if (!segment.trim()) next.segment = 'Informe o segmento de atuação.';
    if (!contactName.trim()) next.contactName = 'Informe o vendedor ou responsável.';
    if (!phone.trim()) next.phone = 'Informe o telefone de contato.';
    if (!isValidEmail(email)) next.email = 'Informe um e-mail válido.';
    if (!city.trim()) next.city = 'Informe a cidade.';
    if (state.trim().length !== 2) next.state = 'UF com 2 letras.';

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
      companyName,
      tradeName,
      cnpj,
      stateRegistration,
      segment,
      status,
      contactName,
      phone,
      whatsapp,
      email,
      website,
      address,
      zipCode,
      city,
      state,
      avgDeliveryDays: Math.max(1, Number(avgDeliveryDays) || 1),
      paymentConditions,
      minOrderValue: Math.max(0, Number(minOrderValue) || 0),
      paymentTerm,
      commercialNotes,
    });
  }

  return (
    <form onSubmit={handleSubmit} noValidate className="space-y-6 pb-8">
      {/* Cabeçalho */}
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
                ? `Editar Fornecedor: ${initialSupplier?.tradeName}`
                : 'Cadastrar Novo Fornecedor'}
            </h1>
            <p className="text-xs text-stone-500">
              Informe dados cadastrais, contatos e condições comerciais do parceiro.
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
            <span>{isEditing ? 'Salvar Alterações' : 'Cadastrar Fornecedor'}</span>
          </button>
        </div>
      </div>

      {/* 1. Dados da Empresa */}
      <section className="bg-white rounded-2xl border border-stone-200/80 p-5 sm:p-6 shadow-xs space-y-4">
        <div className="flex items-center gap-2 border-b border-stone-100 pb-3">
          <Building2 size={18} className="text-brand-900" />
          <h2 className="text-base font-extrabold text-stone-900">1. Dados da Empresa</h2>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-12 gap-4">
          <div className="md:col-span-6">
            <label className="block text-xs font-bold text-stone-700 mb-1">
              Nome da Empresa (Razão Social) *
            </label>
            <input
              type="text"
              value={companyName}
              onChange={(e) => setCompanyName(e.target.value)}
              placeholder="Ex.: Indústria de Móveis Exemplo Ltda"
              className={`w-full px-3.5 py-2.5 rounded-xl border text-sm ${
                errors.companyName ? 'border-rose-400 bg-rose-50/40' : 'border-stone-200'
              }`}
            />
            {errors.companyName && (
              <p className="text-[11px] text-rose-600 mt-1">{errors.companyName}</p>
            )}
          </div>

          <div className="md:col-span-6">
            <label className="block text-xs font-bold text-stone-700 mb-1">
              Nome Fantasia *
            </label>
            <input
              type="text"
              value={tradeName}
              onChange={(e) => setTradeName(e.target.value)}
              placeholder="Ex.: Móveis Exemplo"
              className={`w-full px-3.5 py-2.5 rounded-xl border text-sm ${
                errors.tradeName ? 'border-rose-400 bg-rose-50/40' : 'border-stone-200'
              }`}
            />
            {errors.tradeName && (
              <p className="text-[11px] text-rose-600 mt-1">{errors.tradeName}</p>
            )}
          </div>

          <div className="md:col-span-3">
            <label className="block text-xs font-bold text-stone-700 mb-1">CNPJ *</label>
            <input
              type="text"
              value={cnpj}
              onChange={(e) => setCnpj(e.target.value)}
              placeholder="00.000.000/0001-00"
              className={`w-full px-3.5 py-2.5 rounded-xl border text-sm font-mono ${
                errors.cnpj ? 'border-rose-400 bg-rose-50/40' : 'border-stone-200'
              }`}
            />
            {errors.cnpj && (
              <p className="text-[11px] text-rose-600 mt-1">{errors.cnpj}</p>
            )}
          </div>

          <div className="md:col-span-3">
            <label className="block text-xs font-bold text-stone-700 mb-1">
              Inscrição Estadual
            </label>
            <input
              type="text"
              value={stateRegistration}
              onChange={(e) => setStateRegistration(e.target.value)}
              placeholder="Isento ou número IE"
              className="w-full px-3.5 py-2.5 rounded-xl border border-stone-200 text-sm"
            />
          </div>

          <div className="md:col-span-4">
            <label className="block text-xs font-bold text-stone-700 mb-1">
              Segmento de Atuação *
            </label>
            <input
              type="text"
              list="supplier-segments"
              value={segment}
              onChange={(e) => setSegment(e.target.value)}
              className={`w-full px-3.5 py-2.5 rounded-xl border text-sm ${
                errors.segment ? 'border-rose-400 bg-rose-50/40' : 'border-stone-200'
              }`}
            />
            <datalist id="supplier-segments">
              {SUPPLIER_SEGMENTS.map((s) => (
                <option key={s} value={s} />
              ))}
            </datalist>
          </div>

          <div className="md:col-span-2">
            <label className="block text-xs font-bold text-stone-700 mb-1">Status</label>
            <select
              value={status}
              onChange={(e) => setStatus(e.target.value as SupplierStatus)}
              className="w-full px-3 py-2.5 rounded-xl border border-stone-200 bg-white text-sm"
            >
              <option value="active">Ativo</option>
              <option value="inactive">Inativo</option>
            </select>
          </div>
        </div>
      </section>

      {/* 2. Contato */}
      <section className="bg-white rounded-2xl border border-stone-200/80 p-5 sm:p-6 shadow-xs space-y-4">
        <div className="flex items-center gap-2 border-b border-stone-100 pb-3">
          <Phone size={18} className="text-brand-900" />
          <h2 className="text-base font-extrabold text-stone-900">2. Contato e Endereço</h2>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-12 gap-4">
          <div className="md:col-span-4">
            <label className="block text-xs font-bold text-stone-700 mb-1">
              Vendedor ou Responsável *
            </label>
            <input
              type="text"
              value={contactName}
              onChange={(e) => setContactName(e.target.value)}
              placeholder="Nome completo"
              className={`w-full px-3.5 py-2.5 rounded-xl border text-sm ${
                errors.contactName ? 'border-rose-400 bg-rose-50/40' : 'border-stone-200'
              }`}
            />
            {errors.contactName && (
              <p className="text-[11px] text-rose-600 mt-1">{errors.contactName}</p>
            )}
          </div>

          <div className="md:col-span-4">
            <label className="block text-xs font-bold text-stone-700 mb-1">
              Telefone *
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

          <div className="md:col-span-4">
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

          <div className="md:col-span-6">
            <label className="block text-xs font-bold text-stone-700 mb-1">
              E-mail *
            </label>
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="comercial@fornecedor.com.br"
              className={`w-full px-3.5 py-2.5 rounded-xl border text-sm ${
                errors.email ? 'border-rose-400 bg-rose-50/40' : 'border-stone-200'
              }`}
            />
            {errors.email && (
              <p className="text-[11px] text-rose-600 mt-1">{errors.email}</p>
            )}
          </div>

          <div className="md:col-span-6">
            <label className="block text-xs font-bold text-stone-700 mb-1">Site</label>
            <input
              type="url"
              value={website}
              onChange={(e) => setWebsite(e.target.value)}
              placeholder="https://www.fornecedor.com.br"
              className="w-full px-3.5 py-2.5 rounded-xl border border-stone-200 text-sm"
            />
          </div>

          <div className="md:col-span-2">
            <label className="block text-xs font-bold text-stone-700 mb-1">CEP</label>
            <input
              type="text"
              value={zipCode}
              onChange={(e) => setZipCode(e.target.value)}
              placeholder="00000-000"
              className="w-full px-3.5 py-2.5 rounded-xl border border-stone-200 text-sm"
            />
          </div>

          <div className="md:col-span-6">
            <label className="block text-xs font-bold text-stone-700 mb-1">
              Endereço Completo
            </label>
            <input
              type="text"
              value={address}
              onChange={(e) => setAddress(e.target.value)}
              placeholder="Rua, número, bairro"
              className="w-full px-3.5 py-2.5 rounded-xl border border-stone-200 text-sm"
            />
          </div>

          <div className="md:col-span-3">
            <label className="block text-xs font-bold text-stone-700 mb-1">
              Cidade *
            </label>
            <input
              type="text"
              value={city}
              onChange={(e) => setCity(e.target.value)}
              className={`w-full px-3.5 py-2.5 rounded-xl border text-sm ${
                errors.city ? 'border-rose-400 bg-rose-50/40' : 'border-stone-200'
              }`}
            />
            {errors.city && (
              <p className="text-[11px] text-rose-600 mt-1">{errors.city}</p>
            )}
          </div>

          <div className="md:col-span-1">
            <label className="block text-xs font-bold text-stone-700 mb-1">UF *</label>
            <input
              type="text"
              maxLength={2}
              value={state}
              onChange={(e) => setState(e.target.value.toUpperCase())}
              placeholder="SP"
              className={`w-full px-3 py-2.5 rounded-xl border text-sm uppercase ${
                errors.state ? 'border-rose-400 bg-rose-50/40' : 'border-stone-200'
              }`}
            />
            {errors.state && (
              <p className="text-[11px] text-rose-600 mt-1">{errors.state}</p>
            )}
          </div>
        </div>
      </section>

      {/* 3. Informações Comerciais */}
      <section className="bg-white rounded-2xl border border-stone-200/80 p-5 sm:p-6 shadow-xs space-y-4">
        <div className="flex items-center gap-2 border-b border-stone-100 pb-3">
          <Briefcase size={18} className="text-brand-900" />
          <h2 className="text-base font-extrabold text-stone-900">
            3. Informações Comerciais
          </h2>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-12 gap-4">
          <div className="md:col-span-3">
            <label className="block text-xs font-bold text-stone-700 mb-1">
              Prazo Médio Entrega (dias)
            </label>
            <input
              type="number"
              min="1"
              value={avgDeliveryDays}
              onChange={(e) => setAvgDeliveryDays(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-xl border border-stone-200 text-sm"
            />
          </div>

          <div className="md:col-span-3">
            <label className="block text-xs font-bold text-stone-700 mb-1">
              Pedido Mínimo (R$)
            </label>
            <input
              type="number"
              step="0.01"
              min="0"
              value={minOrderValue}
              onChange={(e) => setMinOrderValue(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-xl border border-stone-200 text-sm"
            />
          </div>

          <div className="md:col-span-3">
            <label className="block text-xs font-bold text-stone-700 mb-1">
              Prazo de Pagamento
            </label>
            <input
              type="text"
              value={paymentTerm}
              onChange={(e) => setPaymentTerm(e.target.value)}
              placeholder="30 / 60 dias"
              className="w-full px-3.5 py-2.5 rounded-xl border border-stone-200 text-sm"
            />
          </div>

          <div className="md:col-span-3">
            <label className="block text-xs font-bold text-stone-700 mb-1">
              Condições de Pagamento
            </label>
            <input
              type="text"
              value={paymentConditions}
              onChange={(e) => setPaymentConditions(e.target.value)}
              placeholder="Boleto, Pix, etc."
              className="w-full px-3.5 py-2.5 rounded-xl border border-stone-200 text-sm"
            />
          </div>

          <div className="md:col-span-12">
            <label className="block text-xs font-bold text-stone-700 mb-1">
              Observações Comerciais
            </label>
            <textarea
              rows={2}
              value={commercialNotes}
              onChange={(e) => setCommercialNotes(e.target.value)}
              placeholder="Política de frete FOB/CIF, garantias de fábrica, descontos por volume..."
              className="w-full px-3.5 py-2 rounded-xl border border-stone-200 text-sm"
            />
          </div>
        </div>
      </section>
    </form>
  );
}
