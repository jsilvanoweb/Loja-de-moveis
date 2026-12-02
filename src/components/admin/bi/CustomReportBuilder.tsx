import { useState } from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Line,
  LineChart,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { Copy, Database, Plus, Save, ShieldCheck, Trash2 } from 'lucide-react';
import {
  useBiMutationHelper,
  useCustomReportsQuery,
  useExecuteCustomReportQuery,
} from '../../../hooks/useBi';
import { LARAVEL_BI_CONTRACT, ReportService } from '../../../services/reportService';
import { formatCentsBRL } from '../../../services/installmentCalculator';
import { useToast } from '../../../contexts/ToastContext';
import type {
  BiDateRange,
  CustomReportConfig,
  CustomReportSource,
  CustomReportVizType,
} from '../../../types/bi';
import { ReportFilters } from './ReportFilters';
import { ReportExport } from './ReportExport';

interface CustomReportBuilderProps {
  range: BiDateRange;
  onChangeRange: (next: BiDateRange) => void;
}

const PIE_COLORS = ['#103b24', '#0284c7', '#e5b528', '#ea580c', '#7c3aed', '#64748b'];

export function CustomReportBuilder({
  range,
  onChangeRange,
}: CustomReportBuilderProps) {
  const { showToast } = useToast();
  const mutate = useBiMutationHelper();
  const { data: savedReports = [] } = useCustomReportsQuery();

  const [editing, setEditing] = useState<CustomReportConfig>(
    () =>
      savedReports[0] ?? {
        id: `crep-${Date.now()}`,
        name: 'Novo Relatório Personalizado',
        description: 'Consulta declarativa segura sobre os módulos da loja.',
        source: 'orders',
        metricKey: 'revenue',
        dimensionKey: 'payment_method',
        vizType: 'bar',
        sortDirection: 'desc',
        limit: 10,
        updatedAt: new Date().toISOString(),
      }
  );

  const { data: rows = [] } = useExecuteCustomReportQuery(editing, range);

  async function handleSaveReport() {
    await mutate.mutateAsync(() => ReportService.saveCustomReport(editing));
    showToast(`Relatório "${editing.name}" salvo!`, 'success');
  }

  async function handleDuplicateReport() {
    const copy: CustomReportConfig = {
      ...editing,
      id: `crep-${Date.now()}`,
      name: `${editing.name} (Cópia)`,
    };
    await mutate.mutateAsync(() => ReportService.saveCustomReport(copy));
    setEditing(copy);
    showToast('Relatório duplicado!', 'info');
  }

  async function handleDeleteReport(id: string) {
    await mutate.mutateAsync(() => ReportService.deleteCustomReport(id));
    showToast('Relatório excluído.', 'info');
  }

  return (
    <div className="space-y-6">
      <div className="rounded-2xl bg-emerald-50 border border-emerald-200 p-4 flex items-center gap-2.5 text-xs text-emerald-950">
        <ShieldCheck size={17} className="text-emerald-700 shrink-0" />
        <span>
          <strong>Construtor Seguro (Sem SQL Arbitrário):</strong> As consultas utilizam exclusivamente fontes, métricas e dimensões pré-aprovadas, prontas para validação por FormRequest no backend Laravel + MySQL 8.4.
        </span>
      </div>

      <ReportFilters range={range} onChange={onChangeRange} />

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        {/* Lista de relatórios salvos */}
        <div className="lg:col-span-4 bg-white rounded-2xl border border-stone-200 p-4 space-y-3">
          <div className="flex items-center justify-between">
            <h4 className="text-sm font-extrabold text-stone-900">
              Relatórios Salvos ({savedReports.length})
            </h4>
            <button
              type="button"
              onClick={() =>
                setEditing({
                  id: `crep-${Date.now()}`,
                  name: 'Novo Relatório Personalizado',
                  description: 'Configuração personalizada',
                  source: 'orders',
                  metricKey: 'revenue',
                  dimensionKey: 'category',
                  vizType: 'bar',
                  sortDirection: 'desc',
                  limit: 10,
                  updatedAt: new Date().toISOString(),
                })
              }
              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-brand-900 text-white text-xs font-bold cursor-pointer"
            >
              <Plus size={13} /> Novo
            </button>
          </div>

          <div className="space-y-2">
            {savedReports.map((rep) => (
              <div
                key={rep.id}
                onClick={() => setEditing(rep)}
                className={`p-3 rounded-xl border cursor-pointer transition-all ${
                  editing.id === rep.id
                    ? 'border-brand-900 bg-brand-50'
                    : 'border-stone-200 hover:border-stone-300'
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-extrabold text-stone-900">
                    {rep.name}
                  </span>
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      handleDeleteReport(rep.id);
                    }}
                    className="p-1 rounded text-red-600 hover:bg-red-50"
                  >
                    <Trash2 size={13} />
                  </button>
                </div>
                <p className="text-[11px] text-stone-500 mt-0.5">{rep.description}</p>
              </div>
            ))}
          </div>
        </div>

        {/* Configurador e Visualização */}
        <div className="lg:col-span-8 space-y-5">
          <div className="bg-white rounded-2xl border border-stone-200 p-5 space-y-4 shadow-xs">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-stone-100 pb-3">
              <h4 className="text-sm font-extrabold text-stone-900">
                Configuração do Relatório
              </h4>
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={handleDuplicateReport}
                  className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl border border-stone-200 text-xs font-bold text-stone-700 cursor-pointer"
                >
                  <Copy size={13} /> Duplicar
                </button>
                <button
                  type="button"
                  onClick={handleSaveReport}
                  className="inline-flex items-center gap-1 px-3.5 py-1.5 rounded-xl bg-brand-900 text-white text-xs font-bold cursor-pointer"
                >
                  <Save size={13} /> Salvar
                </button>
                <ReportExport
                  filenameBase={`relatorio-custom-${editing.id}`}
                  reportTitle={editing.name}
                  periodLabel={`${range.startDate} até ${range.endDate}`}
                  headers={['Dimensão', 'Qtd', 'Faturamento', 'Lucro Bruto', 'Indicador']}
                  rows={rows.map((r) => [
                    r.label,
                    r.count,
                    formatCentsBRL(r.revenueCents),
                    formatCentsBRL(r.profitCents),
                    r.displayValue,
                  ])}
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 text-xs">
              <div className="sm:col-span-2">
                <label className="block font-bold mb-1">Nome do Relatório</label>
                <input
                  type="text"
                  value={editing.name}
                  onChange={(e) => setEditing({ ...editing, name: e.target.value })}
                  className="w-full h-9 px-3 rounded-xl border border-stone-200 font-bold"
                />
              </div>
              <div>
                <label className="block font-bold mb-1">Visualização</label>
                <select
                  value={editing.vizType}
                  onChange={(e) =>
                    setEditing({
                      ...editing,
                      vizType: e.target.value as CustomReportVizType,
                    })
                  }
                  className="w-full h-9 px-2.5 rounded-xl border border-stone-200 font-bold"
                >
                  <option value="bar">Gráfico de Barras</option>
                  <option value="line">Gráfico de Linhas</option>
                  <option value="pie">Gráfico de Pizza</option>
                  <option value="table">Tabela Detalhada</option>
                  <option value="kpi">Indicadores Numéricos</option>
                </select>
              </div>
              <div>
                <label className="block font-bold mb-1">Fonte de Dados</label>
                <select
                  value={editing.source}
                  onChange={(e) =>
                    setEditing({
                      ...editing,
                      source: e.target.value as CustomReportSource,
                    })
                  }
                  className="w-full h-9 px-2.5 rounded-xl border border-stone-200"
                >
                  <option value="orders">Pedidos e Vendas</option>
                  <option value="products">Produtos</option>
                  <option value="categories">Categorias</option>
                  <option value="customers">Clientes</option>
                  <option value="payments">Pagamentos</option>
                  <option value="deliveries">Entregas</option>
                </select>
              </div>
              <div>
                <label className="block font-bold mb-1">Indicador (Métrica)</label>
                <select
                  value={editing.metricKey}
                  onChange={(e) =>
                    setEditing({
                      ...editing,
                      metricKey: e.target.value as CustomReportConfig['metricKey'],
                    })
                  }
                  className="w-full h-9 px-2.5 rounded-xl border border-stone-200"
                >
                  <option value="revenue">Receita / Valor</option>
                  <option value="profit">Lucro Bruto</option>
                  <option value="count">Quantidade / Volume</option>
                  <option value="average_ticket">Ticket Médio</option>
                  <option value="cost">Custos / Taxas</option>
                </select>
              </div>
              <div>
                <label className="block font-bold mb-1">Agrupar por (Dimensão)</label>
                <select
                  value={editing.dimensionKey}
                  onChange={(e) =>
                    setEditing({
                      ...editing,
                      dimensionKey: e.target.value as CustomReportConfig['dimensionKey'],
                    })
                  }
                  className="w-full h-9 px-2.5 rounded-xl border border-stone-200"
                >
                  <option value="payment_method">Forma de Pagamento</option>
                  <option value="channel">Canal de Venda</option>
                  <option value="category">Categoria</option>
                  <option value="status">Situação / Segmento</option>
                  <option value="month">Mês</option>
                </select>
              </div>
            </div>
          </div>

          {/* Resultado Renderizado */}
          <div className="bg-white rounded-2xl border border-stone-200 p-5 shadow-xs space-y-4">
            <h4 className="text-sm font-extrabold text-stone-900">
              Resultado: {editing.name}
            </h4>

            {editing.vizType === 'bar' && (
              <div className="h-64">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={rows}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#e7e5e4" />
                    <XAxis dataKey="label" tick={{ fontSize: 11 }} />
                    <YAxis tick={{ fontSize: 11 }} />
                    <Tooltip />
                    <Bar dataKey="chartNumeric" name={editing.metricKey} fill="#103b24" radius={[6, 6, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            )}

            {editing.vizType === 'line' && (
              <div className="h-64">
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart data={rows}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#e7e5e4" />
                    <XAxis dataKey="label" tick={{ fontSize: 11 }} />
                    <YAxis tick={{ fontSize: 11 }} />
                    <Tooltip />
                    <Line type="monotone" dataKey="chartNumeric" stroke="#103b24" strokeWidth={2.5} />
                  </LineChart>
                </ResponsiveContainer>
              </div>
            )}

            {editing.vizType === 'pie' && (
              <div className="h-64">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie data={rows} dataKey="chartNumeric" nameKey="label" outerRadius={85}>
                      {rows.map((r, i) => (
                        <Cell key={r.label} fill={PIE_COLORS[i % PIE_COLORS.length]} />
                      ))}
                    </Pie>
                    <Tooltip />
                  </PieChart>
                </ResponsiveContainer>
              </div>
            )}

            {editing.vizType === 'kpi' && (
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                {rows.map((r) => (
                  <div key={r.label} className="p-4 rounded-xl bg-stone-50 border border-stone-200">
                    <p className="text-xs font-bold text-stone-500">{r.label}</p>
                    <p className="text-lg font-extrabold text-brand-900 mt-1">
                      {r.displayValue}
                    </p>
                  </div>
                ))}
              </div>
            )}

            <table className="w-full text-left text-xs border-t border-stone-200">
              <thead className="bg-stone-50 text-stone-500 font-bold border-b border-stone-200">
                <tr>
                  <th className="px-4 py-2.5">Agrupamento</th>
                  <th className="px-4 py-2.5">Qtd</th>
                  <th className="px-4 py-2.5">Receita</th>
                  <th className="px-4 py-2.5">Lucro</th>
                  <th className="px-4 py-2.5 text-right">Valor Principal</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-stone-100">
                {rows.map((r) => (
                  <tr key={r.label}>
                    <td className="px-4 py-2.5 font-bold text-stone-900">{r.label}</td>
                    <td className="px-4 py-2.5">{r.count}</td>
                    <td className="px-4 py-2.5">{formatCentsBRL(r.revenueCents)}</td>
                    <td className="px-4 py-2.5 text-emerald-700 font-bold">
                      {formatCentsBRL(r.profitCents)}
                    </td>
                    <td className="px-4 py-2.5 text-right font-extrabold text-brand-900">
                      {r.displayValue}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      {/* Preparação Laravel + MySQL 8.4 */}
      <div className="bg-white rounded-2xl border border-stone-200 p-5 space-y-3 shadow-xs">
        <h4 className="text-sm font-extrabold text-stone-900 flex items-center gap-2">
          <Database size={16} className="text-brand-800" />
          Arquitetura de BI Preparada para Laravel API + MySQL 8.4
        </h4>
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 text-[11px]">
          <div className="rounded-xl bg-stone-50 border border-stone-200 p-3 font-mono space-y-1">
            {Object.values(LARAVEL_BI_CONTRACT.endpoints).map((ep) => (
              <p key={ep}>{ep}</p>
            ))}
          </div>
          <ul className="rounded-xl bg-stone-50 border border-stone-200 p-3 list-disc pl-6 space-y-1.5 text-stone-600">
            {LARAVEL_BI_CONTRACT.architectureNotes.map((n) => (
              <li key={n}>{n}</li>
            ))}
          </ul>
        </div>
      </div>
    </div>
  );
}
