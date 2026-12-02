import { Download, MessageCircle, Plus, Trash2 } from 'lucide-react';
import {
  useAppearanceSyncListener,
  useNewsletterSubscribersQuery,
} from '../../../hooks/useAppearance';
import { ContentService } from '../../../services/contentService';
import { PaymentService } from '../../../services/paymentService';
import { sanitizeHref } from '../../../services/appearanceService';
import { useToast } from '../../../contexts/ToastContext';
import type {
  FooterSettings,
  SocialChannelsConfig,
  StoreBenefitItem,
} from '../../../types/appearance';

interface FooterNewsletterSocialSettingsProps {
  footer: FooterSettings;
  social: SocialChannelsConfig;
  benefits: StoreBenefitItem[];
  onChangeFooter: (next: FooterSettings) => void;
  onChangeSocial: (next: SocialChannelsConfig) => void;
  onChangeBenefits: (next: StoreBenefitItem[]) => void;
}

export function FooterNewsletterSocialSettings({
  footer,
  social,
  benefits,
  onChangeFooter,
  onChangeSocial,
  onChangeBenefits,
}: FooterNewsletterSocialSettingsProps) {
  const { showToast } = useToast();
  useAppearanceSyncListener();
  const { data: subscribers = [] } = useNewsletterSubscribersQuery();
  const paymentMethods = PaymentService.getMethods();

  function updateColumnLink(
    colId: string,
    linkId: string,
    patch: { label?: string; href?: string }
  ) {
    onChangeFooter({
      ...footer,
      columns: footer.columns.map((col) =>
        col.id === colId
          ? {
              ...col,
              links: col.links.map((lk) =>
                lk.id === linkId
                  ? {
                      ...lk,
                      ...patch,
                      href: patch.href !== undefined ? sanitizeHref(patch.href) : lk.href,
                    }
                  : lk
              ),
            }
          : col
      ),
    });
  }

  function addColumnLink(colId: string) {
    onChangeFooter({
      ...footer,
      columns: footer.columns.map((col) =>
        col.id === colId
          ? {
              ...col,
              links: [
                ...col.links,
                { id: `fl-${Date.now()}`, label: 'Novo Link', href: '/produtos' },
              ],
            }
          : col
      ),
    });
  }

  function removeColumnLink(colId: string, linkId: string) {
    onChangeFooter({
      ...footer,
      columns: footer.columns.map((col) =>
        col.id === colId
          ? { ...col, links: col.links.filter((l) => l.id !== linkId) }
          : col
      ),
    });
  }

  function exportSubscribersCsv() {
    const rows = [
      ['E-mail (Demo)', 'Nome', 'Origem', 'Data'],
      ...subscribers.map((s) => [s.email, s.name, s.origin, s.subscribedAt]),
    ];
    const csv = rows.map((r) => r.map((c) => `"${c}"`).join(',')).join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'meular-newsletter-demo.csv';
    a.click();
    URL.revokeObjectURL(url);
    showToast('Lista demonstrativa exportada em CSV.', 'success');
  }

  return (
    <div className="space-y-6">
      {/* Configurações do Rodapé */}
      <div className="bg-white rounded-2xl border border-stone-200 p-6 space-y-5">
        <div>
          <h3 className="text-base font-extrabold text-stone-900">
            Rodapé, Colunas & Selos de Pagamento
          </h3>
          <p className="text-xs text-stone-500 mt-0.5">
            Personalize os blocos do rodapé, texto institucional, horário de atendimento e links de ajuda.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-bold text-stone-700 mb-1">
              Texto Institucional do Rodapé
            </label>
            <textarea
              rows={3}
              value={footer.institutionalText}
              onChange={(e) =>
                onChangeFooter({ ...footer, institutionalText: e.target.value })
              }
              className="w-full p-3 rounded-xl border border-stone-200 text-xs"
            />
          </div>
          <div className="space-y-3">
            <div>
              <label className="block text-xs font-bold text-stone-700 mb-1">
                Horário de Atendimento
              </label>
              <input
                type="text"
                value={footer.businessHours}
                onChange={(e) =>
                  onChangeFooter({ ...footer, businessHours: e.target.value })
                }
                className="w-full h-9 px-3 rounded-xl border border-stone-200 text-xs"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-stone-700 mb-1">
                Direitos Autorais (Copyright)
              </label>
              <input
                type="text"
                value={footer.copyrightText}
                onChange={(e) =>
                  onChangeFooter({ ...footer, copyrightText: e.target.value })
                }
                className="w-full h-9 px-3 rounded-xl border border-stone-200 text-xs"
              />
            </div>
          </div>
        </div>

        <div className="flex flex-wrap gap-3 pt-2 border-t border-stone-100">
          <label className="inline-flex items-center gap-2 px-3 py-2 rounded-xl border border-stone-200 text-xs font-semibold cursor-pointer">
            <input
              type="checkbox"
              checked={footer.showNewsletterInFooter}
              onChange={(e) =>
                onChangeFooter({
                  ...footer,
                  showNewsletterInFooter: e.target.checked,
                })
              }
              className="accent-brand-900"
            />
            Exibir Faixa de Newsletter
          </label>
          <label className="inline-flex items-center gap-2 px-3 py-2 rounded-xl border border-stone-200 text-xs font-semibold cursor-pointer">
            <input
              type="checkbox"
              checked={footer.showPaymentMethods}
              onChange={(e) =>
                onChangeFooter({ ...footer, showPaymentMethods: e.target.checked })
              }
              className="accent-brand-900"
            />
            Exibir Formas de Pagamento ({paymentMethods.filter((m) => m.enabled).length} ativas)
          </label>
          <label className="inline-flex items-center gap-2 px-3 py-2 rounded-xl border border-stone-200 text-xs font-semibold cursor-pointer">
            <input
              type="checkbox"
              checked={footer.showSecuritySeals}
              onChange={(e) =>
                onChangeFooter({ ...footer, showSecuritySeals: e.target.checked })
              }
              className="accent-brand-900"
            />
            Exibir Selos de Segurança
          </label>
          <label className="inline-flex items-center gap-2 px-3 py-2 rounded-xl border border-stone-200 text-xs font-semibold cursor-pointer">
            <input
              type="checkbox"
              checked={footer.showSocialLinks}
              onChange={(e) =>
                onChangeFooter({ ...footer, showSocialLinks: e.target.checked })
              }
              className="accent-brand-900"
            />
            Exibir Ícones de Redes Sociais
          </label>
        </div>

        {/* Colunas do Rodapé */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 pt-2">
          {footer.columns.map((col) => (
            <div
              key={col.id}
              className="rounded-2xl border border-stone-200 p-4 bg-stone-50/70 space-y-3"
            >
              <div className="flex items-center justify-between gap-2">
                <input
                  type="text"
                  value={col.title}
                  onChange={(e) =>
                    onChangeFooter({
                      ...footer,
                      columns: footer.columns.map((c) =>
                        c.id === col.id ? { ...c, title: e.target.value } : c
                      ),
                    })
                  }
                  className="h-9 px-3 rounded-lg border border-stone-200 bg-white text-xs font-extrabold"
                />
                <button
                  type="button"
                  onClick={() => addColumnLink(col.id)}
                  className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-brand-900 text-white text-[11px] font-bold cursor-pointer"
                >
                  <Plus size={12} /> Link
                </button>
              </div>
              <div className="space-y-2">
                {col.links.map((lk) => (
                  <div key={lk.id} className="flex items-center gap-2">
                    <input
                      type="text"
                      value={lk.label}
                      onChange={(e) =>
                        updateColumnLink(col.id, lk.id, { label: e.target.value })
                      }
                      className="flex-1 h-8 px-2.5 rounded-lg border border-stone-200 bg-white text-xs"
                    />
                    <input
                      type="text"
                      value={lk.href}
                      onChange={(e) =>
                        updateColumnLink(col.id, lk.id, { href: e.target.value })
                      }
                      className="flex-1 h-8 px-2.5 rounded-lg border border-stone-200 bg-white text-xs font-mono"
                    />
                    <button
                      type="button"
                      onClick={() => removeColumnLink(col.id, lk.id)}
                      className="p-1.5 rounded-lg text-red-600 hover:bg-red-50 cursor-pointer"
                    >
                      <Trash2 size={13} />
                    </button>
                  </div>
                ))}
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Benefícios da Barra Hero */}
      <div className="bg-white rounded-2xl border border-stone-200 p-6 space-y-4">
        <h3 className="text-base font-extrabold text-stone-900">
          Benefícios e Vantagens da Loja ({benefits.length})
        </h3>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          {benefits.map((b) => (
            <div
              key={b.id}
              className="p-3.5 rounded-xl border border-stone-200 bg-stone-50/70 space-y-2"
            >
              <div className="flex items-center justify-between gap-2">
                <select
                  value={b.icon}
                  onChange={(e) =>
                    onChangeBenefits(
                      benefits.map((it) =>
                        it.id === b.id
                          ? { ...it, icon: e.target.value as StoreBenefitItem['icon'] }
                          : it
                      )
                    )
                  }
                  className="h-8 px-2 rounded-lg border border-stone-200 bg-white text-xs"
                >
                  <option value="shield">Escudo (Segurança)</option>
                  <option value="card">Cartão (Pagamento)</option>
                  <option value="truck">Caminhão (Entrega)</option>
                  <option value="headphones">Headset (Suporte)</option>
                  <option value="award">Garantia</option>
                  <option value="sparkles">Diferencial</option>
                </select>
                <label className="inline-flex items-center gap-1.5 text-xs font-bold cursor-pointer">
                  <input
                    type="checkbox"
                    checked={b.active}
                    onChange={(e) =>
                      onChangeBenefits(
                        benefits.map((it) =>
                          it.id === b.id ? { ...it, active: e.target.checked } : it
                        )
                      )
                    }
                    className="accent-brand-900"
                  />
                  Ativo
                </label>
              </div>
              <input
                type="text"
                value={b.title}
                onChange={(e) =>
                  onChangeBenefits(
                    benefits.map((it) =>
                      it.id === b.id ? { ...it, title: e.target.value } : it
                    )
                  )
                }
                className="w-full h-9 px-3 rounded-lg border border-stone-200 bg-white text-xs font-bold"
              />
              <input
                type="text"
                value={b.subtitle}
                onChange={(e) =>
                  onChangeBenefits(
                    benefits.map((it) =>
                      it.id === b.id ? { ...it, subtitle: e.target.value } : it
                    )
                  )
                }
                className="w-full h-9 px-3 rounded-lg border border-stone-200 bg-white text-xs"
              />
            </div>
          ))}
        </div>
      </div>

      {/* Redes Sociais & Botão Flutuante WhatsApp */}
      <div className="bg-white rounded-2xl border border-stone-200 p-6 space-y-5">
        <div className="flex items-center gap-2">
          <MessageCircle size={17} className="text-emerald-600" />
          <h3 className="text-base font-extrabold text-stone-900">
            Redes Sociais & Botão Flutuante de WhatsApp
          </h3>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
          {[
            { key: 'instagramUrl', label: 'Instagram URL' },
            { key: 'facebookUrl', label: 'Facebook URL' },
            { key: 'youtubeUrl', label: 'YouTube URL' },
          ].map((item) => (
            <div key={item.key}>
              <label className="block text-xs font-bold text-stone-700 mb-1">
                {item.label}
              </label>
              <input
                type="url"
                value={social[item.key as 'instagramUrl' | 'facebookUrl' | 'youtubeUrl']}
                onChange={(e) =>
                  onChangeSocial({ ...social, [item.key]: e.target.value })
                }
                className="w-full h-9 px-3 rounded-xl border border-stone-200 text-xs"
              />
            </div>
          ))}
        </div>

        <div className="p-4 rounded-2xl border border-stone-200 bg-stone-50 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <label className="inline-flex items-center gap-2 text-xs font-extrabold text-stone-900 cursor-pointer">
              <input
                type="checkbox"
                checked={social.whatsappWidget.enabled}
                onChange={(e) =>
                  onChangeSocial({
                    ...social,
                    whatsappWidget: {
                      ...social.whatsappWidget,
                      enabled: e.target.checked,
                    },
                  })
                }
                className="accent-brand-900"
              />
              Ativar Botão Flutuante de WhatsApp na Vitrine
            </label>
            <select
              value={social.whatsappWidget.position}
              onChange={(e) =>
                onChangeSocial({
                  ...social,
                  whatsappWidget: {
                    ...social.whatsappWidget,
                    position: e.target.value as 'bottom-right' | 'bottom-left',
                  },
                })
              }
              className="h-8 px-2.5 rounded-lg border border-stone-200 bg-white text-xs"
            >
              <option value="bottom-right">Canto Inferior Direito</option>
              <option value="bottom-left">Canto Inferior Esquerdo</option>
            </select>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
            <input
              type="text"
              value={social.whatsappWidget.buttonLabel}
              onChange={(e) =>
                onChangeSocial({
                  ...social,
                  whatsappWidget: {
                    ...social.whatsappWidget,
                    buttonLabel: e.target.value,
                  },
                })
              }
              placeholder="Rótulo do botão"
              className="h-9 px-3 rounded-xl border border-stone-200 bg-white text-xs"
            />
            <input
              type="text"
              value={social.whatsappWidget.phoneNumber}
              onChange={(e) =>
                onChangeSocial({
                  ...social,
                  whatsappWidget: {
                    ...social.whatsappWidget,
                    phoneNumber: e.target.value,
                  },
                })
              }
              placeholder="5511972078988"
              className="h-9 px-3 rounded-xl border border-stone-200 bg-white text-xs"
            />
            <input
              type="text"
              value={social.whatsappWidget.defaultMessage}
              onChange={(e) =>
                onChangeSocial({
                  ...social,
                  whatsappWidget: {
                    ...social.whatsappWidget,
                    defaultMessage: e.target.value,
                  },
                })
              }
              placeholder="Mensagem automática"
              className="h-9 px-3 rounded-xl border border-stone-200 bg-white text-xs"
            />
          </div>
        </div>
      </div>

      {/* Newsletter (Lista de Demonstração) */}
      <div className="bg-white rounded-2xl border border-stone-200 p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h3 className="text-base font-extrabold text-stone-900">
              Newsletter & Captura de Contatos (Demonstração)
            </h3>
            <p className="text-xs text-stone-500">
              Dados armazenados apenas localmente no navegador para demonstração do fluxo.
            </p>
          </div>
          <button
            type="button"
            onClick={exportSubscribersCsv}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-stone-200 text-xs font-bold text-stone-700 hover:bg-stone-50 cursor-pointer"
          >
            <Download size={14} />
            Exportar CSV ({subscribers.length})
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label className="block text-xs font-bold text-stone-700 mb-1">
              Título da Chamada
            </label>
            <input
              type="text"
              value={footer.newsletterTitle}
              onChange={(e) =>
                onChangeFooter({ ...footer, newsletterTitle: e.target.value })
              }
              className="w-full h-9 px-3 rounded-xl border border-stone-200 text-xs font-bold"
            />
          </div>
          <div>
            <label className="block text-xs font-bold text-stone-700 mb-1">
              Mensagem de Confirmação
            </label>
            <input
              type="text"
              value={footer.newsletterSuccessMessage}
              onChange={(e) =>
                onChangeFooter({
                  ...footer,
                  newsletterSuccessMessage: e.target.value,
                })
              }
              className="w-full h-9 px-3 rounded-xl border border-stone-200 text-xs"
            />
          </div>
        </div>

        <div className="overflow-x-auto border border-stone-200 rounded-xl">
          <table className="w-full text-left text-xs">
            <thead className="bg-stone-50 text-stone-500 font-bold border-b border-stone-200">
              <tr>
                <th className="px-3.5 py-2.5">E-mail (Demo)</th>
                <th className="px-3.5 py-2.5">Origem</th>
                <th className="px-3.5 py-2.5">Data</th>
                <th className="px-3.5 py-2.5 text-right">Ação</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-stone-100">
              {subscribers.map((sub) => (
                <tr key={sub.id}>
                  <td className="px-3.5 py-2.5 font-semibold text-stone-800">
                    {sub.email}
                  </td>
                  <td className="px-3.5 py-2.5 text-stone-500">{sub.origin}</td>
                  <td className="px-3.5 py-2.5 text-stone-500">
                    {new Date(sub.subscribedAt).toLocaleDateString('pt-BR')}
                  </td>
                  <td className="px-3.5 py-2.5 text-right">
                    <button
                      type="button"
                      onClick={() => ContentService.removeNewsletterSubscriber(sub.id)}
                      className="text-red-600 hover:underline font-semibold cursor-pointer"
                    >
                      Remover
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
