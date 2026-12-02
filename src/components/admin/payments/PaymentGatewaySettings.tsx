import { useState } from 'react';
import {
  CheckCircle2,
  PlugZap,
  Server,
  Settings,
  ShieldCheck,
  X,
} from 'lucide-react';
import type {
  GatewayEnvironmentMode,
  PaymentGatewayConfig,
  PaymentGatewayId,
  PaymentMethodConfig,
} from '../../../types/payment';

interface PaymentGatewaySettingsProps {
  gateways: PaymentGatewayConfig[];
  methods: PaymentMethodConfig[];
  onUpdateGateway: (
    id: PaymentGatewayId,
    updates: {
      environment?: GatewayEnvironmentMode;
      activeInDemo?: boolean;
      notes?: string;
    }
  ) => void;
}

export function PaymentGatewaySettings({
  gateways,
  methods,
  onUpdateGateway,
}: PaymentGatewaySettingsProps) {
  const [configuring, setConfiguring] = useState<PaymentGatewayConfig | null>(
    null
  );
  const [envDraft, setEnvDraft] =
    useState<GatewayEnvironmentMode>('demonstracao');
  const [activeDraft, setActiveDraft] = useState(true);
  const [notesDraft, setNotesDraft] = useState('');

  const openModal = (gw: PaymentGatewayConfig) => {
    setConfiguring(gw);
    setEnvDraft(gw.environment);
    setActiveDraft(gw.activeInDemo);
    setNotesDraft(gw.notes);
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    if (!configuring) return;
    onUpdateGateway(configuring.id, {
      environment: envDraft,
      activeInDemo: activeDraft,
      notes: notesDraft,
    });
    setConfiguring(null);
  };

  return (
    <div className="space-y-5">
      {/* Aviso de Segurança */}
      <div className="bg-amber-50 border border-amber-200 rounded-2xl p-4 text-xs text-amber-950 flex items-start gap-3">
        <ShieldCheck className="w-5 h-5 text-amber-700 shrink-0 mt-0.5" />
        <div>
          <p className="font-extrabold">
            Segurança de Credenciais e Webhooks (Preparação Backend Laravel)
          </p>
          <p className="mt-1 text-amber-900">
            Todas as integrações abaixo estão identificadas como{' '}
            <strong>Não conectadas (Ambiente demonstrativo)</strong>. Tokens
            privados, chaves secretas, certificados e validação de webhooks{' '}
            <strong>nunca são armazenados no navegador</strong> — serão
            configurados exclusivamente no backend Laravel + MySQL 8.4.
          </p>
        </div>
      </div>

      {/* Cards de Intermediadores */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {gateways.map((gw) => (
          <div
            key={gw.id}
            className="bg-white rounded-2xl border border-stone-200/80 p-5 shadow-xs flex flex-col justify-between gap-4"
          >
            <div className="space-y-3">
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-center gap-3">
                  <div className="w-11 h-11 rounded-xl bg-brand-900 text-gold-400 font-extrabold text-sm flex items-center justify-center shrink-0">
                    {gw.shortLabel}
                  </div>
                  <div>
                    <h3 className="text-sm font-extrabold text-brand-950">
                      {gw.name}
                    </h3>
                    <div className="flex flex-wrap items-center gap-1.5 mt-1">
                      <span className="px-2 py-0.5 rounded-full bg-stone-100 border border-stone-200 text-stone-700 text-[10px] font-bold">
                        Não conectado (Demonstração)
                      </span>
                      <span className="px-2 py-0.5 rounded-full bg-sky-50 border border-sky-200 text-sky-800 text-[10px] font-bold uppercase">
                        Ambiente: {gw.environment}
                      </span>
                    </div>
                  </div>
                </div>
              </div>

              <p className="text-xs text-stone-600">{gw.description}</p>

              <div>
                <span className="text-[11px] font-bold text-stone-500 block mb-1">
                  Formas compatíveis:
                </span>
                <div className="flex flex-wrap gap-1.5">
                  {gw.compatibleMethods.map((code) => {
                    const label =
                      methods.find((m) => m.code === code)?.displayName ?? code;
                    return (
                      <span
                        key={code}
                        className="px-2 py-0.5 rounded-md bg-cream-50 border border-stone-200 text-[11px] font-semibold text-brand-900"
                      >
                        {label}
                      </span>
                    );
                  })}
                </div>
              </div>

              <div className="p-2.5 rounded-xl bg-stone-50 border border-stone-200/70 text-[11px] text-stone-600 font-mono">
                Webhook futuro: {gw.webhookEndpointHint}
              </div>
            </div>

            <div className="flex items-center justify-between pt-3 border-t border-stone-100 text-xs">
              <span
                className={`inline-flex items-center gap-1 font-bold ${
                  gw.activeInDemo ? 'text-emerald-700' : 'text-stone-400'
                }`}
              >
                <PlugZap className="w-3.5 h-3.5" />
                {gw.activeInDemo
                  ? 'Habilitado para simulações'
                  : 'Desabilitado na prévia'}
              </span>

              <button
                type="button"
                onClick={() => openModal(gw)}
                className="h-9 px-3.5 rounded-xl bg-brand-900 hover:bg-brand-950 text-white font-bold inline-flex items-center gap-1.5"
              >
                <Settings className="w-3.5 h-3.5" />
                Configurar
              </button>
            </div>
          </div>
        ))}
      </div>

      {/* Modal Configuração Segura */}
      {configuring && (
        <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-lg w-full shadow-2xl border border-stone-200 overflow-hidden">
            <div className="px-5 py-4 bg-brand-950 text-white flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Server className="w-4 h-4 text-gold-400" />
                <h3 className="text-sm font-bold">
                  Configurar {configuring.name} (Prévia)
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setConfiguring(null)}
                className="p-1.5 rounded-lg hover:bg-white/10"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleSave} className="p-5 space-y-4 text-xs">
              <div className="p-3 rounded-xl bg-sky-50 border border-sky-200 text-sky-900">
                Por segurança, tokens de API (Public Key / Access Token / Webhook
                Secret) serão configurados exclusivamente no servidor Laravel.
              </div>

              <div>
                <label className="block font-bold text-stone-700 mb-1">
                  Ambiente pretendido
                </label>
                <select
                  value={envDraft}
                  onChange={(e) =>
                    setEnvDraft(e.target.value as GatewayEnvironmentMode)
                  }
                  className="w-full h-10 px-3 rounded-xl border border-stone-200 font-semibold"
                >
                  <option value="demonstracao">
                    Demonstração Frontend (Atual)
                  </option>
                  <option value="sandbox">
                    Sandbox / Testes (Aguardando Laravel)
                  </option>
                  <option value="producao">
                    Produção (Aguardando Laravel + SSL)
                  </option>
                </select>
              </div>

              <label className="flex items-center gap-2 font-bold text-brand-950 cursor-pointer">
                <input
                  type="checkbox"
                  checked={activeDraft}
                  onChange={(e) => setActiveDraft(e.target.checked)}
                />
                Exibir como provedor ativo nas simulações demonstrativas
              </label>

              <div>
                <label className="block font-bold text-stone-700 mb-1">
                  Anotações técnicas de integração
                </label>
                <textarea
                  rows={3}
                  value={notesDraft}
                  onChange={(e) => setNotesDraft(e.target.value)}
                  className="w-full rounded-xl border border-stone-200 p-2.5"
                />
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setConfiguring(null)}
                  className="h-9 px-4 rounded-xl border border-stone-200 font-semibold text-stone-600"
                >
                  Fechar
                </button>
                <button
                  type="submit"
                  className="h-9 px-4 rounded-xl bg-brand-900 text-white font-bold inline-flex items-center gap-1.5"
                >
                  <CheckCircle2 className="w-4 h-4" />
                  Salvar configuração
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
