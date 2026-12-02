import { useState, type FormEvent } from 'react';
import { Database, History, Shield, Sliders } from 'lucide-react';
import { LARAVEL_FINANCE_CONTRACT } from '../../../data/financeSeed';
import {
  useFinanceAuditQuery,
  useFinanceMutationHelper,
  useFinancialSettingsQuery,
} from '../../../hooks/useFinance';
import { FinanceService } from '../../../services/financeService';
import { useToast } from '../../../contexts/ToastContext';

export function FinanceSettingsAudit() {
  const { showToast } = useToast();
  const mutate = useFinanceMutationHelper();
  const { data: settings } = useFinancialSettingsQuery();
  const { data: auditLogs = [] } = useFinanceAuditQuery();

  const [segmentLabel, setSegmentLabel] = useState(settings?.segmentLabel ?? '');
  const [lowMarginPct, setLowMarginPct] = useState(
    String(settings?.lowMarginThresholdPercent ?? 18)
  );
  const [nearDueDays, setNearDueDays] = useState(
    String(settings?.nearDueDaysAlert ?? 7)
  );

  async function handleSaveSettings(e: FormEvent) {
    e.preventDefault();
    if (!settings) return;
    await mutate.mutateAsync(() =>
      FinanceService.saveSettings({
        ...settings,
        segmentLabel: segmentLabel || settings.segmentLabel,
        lowMarginThresholdPercent: Number(lowMarginPct) || 18,
        nearDueDaysAlert: Number(nearDueDays) || 7,
      })
    );
    showToast('Parâmetros financeiros atualizados!', 'success');
  }

  return (
    <div className="space-y-6">
      <form
        onSubmit={handleSaveSettings}
        className="bg-white rounded-2xl border border-stone-200 p-6 space-y-4 shadow-xs"
      >
        <h3 className="text-base font-extrabold text-stone-900 flex items-center gap-2">
          <Sliders size={17} className="text-brand-800" />
          Parâmetros Comerciais & Independência de Segmento
        </h3>
        <p className="text-xs text-stone-500">
          O núcleo financeiro funciona para qualquer segmento comercial (móveis, moda, eletrônicos ou varejo geral), com regras centralizadas em centavos.
        </p>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-xs">
          <div>
            <label className="block font-bold mb-1">Segmento Operacional da Loja</label>
            <input
              type="text"
              value={segmentLabel || settings?.segmentLabel || ''}
              onChange={(e) => setSegmentLabel(e.target.value)}
              className="w-full h-10 px-3 rounded-xl border border-stone-200"
            />
          </div>
          <div>
            <label className="block font-bold mb-1">Alerta Margem Mínima (%)</label>
            <input
              type="number"
              value={lowMarginPct}
              onChange={(e) => setLowMarginPct(e.target.value)}
              className="w-full h-10 px-3 rounded-xl border border-stone-200 font-bold"
            />
          </div>
          <div>
            <label className="block font-bold mb-1">Dias Antecedência Alerta Venc.</label>
            <input
              type="number"
              value={nearDueDays}
              onChange={(e) => setNearDueDays(e.target.value)}
              className="w-full h-10 px-3 rounded-xl border border-stone-200 font-bold"
            />
          </div>
        </div>
        <div className="flex justify-end">
          <button
            type="submit"
            className="px-5 py-2.5 rounded-xl bg-brand-900 text-white text-xs font-bold cursor-pointer"
          >
            Salvar Configurações Financeiras
          </button>
        </div>
      </form>

      {/* Matriz de Permissões Previstas (Backend Laravel Policies) */}
      {settings && (
        <div className="bg-white rounded-2xl border border-stone-200 p-6 space-y-4 shadow-xs">
          <h4 className="text-sm font-extrabold text-stone-900 flex items-center gap-2">
            <Shield size={16} className="text-brand-800" />
            Matriz de Permissões Preparada para Backend Laravel (RBAC)
          </h4>
          <p className="text-xs text-stone-500">
            Nota de segurança: Ocultação de interface no frontend não substitui autorização; todas as permissões abaixo serão validadas por Policies/Gates no Laravel API.
          </p>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs">
            {settings.permissionsMatrixPreview.map((perm) => (
              <div
                key={perm.key}
                className="p-3 rounded-xl border border-stone-200 bg-stone-50 flex items-center justify-between gap-2"
              >
                <div>
                  <p className="font-bold text-stone-900">{perm.label}</p>
                  <p className="font-mono text-[10px] text-stone-400">{perm.key}</p>
                </div>
                <div className="flex flex-wrap gap-1 justify-end">
                  {perm.roles.map((r) => (
                    <span
                      key={r}
                      className="px-2 py-0.5 rounded-full bg-white border border-stone-200 text-[10px] font-bold"
                    >
                      {r}
                    </span>
                  ))}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Trilha de Auditoria */}
      <div className="bg-white rounded-2xl border border-stone-200 overflow-hidden shadow-xs">
        <div className="px-5 py-4 border-b border-stone-200 flex items-center gap-2">
          <History size={16} className="text-brand-800" />
          <h4 className="text-sm font-extrabold text-stone-900">
            Histórico de Auditoria Financeira (Demo — {auditLogs.length})
          </h4>
        </div>
        <div className="overflow-x-auto max-h-80">
          <table className="w-full text-left text-xs">
            <thead className="bg-stone-50 border-b border-stone-200 text-stone-500 font-bold">
              <tr>
                <th className="px-4 py-2.5">Data/Hora</th>
                <th className="px-4 py-2.5">Responsável</th>
                <th className="px-4 py-2.5">Operação</th>
                <th className="px-4 py-2.5">Resumo</th>
                <th className="px-4 py-2.5">Motivo</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-stone-100">
              {auditLogs.map((log) => (
                <tr key={log.id}>
                  <td className="px-4 py-2.5 font-mono text-stone-500 whitespace-nowrap">
                    {log.timestamp.replace('T', ' ')}
                  </td>
                  <td className="px-4 py-2.5 font-semibold">{log.actor}</td>
                  <td className="px-4 py-2.5">
                    <span className="px-2 py-0.5 rounded-full bg-stone-100 font-mono text-[10px] font-bold">
                      {log.actionType}
                    </span>
                  </td>
                  <td className="px-4 py-2.5 text-stone-900">{log.newValueSummary}</td>
                  <td className="px-4 py-2.5 text-stone-500">{log.reason || '—'}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Contrato Laravel API + MySQL 8.4 */}
      <div className="bg-white rounded-2xl border border-stone-200 p-6 space-y-3 shadow-xs">
        <h4 className="text-sm font-extrabold text-stone-900 flex items-center gap-2">
          <Database size={16} className="text-brand-800" />
          Contrato Preparado para Laravel API + MySQL 8.4
        </h4>
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 text-[11px]">
          <div className="rounded-xl bg-stone-50 border border-stone-200 p-3.5 font-mono space-y-1">
            <p className="font-sans font-bold text-stone-800 mb-1">Endpoints Previstos</p>
            {Object.values(LARAVEL_FINANCE_CONTRACT.endpoints).map((ep) => (
              <p key={ep}>{ep}</p>
            ))}
          </div>
          <div className="rounded-xl bg-stone-50 border border-stone-200 p-3.5 space-y-2">
            <p className="font-bold text-stone-800">Tabelas & Garantias Transacionais</p>
            <div className="flex flex-wrap gap-1">
              {LARAVEL_FINANCE_CONTRACT.tables.map((t) => (
                <span
                  key={t}
                  className="px-2 py-0.5 rounded bg-white border border-stone-200 font-mono"
                >
                  {t}
                </span>
              ))}
            </div>
            <ul className="list-disc pl-4 space-y-1 text-stone-600">
              {LARAVEL_FINANCE_CONTRACT.securityRules.map((rule) => (
                <li key={rule}>{rule}</li>
              ))}
            </ul>
          </div>
        </div>
      </div>
    </div>
  );
}
