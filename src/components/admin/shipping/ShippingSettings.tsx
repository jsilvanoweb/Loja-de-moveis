import { PlugZap, ShieldCheck } from 'lucide-react';
import type {
  CommercialShippingSettings,
  LogisticsIntegrationConfig,
  LogisticsIntegrationId,
} from '../../../types/shipping';

interface ShippingSettingsProps {
  integrations: LogisticsIntegrationConfig[];
  settings: CommercialShippingSettings;
  onUpdateIntegration: (
    id: LogisticsIntegrationId,
    updates: {
      environment?: 'demonstracao' | 'sandbox' | 'producao';
      activeInDemo?: boolean;
    }
  ) => void;
  onUpdateSettings: (patch: Partial<CommercialShippingSettings>) => void;
}

export function ShippingSettings({
  integrations,
  settings,
  onUpdateIntegration,
  onUpdateSettings,
}: ShippingSettingsProps) {
  return (
    <div className="space-y-5 text-xs">
      <div className="bg-amber-50 border border-amber-200 rounded-2xl p-4 text-amber-950 flex items-start gap-3">
        <ShieldCheck className="w-5 h-5 text-amber-700 shrink-0 mt-0.5" />
        <div>
          <p className="font-extrabold text-sm">
            Integrações Logísticas Futuras (Correios, Melhor Envio, Frenet,
            Jadlog e APIs Externas)
          </p>
          <p className="mt-1 text-amber-900">
            Todas as conexões abaixo estão marcadas como{' '}
            <strong>Não conectadas (Demonstração)</strong>. Tokens, credenciais
            e contratos de frete nunca são armazenados no frontend — a
            comunicação real será feita pelo backend Laravel.
          </p>
        </div>
      </div>

      <div className="bg-white rounded-2xl border border-stone-200/80 p-5 space-y-3 shadow-xs">
        <h3 className="text-sm font-extrabold text-brand-950">
          Endereço Institucional para Retirada na Loja
        </h3>
        <div className="flex flex-col sm:flex-row gap-2">
          <input
            value={settings.storePickupAddress}
            onChange={(e) =>
              onUpdateSettings({ storePickupAddress: e.target.value })
            }
            className="flex-1 h-9 px-3 rounded-xl border border-stone-200"
          />
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {integrations.map((int) => (
          <div
            key={int.id}
            className="bg-white rounded-2xl border border-stone-200/80 p-5 shadow-xs space-y-3"
          >
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-brand-900 text-gold-400 font-extrabold flex items-center justify-center shrink-0">
                  {int.shortLabel}
                </div>
                <div>
                  <h4 className="text-sm font-extrabold text-brand-950">
                    {int.name}
                  </h4>
                  <span className="inline-block mt-1 px-2 py-0.5 rounded-full bg-stone-100 border border-stone-200 text-stone-700 text-[10px] font-bold">
                    Não conectado (Demonstração)
                  </span>
                </div>
              </div>
              <button
                type="button"
                onClick={() =>
                  onUpdateIntegration(int.id, {
                    activeInDemo: !int.activeInDemo,
                  })
                }
                className={`px-2.5 py-1 rounded-lg font-bold border inline-flex items-center gap-1 ${
                  int.activeInDemo
                    ? 'bg-emerald-50 border-emerald-200 text-emerald-700'
                    : 'bg-stone-50 border-stone-200 text-stone-500'
                }`}
              >
                <PlugZap className="w-3.5 h-3.5" />
                {int.activeInDemo ? 'Habilitado (Demo)' : 'Desabilitado'}
              </button>
            </div>
            <p className="text-stone-600">{int.description}</p>
            <div className="p-2.5 rounded-xl bg-stone-50 border border-stone-200 font-mono text-[11px] text-stone-600">
              Endpoint Laravel futuro: {int.endpointHint}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
