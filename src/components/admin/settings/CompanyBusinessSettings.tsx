import { useEffect, useState, type FormEvent } from 'react';
import {
  AlertCircle,
  Building2,
  Eye,
  Save,
  ShieldCheck,
  Store,
} from 'lucide-react';
import { BUSINESS_SEGMENT_OPTIONS } from '../../../data/settingsSeed';
import { useAdminAuthentication } from '../../../contexts/AuthSecurityContext';
import { useToast } from '../../../contexts/ToastContext';
import {
  usePlatformSettingsQuery,
  useSettingsMutationHelper,
} from '../../../hooks/useSettings';
import {
  ConfigurationService,
  isValidCnpjFormat,
  isValidZipCodeFormat,
} from '../../../services/configurationService';
import type {
  BusinessCommercialSettings,
  CompanyProfileSettings,
} from '../../../types/settings';

interface CompanyBusinessSettingsProps {
  mode: 'company' | 'business';
}

export function CompanyBusinessSettings({ mode }: CompanyBusinessSettingsProps) {
  const { currentUser } = useAdminAuthentication();
  const { showToast } = useToast();
  const mut = useSettingsMutationHelper();
  const { data: settings } = usePlatformSettingsQuery();

  const [companyForm, setCompanyForm] = useState<CompanyProfileSettings | null>(null);
  const [businessForm, setBusinessForm] = useState<BusinessCommercialSettings | null>(null);
  const [validationError, setValidationError] = useState('');

  useEffect(() => {
    if (settings) {
      setCompanyForm(settings.company);
      setBusinessForm(settings.business);
    }
  }, [settings]);

  const actorName = currentUser?.fullName ?? 'Ana Paula Silva (Demo)';

  const handleSaveCompany = (e: FormEvent) => {
    e.preventDefault();
    if (!companyForm) return;
    if (!companyForm.legalName.trim() || !companyForm.tradeName.trim()) {
      setValidationError('Razão social e Nome fantasia são obrigatórios.');
      return;
    }
    if (!isValidCnpjFormat(companyForm.cnpj)) {
      setValidationError('Informe o CNPJ com 14 dígitos numéricos.');
      return;
    }
    if (!isValidZipCodeFormat(companyForm.zipCode)) {
      setValidationError('Informe o CEP com 8 dígitos numéricos.');
      return;
    }
    setValidationError('');
    mut.mutate(
      () =>
        ConfigurationService.updateSection(
          'company',
          companyForm,
          actorName,
          `Dados da empresa "${companyForm.tradeName}" atualizados.`,
          true
        ),
      {
        onSuccess: () => {
          showToast('Dados empresariais salvos e sincronizados com a loja.', 'success');
        },
      }
    );
  };

  const handleSaveBusiness = (e: FormEvent) => {
    e.preventDefault();
    if (!businessForm) return;
    if (!businessForm.storeName.trim() || !businessForm.serviceEmail.trim()) {
      setValidationError('Nome da loja e E-mail de atendimento são obrigatórios.');
      return;
    }
    setValidationError('');
    mut.mutate(
      () =>
        ConfigurationService.updateSection(
          'business',
          businessForm,
          actorName,
          `Informações comerciais da loja "${businessForm.storeName}" atualizadas.`,
          false
        ),
      {
        onSuccess: () => {
          showToast(
            'Dados comerciais salvos e centralizados para Home, rodapé e páginas institucionais.',
            'success'
          );
        },
      }
    );
  };

  if (mode === 'company') {
    if (!companyForm) return null;
    return (
      <form onSubmit={handleSaveCompany} className="space-y-6">
        <div className="rounded-2xl border border-amber-200 bg-amber-50/80 p-4 text-xs text-amber-950 flex items-start gap-2.5">
          <ShieldCheck size={17} className="shrink-0 mt-0.5 text-amber-700" />
          <div>
            <strong>Documentos Empresariais Demonstrativos:</strong> Os valores iniciais são
            apenas placeholders de teste, sem vínculo com registros oficiais reais. A validação
            definitiva de CNPJ, Inscrição Estadual e Inscrição Municipal ocorrerá na{' '}
            <strong>Laravel API + MySQL 8.4</strong>.
          </div>
        </div>

        {validationError && (
          <div className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-xs text-rose-800 flex items-center gap-2">
            <AlertCircle size={15} /> {validationError}
          </div>
        )}

        <div className="grid grid-cols-1 xl:grid-cols-3 gap-6">
          <div className="xl:col-span-2 bg-white rounded-2xl border border-stone-200 p-5 shadow-xs space-y-5">
            <div className="flex items-center justify-between border-b border-stone-100 pb-3">
              <div className="flex items-center gap-2">
                <Building2 size={17} className="text-brand-800" />
                <h3 className="text-sm font-bold text-stone-900">
                  Identificação Jurídica e Endereço da Empresa
                </h3>
              </div>
              <button
                type="submit"
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-brand-900 text-white text-xs font-semibold hover:bg-brand-800 cursor-pointer"
              >
                <Save size={14} /> Salvar Dados da Empresa
              </button>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
              <label className="space-y-1 md:col-span-2">
                <span className="font-semibold text-stone-700">Razão Social *</span>
                <input
                  type="text"
                  required
                  value={companyForm.legalName}
                  onChange={(e) =>
                    setCompanyForm({ ...companyForm, legalName: e.target.value })
                  }
                  className="w-full px-3 py-2 rounded-xl border border-stone-200"
                />
              </label>

              <label className="space-y-1">
                <span className="font-semibold text-stone-700">Nome Fantasia *</span>
                <input
                  type="text"
                  required
                  value={companyForm.tradeName}
                  onChange={(e) =>
                    setCompanyForm({ ...companyForm, tradeName: e.target.value })
                  }
                  className="w-full px-3 py-2 rounded-xl border border-stone-200"
                />
              </label>

              <label className="space-y-1">
                <span className="font-semibold text-stone-700">Nome Comercial</span>
                <input
                  type="text"
                  value={companyForm.commercialName}
                  onChange={(e) =>
                    setCompanyForm({ ...companyForm, commercialName: e.target.value })
                  }
                  className="w-full px-3 py-2 rounded-xl border border-stone-200"
                />
              </label>

              <label className="space-y-1">
                <span className="font-semibold text-stone-700">CNPJ (Demonstrativo) *</span>
                <input
                  type="text"
                  required
                  value={companyForm.cnpj}
                  onChange={(e) => setCompanyForm({ ...companyForm, cnpj: e.target.value })}
                  placeholder="00.000.000/0001-00"
                  className="w-full px-3 py-2 rounded-xl border border-stone-200 font-mono"
                />
              </label>

              <label className="space-y-1">
                <span className="font-semibold text-stone-700">Inscrição Estadual</span>
                <input
                  type="text"
                  value={companyForm.stateRegistration}
                  onChange={(e) =>
                    setCompanyForm({ ...companyForm, stateRegistration: e.target.value })
                  }
                  className="w-full px-3 py-2 rounded-xl border border-stone-200"
                />
              </label>

              <label className="space-y-1">
                <span className="font-semibold text-stone-700">Inscrição Municipal</span>
                <input
                  type="text"
                  value={companyForm.municipalRegistration}
                  onChange={(e) =>
                    setCompanyForm({ ...companyForm, municipalRegistration: e.target.value })
                  }
                  className="w-full px-3 py-2 rounded-xl border border-stone-200"
                />
              </label>

              <label className="space-y-1">
                <span className="font-semibold text-stone-700">URL / Caminho do Logotipo</span>
                <input
                  type="text"
                  value={companyForm.logoUrl}
                  onChange={(e) =>
                    setCompanyForm({ ...companyForm, logoUrl: e.target.value })
                  }
                  className="w-full px-3 py-2 rounded-xl border border-stone-200"
                />
              </label>

              <label className="space-y-1">
                <span className="font-semibold text-stone-700">Telefone</span>
                <input
                  type="text"
                  value={companyForm.phone}
                  onChange={(e) => setCompanyForm({ ...companyForm, phone: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl border border-stone-200"
                />
              </label>

              <label className="space-y-1">
                <span className="font-semibold text-stone-700">WhatsApp</span>
                <input
                  type="text"
                  value={companyForm.whatsapp}
                  onChange={(e) =>
                    setCompanyForm({ ...companyForm, whatsapp: e.target.value })
                  }
                  className="w-full px-3 py-2 rounded-xl border border-stone-200"
                />
              </label>

              <label className="space-y-1">
                <span className="font-semibold text-stone-700">E-mail Comercial</span>
                <input
                  type="email"
                  value={companyForm.commercialEmail}
                  onChange={(e) =>
                    setCompanyForm({ ...companyForm, commercialEmail: e.target.value })
                  }
                  className="w-full px-3 py-2 rounded-xl border border-stone-200"
                />
              </label>

              <label className="space-y-1">
                <span className="font-semibold text-stone-700">E-mail Financeiro</span>
                <input
                  type="email"
                  value={companyForm.financialEmail}
                  onChange={(e) =>
                    setCompanyForm({ ...companyForm, financialEmail: e.target.value })
                  }
                  className="w-full px-3 py-2 rounded-xl border border-stone-200"
                />
              </label>

              <label className="space-y-1 md:col-span-2">
                <span className="font-semibold text-stone-700">Logradouro / Endereço</span>
                <input
                  type="text"
                  value={companyForm.street}
                  onChange={(e) => setCompanyForm({ ...companyForm, street: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl border border-stone-200"
                />
              </label>

              <label className="space-y-1">
                <span className="font-semibold text-stone-700">Número</span>
                <input
                  type="text"
                  value={companyForm.number}
                  onChange={(e) => setCompanyForm({ ...companyForm, number: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl border border-stone-200"
                />
              </label>

              <label className="space-y-1">
                <span className="font-semibold text-stone-700">Complemento</span>
                <input
                  type="text"
                  value={companyForm.complement}
                  onChange={(e) =>
                    setCompanyForm({ ...companyForm, complement: e.target.value })
                  }
                  className="w-full px-3 py-2 rounded-xl border border-stone-200"
                />
              </label>

              <label className="space-y-1">
                <span className="font-semibold text-stone-700">Bairro</span>
                <input
                  type="text"
                  value={companyForm.neighborhood}
                  onChange={(e) =>
                    setCompanyForm({ ...companyForm, neighborhood: e.target.value })
                  }
                  className="w-full px-3 py-2 rounded-xl border border-stone-200"
                />
              </label>

              <label className="space-y-1">
                <span className="font-semibold text-stone-700">Cidade</span>
                <input
                  type="text"
                  value={companyForm.city}
                  onChange={(e) => setCompanyForm({ ...companyForm, city: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl border border-stone-200"
                />
              </label>

              <label className="space-y-1">
                <span className="font-semibold text-stone-700">Estado (UF)</span>
                <input
                  type="text"
                  maxLength={2}
                  value={companyForm.state}
                  onChange={(e) =>
                    setCompanyForm({ ...companyForm, state: e.target.value.toUpperCase() })
                  }
                  className="w-full px-3 py-2 rounded-xl border border-stone-200"
                />
              </label>

              <label className="space-y-1">
                <span className="font-semibold text-stone-700">CEP *</span>
                <input
                  type="text"
                  required
                  value={companyForm.zipCode}
                  onChange={(e) =>
                    setCompanyForm({ ...companyForm, zipCode: e.target.value })
                  }
                  className="w-full px-3 py-2 rounded-xl border border-stone-200"
                />
              </label>

              <label className="space-y-1">
                <span className="font-semibold text-stone-700">País</span>
                <input
                  type="text"
                  value={companyForm.country}
                  onChange={(e) =>
                    setCompanyForm({ ...companyForm, country: e.target.value })
                  }
                  className="w-full px-3 py-2 rounded-xl border border-stone-200"
                />
              </label>
            </div>
          </div>

          {/* Cartão de Visualização Institucional */}
          <div className="bg-white rounded-2xl border border-stone-200 p-5 shadow-xs space-y-4 h-fit">
            <div className="flex items-center gap-2 text-xs font-bold text-stone-900">
              <Eye size={15} className="text-brand-800" />
              Pré-visualização do Cartão Empresarial
            </div>
            <div className="p-4 rounded-xl bg-stone-50 border border-stone-200 space-y-2 text-xs">
              <p className="font-serif font-bold text-base text-brand-950">
                {companyForm.commercialName || companyForm.tradeName}
              </p>
              <p className="text-stone-600">{companyForm.legalName}</p>
              <p className="font-mono text-[11px] text-stone-500">CNPJ: {companyForm.cnpj}</p>
              <p className="text-[11px] text-stone-600">
                {companyForm.street}, {companyForm.number}
                {companyForm.complement ? ` — ${companyForm.complement}` : ''}
                <br />
                {companyForm.neighborhood} — {companyForm.city}/{companyForm.state} • CEP{' '}
                {companyForm.zipCode}
              </p>
              <p className="text-[11px] text-stone-600 pt-1">
                Comercial: {companyForm.commercialEmail}
                <br />
                Financeiro: {companyForm.financialEmail}
              </p>
            </div>
            <p className="text-[11px] text-stone-500 leading-relaxed">
              {companyForm.backendDocumentValidationNote}
            </p>
          </div>
        </div>
      </form>
    );
  }

  // mode === 'business'
  if (!businessForm) return null;

  return (
    <form onSubmit={handleSaveBusiness} className="space-y-6">
      <div className="rounded-2xl border border-emerald-200 bg-emerald-50/70 p-4 text-xs text-emerald-950 flex items-start gap-2.5">
        <Store size={17} className="shrink-0 mt-0.5 text-brand-800" />
        <div>
          <strong>Fonte Única para Comércio Multi-segmento:</strong> Os dados comerciais salvos
          aqui abastecem automaticamente o cabeçalho, rodapé, widget de WhatsApp e páginas
          institucionais sem duplicação — permitindo adaptar a plataforma para outros segmentos
          (ex.: comercialização futura via Hotmart).
        </div>
      </div>

      {validationError && (
        <div className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-xs text-rose-800 flex items-center gap-2">
          <AlertCircle size={15} /> {validationError}
        </div>
      )}

      <div className="bg-white rounded-2xl border border-stone-200 p-5 shadow-xs space-y-5">
        <div className="flex items-center justify-between border-b border-stone-100 pb-3">
          <h3 className="text-sm font-bold text-stone-900">
            Identidade Comercial, Atendimento e Redes Sociais
          </h3>
          <button
            type="submit"
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-brand-900 text-white text-xs font-semibold hover:bg-brand-800 cursor-pointer"
          >
            <Save size={14} /> Salvar Dados Comerciais
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
          <label className="space-y-1">
            <span className="font-semibold text-stone-700">Nome Público da Loja *</span>
            <input
              type="text"
              required
              value={businessForm.storeName}
              onChange={(e) =>
                setBusinessForm({ ...businessForm, storeName: e.target.value })
              }
              className="w-full px-3 py-2 rounded-xl border border-stone-200"
            />
          </label>

          <label className="space-y-1">
            <span className="font-semibold text-stone-700">Segmento de Atuação</span>
            <select
              value={businessForm.businessSegment}
              onChange={(e) =>
                setBusinessForm({ ...businessForm, businessSegment: e.target.value })
              }
              className="w-full px-3 py-2 rounded-xl border border-stone-200 bg-white"
            >
              {BUSINESS_SEGMENT_OPTIONS.map((seg) => (
                <option key={seg} value={seg}>
                  {seg}
                </option>
              ))}
            </select>
          </label>

          <label className="space-y-1 md:col-span-2">
            <span className="font-semibold text-stone-700">Slogan</span>
            <input
              type="text"
              value={businessForm.slogan}
              onChange={(e) => setBusinessForm({ ...businessForm, slogan: e.target.value })}
              className="w-full px-3 py-2 rounded-xl border border-stone-200"
            />
          </label>

          <label className="space-y-1 md:col-span-2">
            <span className="font-semibold text-stone-700">Descrição Comercial</span>
            <textarea
              rows={2}
              value={businessForm.commercialDescription}
              onChange={(e) =>
                setBusinessForm({ ...businessForm, commercialDescription: e.target.value })
              }
              className="w-full px-3 py-2 rounded-xl border border-stone-200"
            />
          </label>

          <label className="space-y-1 md:col-span-2">
            <span className="font-semibold text-stone-700">Horário de Atendimento</span>
            <input
              type="text"
              value={businessForm.serviceHours}
              onChange={(e) =>
                setBusinessForm({ ...businessForm, serviceHours: e.target.value })
              }
              className="w-full px-3 py-2 rounded-xl border border-stone-200"
            />
          </label>

          <label className="space-y-1">
            <span className="font-semibold text-stone-700">Telefone de Atendimento</span>
            <input
              type="text"
              value={businessForm.servicePhone}
              onChange={(e) =>
                setBusinessForm({ ...businessForm, servicePhone: e.target.value })
              }
              className="w-full px-3 py-2 rounded-xl border border-stone-200"
            />
          </label>

          <label className="space-y-1">
            <span className="font-semibold text-stone-700">WhatsApp Comercial</span>
            <input
              type="text"
              value={businessForm.commercialWhatsapp}
              onChange={(e) =>
                setBusinessForm({ ...businessForm, commercialWhatsapp: e.target.value })
              }
              className="w-full px-3 py-2 rounded-xl border border-stone-200"
            />
          </label>

          <label className="space-y-1">
            <span className="font-semibold text-stone-700">E-mail de Atendimento *</span>
            <input
              type="email"
              required
              value={businessForm.serviceEmail}
              onChange={(e) =>
                setBusinessForm({ ...businessForm, serviceEmail: e.target.value })
              }
              className="w-full px-3 py-2 rounded-xl border border-stone-200"
            />
          </label>

          <label className="space-y-1">
            <span className="font-semibold text-stone-700">Endereço de Atendimento</span>
            <input
              type="text"
              value={businessForm.serviceAddress}
              onChange={(e) =>
                setBusinessForm({ ...businessForm, serviceAddress: e.target.value })
              }
              className="w-full px-3 py-2 rounded-xl border border-stone-200"
            />
          </label>

          {/* Redes Sociais */}
          <label className="space-y-1">
            <span className="font-semibold text-stone-700">Instagram</span>
            <input
              type="text"
              value={businessForm.socialLinks.instagram}
              onChange={(e) =>
                setBusinessForm({
                  ...businessForm,
                  socialLinks: {
                    ...businessForm.socialLinks,
                    instagram: e.target.value,
                  },
                })
              }
              className="w-full px-3 py-2 rounded-xl border border-stone-200"
            />
          </label>

          <label className="space-y-1">
            <span className="font-semibold text-stone-700">Facebook</span>
            <input
              type="text"
              value={businessForm.socialLinks.facebook}
              onChange={(e) =>
                setBusinessForm({
                  ...businessForm,
                  socialLinks: {
                    ...businessForm.socialLinks,
                    facebook: e.target.value,
                  },
                })
              }
              className="w-full px-3 py-2 rounded-xl border border-stone-200"
            />
          </label>

          <label className="space-y-1">
            <span className="font-semibold text-stone-700">YouTube</span>
            <input
              type="text"
              value={businessForm.socialLinks.youtube}
              onChange={(e) =>
                setBusinessForm({
                  ...businessForm,
                  socialLinks: {
                    ...businessForm.socialLinks,
                    youtube: e.target.value,
                  },
                })
              }
              className="w-full px-3 py-2 rounded-xl border border-stone-200"
            />
          </label>

          <label className="space-y-1">
            <span className="font-semibold text-stone-700">TikTok</span>
            <input
              type="text"
              value={businessForm.socialLinks.tiktok}
              onChange={(e) =>
                setBusinessForm({
                  ...businessForm,
                  socialLinks: {
                    ...businessForm.socialLinks,
                    tiktok: e.target.value,
                  },
                })
              }
              className="w-full px-3 py-2 rounded-xl border border-stone-200"
            />
          </label>

          <label className="space-y-1 md:col-span-2">
            <span className="font-semibold text-stone-700">Política de Atendimento</span>
            <textarea
              rows={2}
              value={businessForm.servicePolicy}
              onChange={(e) =>
                setBusinessForm({ ...businessForm, servicePolicy: e.target.value })
              }
              className="w-full px-3 py-2 rounded-xl border border-stone-200"
            />
          </label>

          <label className="space-y-1 md:col-span-2">
            <span className="font-semibold text-stone-700">Informações Adicionais</span>
            <textarea
              rows={2}
              value={businessForm.additionalInfo}
              onChange={(e) =>
                setBusinessForm({ ...businessForm, additionalInfo: e.target.value })
              }
              className="w-full px-3 py-2 rounded-xl border border-stone-200"
            />
          </label>
        </div>
      </div>
    </form>
  );
}
