import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  Line,
  LineChart,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { Calendar } from 'lucide-react';
import { PERIOD_FILTER_OPTIONS } from '../../data/adminData';
import type { AdminChartsBundle, AdminPeriodFilter } from '../../types/admin';
import { formatCurrencyBRL } from '../../utils/formatters';

interface SalesChartsProps {
  charts?: AdminChartsBundle;
  period: AdminPeriodFilter;
  onPeriodChange: (period: AdminPeriodFilter) => void;
  isLoading?: boolean;
}

function currencyAxisTick(value: number) {
  if (value >= 1000) {
    return `R$${Math.round(value / 1000)}k`;
  }
  return `R$${value}`;
}

export function SalesCharts({
  charts,
  period,
  onPeriodChange,
  isLoading = false,
}: SalesChartsProps) {
  return (
    <section className="space-y-5">
      {/* Cabeçalho e Filtros de Período */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 bg-white rounded-2xl border border-stone-200/80 p-4 shadow-xs">
        <div className="flex items-center gap-2.5">
          <div className="w-9 h-9 rounded-xl bg-brand-50 text-brand-900 flex items-center justify-center shrink-0">
            <Calendar size={18} />
          </div>
          <div>
            <h2 className="text-sm sm:text-base font-extrabold text-stone-900">
              Desempenho Comercial e Gráficos
            </h2>
            <p className="text-xs text-stone-500">
              Visualização demonstrativa filtrada por período selecionado
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-1.5" role="group" aria-label="Filtro de período">
          {PERIOD_FILTER_OPTIONS.map((opt) => {
            const active = opt.value === period;
            return (
              <button
                key={opt.value}
                type="button"
                onClick={() => onPeriodChange(opt.value)}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-all cursor-pointer ${
                  active
                    ? 'bg-brand-900 text-white shadow-xs'
                    : 'bg-stone-100 text-stone-600 hover:bg-brand-50 hover:text-brand-900'
                }`}
              >
                {opt.label}
              </button>
            );
          })}
        </div>
      </div>

      {isLoading || !charts ? (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
          {Array.from({ length: 6 }).map((_, idx) => (
            <div
              key={idx}
              className="bg-white rounded-2xl border border-stone-200/80 p-5 h-72 animate-pulse"
            >
              <div className="h-4 w-44 bg-stone-200 rounded mb-4" />
              <div className="h-52 w-full bg-stone-100 rounded-xl" />
            </div>
          ))}
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
          {/* 1. Gráfico de Faturamento */}
          <div className="lg:col-span-7 bg-white rounded-2xl border border-stone-200/80 p-5 shadow-xs">
            <div className="mb-4">
              <h3 className="text-sm font-extrabold text-stone-900">
                Gráfico de Faturamento
              </h3>
              <p className="text-xs text-stone-500">
                Receita estimada vs. meta planejada (dados demonstrativos)
              </p>
            </div>
            <div className="h-64 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={charts.revenueSeries}>
                  <defs>
                    <linearGradient id="revGrad" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#103b24" stopOpacity={0.28} />
                      <stop offset="95%" stopColor="#103b24" stopOpacity={0.02} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke="#e7e5e4" />
                  <XAxis dataKey="label" stroke="#78716c" fontSize={12} />
                  <YAxis stroke="#78716c" fontSize={11} tickFormatter={currencyAxisTick} />
                  <Tooltip
                    formatter={(value: number, name: string) => [
                      formatCurrencyBRL(value),
                      name === 'faturamento' ? 'Faturamento' : 'Meta',
                    ]}
                  />
                  <Legend
                    formatter={(val) => (val === 'faturamento' ? 'Faturamento' : 'Meta')}
                  />
                  <Area
                    type="monotone"
                    dataKey="faturamento"
                    stroke="#103b24"
                    strokeWidth={2.5}
                    fill="url(#revGrad)"
                  />
                  <Area
                    type="monotone"
                    dataKey="meta"
                    stroke="#e5b528"
                    strokeWidth={2}
                    strokeDasharray="4 4"
                    fill="transparent"
                  />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          </div>

          {/* 2. Pedidos por Situação */}
          <div className="lg:col-span-5 bg-white rounded-2xl border border-stone-200/80 p-5 shadow-xs">
            <div className="mb-4">
              <h3 className="text-sm font-extrabold text-stone-900">
                Pedidos por Situação
              </h3>
              <p className="text-xs text-stone-500">
                Distribuição operacional dos pedidos simulados
              </p>
            </div>
            <div className="h-64 w-full flex flex-col sm:flex-row items-center">
              <div className="w-full sm:w-3/5 h-52 sm:h-full">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={charts.ordersByStatus}
                      dataKey="quantidade"
                      nameKey="status"
                      innerRadius={48}
                      outerRadius={78}
                      paddingAngle={3}
                    >
                      {charts.ordersByStatus.map((entry) => (
                        <Cell key={entry.status} fill={entry.color} />
                      ))}
                    </Pie>
                    <Tooltip
                      formatter={(value: number) => [`${value} pedidos`, 'Quantidade']}
                    />
                  </PieChart>
                </ResponsiveContainer>
              </div>
              <ul className="w-full sm:w-2/5 space-y-2 text-xs">
                {charts.ordersByStatus.map((item) => (
                  <li key={item.status} className="flex items-center justify-between gap-2">
                    <span className="inline-flex items-center gap-2 text-stone-700">
                      <span
                        className="w-2.5 h-2.5 rounded-full shrink-0"
                        style={{ backgroundColor: item.color }}
                      />
                      <span className="truncate">{item.status}</span>
                    </span>
                    <span className="font-bold text-stone-900">{item.quantidade}</span>
                  </li>
                ))}
              </ul>
            </div>
          </div>

          {/* 3. Vendas por Período */}
          <div className="lg:col-span-6 bg-white rounded-2xl border border-stone-200/80 p-5 shadow-xs">
            <div className="mb-4">
              <h3 className="text-sm font-extrabold text-stone-900">
                Vendas por Período
              </h3>
              <p className="text-xs text-stone-500">
                Volume financeiro apurado dentro do recorte selecionado
              </p>
            </div>
            <div className="h-60 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={charts.periodSales}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#e7e5e4" />
                  <XAxis dataKey="label" stroke="#78716c" fontSize={12} />
                  <YAxis stroke="#78716c" fontSize={11} tickFormatter={currencyAxisTick} />
                  <Tooltip
                    formatter={(value: number, name: string) => [
                      name === 'vendas' ? formatCurrencyBRL(value) : `${value} pedidos`,
                      name === 'vendas' ? 'Vendas' : 'Pedidos',
                    ]}
                  />
                  <Bar dataKey="vendas" fill="#164b2e" radius={[6, 6, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>

          {/* 4. Comparativo de Vendas Mensais */}
          <div className="lg:col-span-6 bg-white rounded-2xl border border-stone-200/80 p-5 shadow-xs">
            <div className="mb-4">
              <h3 className="text-sm font-extrabold text-stone-900">
                Comparativo de Vendas Mensais
              </h3>
              <p className="text-xs text-stone-500">
                Ciclo atual em comparação ao ciclo anterior
              </p>
            </div>
            <div className="h-60 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={charts.monthlyComparison}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#e7e5e4" />
                  <XAxis dataKey="mes" stroke="#78716c" fontSize={12} />
                  <YAxis stroke="#78716c" fontSize={11} tickFormatter={currencyAxisTick} />
                  <Tooltip
                    formatter={(value: number, name: string) => [
                      formatCurrencyBRL(value),
                      name === 'atual' ? 'Ano Atual' : 'Ano Anterior',
                    ]}
                  />
                  <Legend
                    formatter={(val) => (val === 'atual' ? 'Ano Atual' : 'Ano Anterior')}
                  />
                  <Line
                    type="monotone"
                    dataKey="atual"
                    stroke="#103b24"
                    strokeWidth={2.5}
                    dot={{ r: 4, fill: '#103b24' }}
                  />
                  <Line
                    type="monotone"
                    dataKey="anterior"
                    stroke="#9f6d43"
                    strokeWidth={2}
                    strokeDasharray="5 5"
                    dot={{ r: 3, fill: '#9f6d43' }}
                  />
                </LineChart>
              </ResponsiveContainer>
            </div>
          </div>

          {/* 5. Produtos Mais Vendidos */}
          <div className="lg:col-span-6 bg-white rounded-2xl border border-stone-200/80 p-5 shadow-xs">
            <div className="mb-4">
              <h3 className="text-sm font-extrabold text-stone-900">
                Produtos Mais Vendidos
              </h3>
              <p className="text-xs text-stone-500">
                Ranking demonstrativo por unidades movimentadas
              </p>
            </div>
            <div className="h-60 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={charts.topProducts} layout="vertical" margin={{ left: 12 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#e7e5e4" />
                  <XAxis type="number" stroke="#78716c" fontSize={12} />
                  <YAxis
                    type="category"
                    dataKey="nome"
                    width={125}
                    stroke="#57534e"
                    fontSize={11}
                  />
                  <Tooltip
                    formatter={(value: number) => [`${value} unidades`, 'Volume']}
                  />
                  <Bar dataKey="unidades" fill="#1f603d" radius={[0, 6, 6, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>

          {/* 6. Categorias com Maior Faturamento */}
          <div className="lg:col-span-6 bg-white rounded-2xl border border-stone-200/80 p-5 shadow-xs">
            <div className="mb-4">
              <h3 className="text-sm font-extrabold text-stone-900">
                Categorias com Maior Faturamento
              </h3>
              <p className="text-xs text-stone-500">
                Participação estimada por linha de móveis
              </p>
            </div>
            <div className="h-60 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={charts.categoryRevenue}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#e7e5e4" />
                  <XAxis dataKey="categoria" stroke="#78716c" fontSize={11} />
                  <YAxis stroke="#78716c" fontSize={11} tickFormatter={currencyAxisTick} />
                  <Tooltip
                    formatter={(value: number) => [formatCurrencyBRL(value), 'Faturamento']}
                  />
                  <Bar dataKey="faturamento" fill="#e5b528" radius={[6, 6, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
