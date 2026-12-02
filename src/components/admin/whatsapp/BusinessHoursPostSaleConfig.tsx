import { useEffect, useState } from 'react';
import {
  Clock,
  Database,
  HeartHandshake,
  Lock,
  MessageCircle,
  Save,
  Server,
  ShieldCheck,
  Sparkles,
} from 'lucide-react';
import { LARAVEL_WHATSAPP_CONTRACT } from '../../../data/whatsappSeed';
import { useAdminAuthentication } from '../../../contexts/AuthSecurityContext';
import { useToast } from '../../../contexts/ToastContext';
import {
  useFloatingWhatsAppQuery,
  useMetaOfficialApiQuery,
  usePostSaleSurveysQuery,
  useWhatsAppBusinessHoursQuery,
  useWhatsAppConsentsQuery,
  useWhatsAppMutationHelper,
} from '../../../hooks/useWhatsApp';
import { AutomationService } from '../../../services/automationService';
import { customerRepository } from '../../../services/customerRepository';
import { WhatsAppService } from '../../../services/whatsappService';
import type {
  BusinessHoursConfig,
  FloatingWhatsAppConfig,
  MetaOfficialApiConfig,
  PostSaleAndSurveyConfig,
} from '../../../types/whatsapp';

export function BusinessHoursPostSaleConfig() {
  const { currentUser } = useAdminAuthentication();
  const { showToast } = useToast();
  const mut = useWhatsAppMutationHelper();

  const { data: hoursData } = useWhatsAppBusinessHoursQuery();
  const { data: widgetData } = useFloatingWhatsAppQuery();
  const { data: postSaleData } = usePostSaleSurveysQuery();
  const { data: consents = [] } = useWhatsAppConsentsQuery();
  const { data: metaData } = useMetaOfficialApiQuery();
  const customers = customerRepository.getAll();

  const [hoursForm, setHoursForm] = useState<BusinessHoursConfig | null>(null);
  const [widgetForm, setWidgetForm] = useState<FloatingWhatsAppConfig | null>(null);
  const [postForm, setPostForm] = useState<PostSaleAndSurveyConfig | null>(null);
  const [metaForm, setMetaForm] = useState<MetaOfficialApiConfig | null>(null);
  const [productLinkTpl, setProductLinkTpl] = useState('');
  const [checkoutLinkTpl, setCheckoutLinkTpl] = useState('');

  useEffect(() => {
    if (hoursData?.schedule) setHoursForm(hoursData.schedule);
  }, [hoursData]);

  useEffect(() => {
    if (widgetData) setWidgetForm(widgetData);
  }, [widgetData]);

  useEffect(() => {
    if (postSaleData?.postSale) setPostForm(postSaleData.postSale);
  }, [postSaleData]);

  useEffect(() => {
    if (metaData) setMetaForm(metaData);
  }, [metaData]);

  useEffect(() => {
    const tpls = WhatsAppService.getLinkTemplates();
    setProductLinkTpl(tpls.productCustomMessageTemplate);
    setCheckoutLinkTpl(tpls.checkoutCustomMessageTemplate);
  }, []);

  const actorName = currentUser?.fullName ?? 'Ana Paula Silva (Demo)';

  return (
    <div className="space-y-6">
      {/* 1. Botão Flutuante + Links Produto e Checkout */}
      {widgetForm && (
        <div className="bg-white rounded-2xl border border-stone-200 p-5 shadow-xs space-y-4 text-xs">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-stone-100 pb-3">
            <div className="flex items-center gap-2">
              <MessageCircle size={17} className="text-[#25d366]" />
              <div>
                <h3 className="text-sm font-bold text-stone-900">
                  Botão Flutuante na Loja e Mensagens de Produto / Checkout
                </h3>
                <p className="text-[11px] text-stone-500">
                  Abre link oficial WhatsApp (wa.me). Números iniciais são demonstrativos até você informar seu contato comercial.
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={() =>
                mut.mutate(() => {
                  WhatsAppService.saveFloatingConfig(widgetForm, actorName);
                  WhatsAppService.saveLinkTemplates({
                    productCustomMessageTemplate: productLinkTpl,
                    checkoutCustomMessageTemplate: checkoutLinkTpl,
                  });
                }, {
                  onSuccess: () =>
                    showToast('Botão flutuante e mensagens de catálogo/checkout salvos.', 'success'),
                })
              }
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-brand-900 text-white font-semibold hover:bg-brand-800 cursor-pointer"
            >
              <Save size={14} /> Salvar Widget e Links
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-3">
            <label className="flex items-center gap-2 p-3 rounded-xl bg-stone-50 border border-stone-200 cursor-pointer">
              <input
                type="checkbox"
                checked={widgetForm.enabled}
                onChange={(e) =>
                  setWidgetForm({ ...widgetForm, enabled: e.target.checked })
                }
                className="rounded border-stone-300 text-brand-900"
              />
              <span className="font-bold">Ativar botão flutuante público</span>
            </label>

            <label className="space-y-1">
              <span className="font-semibold text-stone-700">Número WhatsApp (DDI+DDD+Num)</span>
              <input
                type="text"
                value={widgetForm.phoneNumber}
                onChange={(e) =>
                  setWidgetForm({ ...widgetForm, phoneNumber: e.target.value })
                }
                className="w-full px-3 py-2 rounded-xl border border-stone-200 font-mono"
              />
            </label>

            <label className="space-y-1">
              <span className="font-semibold text-stone-700">Posição / Tamanho</span>
              <div className="flex gap-2">
                <select
                  value={widgetForm.position}
                  onChange={(e) =>
                    setWidgetForm({
                      ...widgetForm,
                      position: e.target.value as FloatingWhatsAppConfig['position'],
                    })
                  }
                  className="flex-1 px-2 py-2 rounded-xl border border-stone-200 bg-white"
                >
                  <option value="bottom-right">Direita</option>
                  <option value="bottom-left">Esquerda</option>
                </select>
                <select
                  value={widgetForm.size}
                  onChange={(e) =>
                    setWidgetForm({
                      ...widgetForm,
                      size: e.target.value as FloatingWhatsAppConfig['size'],
                    })
                  }
                  className="w-24 px-2 py-2 rounded-xl border border-stone-200 bg-white"
                >
                  <option value="sm">Pequeno</option>
                  <option value="md">Médio</option>
                  <option value="lg">Grande</option>
                </select>
              </div>
            </label>

            <label className="space-y-1">
              <span className="font-semibold text-stone-700">Cor & Ícone</span>
              <div className="flex gap-2">
                <input
                  type="color"
                  value={widgetForm.buttonColor}
                  onChange={(e) =>
                    setWidgetForm({ ...widgetForm, buttonColor: e.target.value })
                  }
                  className="h-9 w-12 rounded-lg border border-stone-200"
                />
                <select
                  value={widgetForm.iconStyle}
                  onChange={(e) =>
                    setWidgetForm({
                      ...widgetForm,
                      iconStyle: e.target.value as FloatingWhatsAppConfig['iconStyle'],
                    })
                  }
                  className="flex-1 px-2 py-2 rounded-xl border border-stone-200 bg-white"
                >
                  <option value="message">WhatsApp</option>
                  <option value="headphones">Consultor</option>
                  <option value="sparkles">Atendimento</option>
                </select>
              </div>
            </label>

            <label className="space-y-1">
              <span className="font-semibold text-stone-700">Páginas onde exibir</span>
              <select
                value={widgetForm.displayScope}
                onChange={(e) =>
                  setWidgetForm({
                    ...widgetForm,
                    displayScope: e.target.value as FloatingWhatsAppConfig['displayScope'],
                  })
                }
                className="w-full px-3 py-2 rounded-xl border border-stone-200 bg-white"
              >
                <option value="all_public">Todas páginas públicas</option>
                <option value="home_and_catalog">Somente Home e Catálogo</option>
                <option value="product_and_checkout">Somente Produtos e Checkout</option>
              </select>
            </label>

            <label className="space-y-1 md:col-span-3">
              <span className="font-semibold text-stone-700">Texto de apresentação & Mensagem inicial</span>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                <input
                  type="text"
                  value={widgetForm.greetingText}
                  onChange={(e) =>
                    setWidgetForm({ ...widgetForm, greetingText: e.target.value })
                  }
                  className="px-3 py-2 rounded-xl border border-stone-200"
                />
                <input
                  type="text"
                  value={widgetForm.initialMessage}
                  onChange={(e) =>
                    setWidgetForm({ ...widgetForm, initialMessage: e.target.value })
                  }
                  className="px-3 py-2 rounded-xl border border-stone-200"
                />
              </div>
            </label>

            <label className="space-y-1 md:col-span-2">
              <span className="font-semibold text-stone-700">
                Modelo do botão "Consultar pelo WhatsApp" no Produto
              </span>
              <input
                type="text"
                value={productLinkTpl}
                onChange={(e) => setProductLinkTpl(e.target.value)}
                className="w-full px-3 py-2 rounded-xl border border-stone-200"
              />
            </label>

            <label className="space-y-1 md:col-span-2">
              <span className="font-semibold text-stone-700">
                Modelo do botão de dúvidas no Checkout (sem criar pedido)
              </span>
              <input
                type="text"
                value={checkoutLinkTpl}
                onChange={(e) => setCheckoutLinkTpl(e.target.value)}
                className="w-full px-3 py-2 rounded-xl border border-stone-200"
              />
            </label>
          </div>
        </div>
      )}

      {/* 2. Horários de Atendimento (Seg-Dom + Feriados) */}
      {hoursForm && (
        <div className="bg-white rounded-2xl border border-stone-200 p-5 shadow-xs space-y-4 text-xs">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-stone-100 pb-3">
            <div className="flex items-center gap-2">
              <Clock size={17} className="text-brand-800" />
              <div>
                <h3 className="text-sm font-bold text-stone-900">
                  Horários de Atendimento e Feriados (Fuso: {hoursData?.timezone})
                </h3>
                <p className="text-[11px] text-stone-500">
                  Usa automaticamente o fuso horário definido nas Configurações Gerais (Etapa 17).
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={() =>
                mut.mutate(() => AutomationService.saveBusinessHours(hoursForm), {
                  onSuccess: () => showToast('Horários de atendimento salvos.', 'success'),
                })
              }
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-brand-900 text-white font-semibold hover:bg-brand-800 cursor-pointer"
            >
              <Save size={14} /> Salvar Horários
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-3">
            {hoursForm.days.map((d) => (
              <div
                key={d.day}
                className="p-3 rounded-xl border border-stone-200 bg-stone-50/70 space-y-2"
              >
                <label className="flex items-center justify-between cursor-pointer font-bold">
                  <span>{d.label}</span>
                  <input
                    type="checkbox"
                    checked={d.enabled}
                    onChange={(e) =>
                      setHoursForm({
                        ...hoursForm,
                        days: hoursForm.days.map((x) =>
                          x.day === d.day ? { ...x, enabled: e.target.checked } : x
                        ),
                      })
                    }
                    className="rounded border-stone-300 text-brand-900"
                  />
                </label>
                {d.enabled && d.intervals.map((iv, idx) => (
                  <div key={idx} className="flex items-center gap-1.5">
                    <input
                      type="time"
                      value={iv.start}
                      onChange={(e) =>
                        setHoursForm({
                          ...hoursForm,
                          days: hoursForm.days.map((x) =>
                            x.day === d.day
                              ? {
                                  ...x,
                                  intervals: x.intervals.map((item, j) =>
                                    j === idx ? { ...item, start: e.target.value } : item
                                  ),
                                }
                              : x
                          ),
                        })
                      }
                      className="px-2 py-1 rounded-lg border border-stone-200 bg-white text-[11px]"
                    />
                    <span>às</span>
                    <input
                      type="time"
                      value={iv.end}
                      onChange={(e) =>
                        setHoursForm({
                          ...hoursForm,
                          days: hoursForm.days.map((x) =>
                            x.day === d.day
                              ? {
                                  ...x,
                                  intervals: x.intervals.map((item, j) =>
                                    j === idx ? { ...item, end: e.target.value } : item
                                  ),
                                }
                              : x
                          ),
                        })
                      }
                      className="px-2 py-1 rounded-lg border border-stone-200 bg-white text-[11px]"
                    />
                  </div>
                ))}
              </div>
            ))}
          </div>

          <label className="block space-y-1">
            <span className="font-semibold text-stone-700">Mensagem automática fora do horário</span>
            <input
              type="text"
              value={hoursForm.outOfHoursMessage}
              onChange={(e) =>
                setHoursForm({ ...hoursForm, outOfHoursMessage: e.target.value })
              }
              className="w-full px-3 py-2 rounded-xl border border-stone-200"
            />
          </label>
        </div>
      )}

      {/* 3. Pós-venda & Pesquisa de Satisfação + LGPD Consentimentos */}
      <div className="grid grid-cols-1 xl:grid-cols-2 gap-6">
        {postForm && (
          <div className="bg-white rounded-2xl border border-stone-200 p-5 shadow-xs space-y-4 text-xs">
            <div className="flex items-center justify-between border-b border-stone-100 pb-3">
              <div className="flex items-center gap-2">
                <HeartHandshake size={17} className="text-brand-800" />
                <h3 className="text-sm font-bold text-stone-900">
                  Pós-venda e Pesquisa de Satisfação
                </h3>
              </div>
              <button
                type="button"
                onClick={() =>
                  mut.mutate(() => AutomationService.savePostSaleConfig(postForm), {
                    onSuccess: () => showToast('Configurações de pós-venda salvas.', 'success'),
                  })
                }
                className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-brand-900 text-white font-semibold cursor-pointer"
              >
                <Save size={13} /> Salvar Pós-venda
              </button>
            </div>

            <div className="grid grid-cols-2 gap-2">
              {(
                [
                  ['thankYouEnabled', 'Agradecimento pela compra'],
                  ['deliveryConfirmEnabled', 'Confirmação de entrega'],
                  ['surveyEnabled', 'Pesquisa de satisfação (1-5 estrelas)'],
                  ['reviewRequestEnabled', 'Convite p/ avaliação (Etapa 13)'],
                  ['assemblyGuideEnabled', 'Orientações de montagem/uso'],
                  ['warrantyInfoEnabled', 'Informações de garantia'],
                ] as const
              ).map(([k, label]) => (
                <label
                  key={k}
                  className="flex items-center gap-2 p-2.5 rounded-xl bg-stone-50 border border-stone-200 cursor-pointer"
                >
                  <input
                    type="checkbox"
                    checked={postForm[k]}
                    onChange={(e) => setPostForm({ ...postForm, [k]: e.target.checked })}
                    className="rounded border-stone-300 text-brand-900"
                  />
                  <span>{label}</span>
                </label>
              ))}
            </div>

            <label className="block space-y-1">
              <span className="font-semibold text-stone-700">
                Intervalo após entrega para contato (dias)
              </span>
              <input
                type="number"
                min={1}
                max={30}
                value={postForm.daysAfterDeliveryToSend}
                onChange={(e) =>
                  setPostForm({
                    ...postForm,
                    daysAfterDeliveryToSend: Number(e.target.value) || 3,
                  })
                }
                className="w-32 px-3 py-2 rounded-xl border border-stone-200"
              />
            </label>

            <label className="block space-y-1">
              <span className="font-semibold text-stone-700">Pergunta da Pesquisa</span>
              <input
                type="text"
                value={postForm.surveyQuestion}
                onChange={(e) =>
                  setPostForm({ ...postForm, surveyQuestion: e.target.value })
                }
                className="w-full px-3 py-2 rounded-xl border border-stone-200"
              />
            </label>
          </div>
        )}

        {/* LGPD e Consentimentos */}
        <div className="bg-white rounded-2xl border border-stone-200 p-5 shadow-xs space-y-4 text-xs">
          <div className="flex items-center justify-between border-b border-stone-100 pb-3">
            <div className="flex items-center gap-2">
              <ShieldCheck size={17} className="text-brand-800" />
              <h3 className="text-sm font-bold text-stone-900">
                LGPD e Consentimento de Comunicações ({consents.length})
              </h3>
            </div>
            {customers[0] && !consents.some((c) => c.customerId === customers[0].id) && (
              <button
                type="button"
                onClick={() =>
                  mut.mutate(() =>
                    WhatsAppService.upsertConsent(
                      {
                        customerId: customers[0].id,
                        customerName: customers[0].name,
                        phone: customers[0].whatsapp || customers[0].phone,
                        transactionalOptIn: true,
                        promotionalOptIn: customers[0].privacy.marketingOptIn,
                        purpose: 'Atendimento e avisos de pedido',
                        origin: 'Painel Admin',
                      },
                      actorName
                    )
                  )
                }
                className="px-2.5 py-1 rounded-lg bg-stone-100 hover:bg-stone-200 font-semibold cursor-pointer"
              >
                Importar do Cadastro
              </button>
            )}
          </div>

          <div className="space-y-2.5 max-h-64 overflow-y-auto">
            {consents.map((c) => (
              <div
                key={c.customerId}
                className="p-3 rounded-xl border border-stone-200 bg-stone-50/70 space-y-2"
              >
                <div className="flex items-center justify-between">
                  <div>
                    <p className="font-bold text-stone-900">{c.customerName}</p>
                    <p className="text-[11px] text-stone-500">
                      {c.maskedPhone} • Origem: {c.origin}
                    </p>
                  </div>
                  <div className="flex gap-1.5">
                    <button
                      type="button"
                      onClick={() =>
                        mut.mutate(() =>
                          WhatsAppService.upsertConsent(
                            {
                              customerId: c.customerId,
                              customerName: c.customerName,
                              phone: c.normalizedPhone,
                              transactionalOptIn: c.transactionalOptIn,
                              promotionalOptIn: !c.promotionalOptIn,
                              purpose: c.purpose,
                              origin: c.origin,
                            },
                            actorName
                          )
                        )
                      }
                      className={`px-2 py-0.5 rounded-full text-[10px] font-bold cursor-pointer ${
                        c.promotionalOptIn && !c.unsubscribeRequestedAt
                          ? 'bg-emerald-100 text-emerald-800'
                          : 'bg-rose-100 text-rose-800'
                      }`}
                    >
                      Promo: {c.promotionalOptIn && !c.unsubscribeRequestedAt ? 'Opt-In' : 'Opt-Out'}
                    </button>
                  </div>
                </div>
                <p className="text-[11px] text-stone-600">{c.purpose}</p>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* 4. Configuração da API Oficial Meta + Contrato Laravel */}
      {metaForm && (
        <div className="bg-white rounded-2xl border border-stone-200 p-5 shadow-xs space-y-4 text-xs">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-stone-100 pb-3">
            <div className="flex items-center gap-2">
              <Lock size={17} className="text-brand-800" />
              <div>
                <h3 className="text-sm font-bold text-stone-900">
                  API Oficial Meta WhatsApp Business Platform (Sem Tokens Privados no Frontend)
                </h3>
                <p className="text-[11px] text-stone-500">
                  Proibido uso de APIs não oficiais. Status atual:{' '}
                  <strong>
                    {metaForm.connectionStatus === 'prepared_pending_laravel'
                      ? 'Parâmetros Públicos Preparados (Aguardando Laravel Backend)'
                      : 'Não Conectado (Demo)'}
                  </strong>
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={() =>
                mut.mutate(() => WhatsAppService.saveMetaApiConfig(metaForm, actorName), {
                  onSuccess: () =>
                    showToast('Identificadores públicos Meta API preparados.', 'success'),
                })
              }
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-brand-900 text-white font-semibold hover:bg-brand-800 cursor-pointer"
            >
              <Save size={14} /> Salvar Parâmetros Meta
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-3">
            <label className="space-y-1">
              <span className="font-semibold text-stone-700">Business Account ID</span>
              <input
                type="text"
                placeholder="WABA ID público"
                value={metaForm.businessAccountId}
                onChange={(e) =>
                  setMetaForm({ ...metaForm, businessAccountId: e.target.value })
                }
                className="w-full px-3 py-2 rounded-xl border border-stone-200 font-mono"
              />
            </label>
            <label className="space-y-1">
              <span className="font-semibold text-stone-700">Phone Number ID</span>
              <input
                type="text"
                placeholder="Phone Number ID público"
                value={metaForm.phoneNumberId}
                onChange={(e) =>
                  setMetaForm({ ...metaForm, phoneNumberId: e.target.value })
                }
                className="w-full px-3 py-2 rounded-xl border border-stone-200 font-mono"
              />
            </label>
            <label className="space-y-1">
              <span className="font-semibold text-stone-700">App ID / Versão API</span>
              <div className="flex gap-2">
                <input
                  type="text"
                  placeholder="App ID"
                  value={metaForm.appId}
                  onChange={(e) => setMetaForm({ ...metaForm, appId: e.target.value })}
                  className="flex-1 px-3 py-2 rounded-xl border border-stone-200 font-mono"
                />
                <input
                  type="text"
                  value={metaForm.apiVersion}
                  onChange={(e) =>
                    setMetaForm({ ...metaForm, apiVersion: e.target.value })
                  }
                  className="w-20 px-2 py-2 rounded-xl border border-stone-200 font-mono"
                />
              </div>
            </label>
            <label className="space-y-1">
              <span className="font-semibold text-stone-700">Webhook Laravel Callback</span>
              <input
                type="text"
                value={metaForm.webhookCallbackHint}
                onChange={(e) =>
                  setMetaForm({ ...metaForm, webhookCallbackHint: e.target.value })
                }
                className="w-full px-3 py-2 rounded-xl border border-stone-200 font-mono"
              />
            </label>
          </div>
        </div>
      )}

      {/* Contrato Laravel */}
      <div className="bg-brand-950 text-white rounded-2xl p-6 space-y-4">
        <div className="flex items-center gap-2">
          <Server size={18} className="text-gold-400" />
          <h3 className="text-sm font-bold flex items-center gap-1.5">
            Arquitetura Laravel API + Filas + Meta Cloud API Oficial
            <Sparkles size={14} className="text-gold-400" />
          </h3>
        </div>
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 text-xs">
          <div className="bg-white/5 rounded-xl p-4 border border-white/10 space-y-1.5">
            <p className="font-bold text-gold-400">Endpoints REST & Webhooks</p>
            <ul className="font-mono text-[11px] text-emerald-100/85 space-y-1">
              {Object.entries(LARAVEL_WHATSAPP_CONTRACT.endpoints).map(([k, v]) => (
                <li key={k} className="truncate" title={v}>
                  {v}
                </li>
              ))}
            </ul>
          </div>
          <div className="bg-white/5 rounded-xl p-4 border border-white/10 space-y-2">
            <p className="font-bold text-gold-400 flex items-center gap-1.5">
              <Database size={13} /> Tabelas MySQL 8.4
            </p>
            <div className="flex flex-wrap gap-1.5">
              {LARAVEL_WHATSAPP_CONTRACT.tables.map((t) => (
                <span key={t} className="px-2 py-0.5 rounded-md bg-white/10 font-mono text-[11px]">
                  {t}
                </span>
              ))}
            </div>
          </div>
          <div className="bg-white/5 rounded-xl p-4 border border-white/10 space-y-1.5">
            <p className="font-bold text-gold-400">Regras Meta Cloud API</p>
            <ul className="list-disc pl-4 space-y-1 text-[11px] text-emerald-100/85">
              {LARAVEL_WHATSAPP_CONTRACT.officialApiRequirements.map((r, i) => (
                <li key={i}>{r}</li>
              ))}
            </ul>
          </div>
        </div>
      </div>
    </div>
  );
}
