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
import type { FinanceChartsBundle } from '../../../services/cashFlowService';
import { formatCurrencyBRL } from '../../../utils/formatters';

interface CashFlowChartProps {
  charts?: FinanceChartsBundle;
  isLoading?: boolean;
}

const PIE_COLORS = ['#103b24', '#0284c7', '#e5b528', '#ea580c', '#7c3aed', '#64748b'];

function EmptyChart({ message = 'Sem movimentações no período selecionado.' }) {
  return (
    <div className="h-56 flex items-center justify-center text-xs text-stone-400 border border-dashed border-stone-200 rounded-xl">
      {message}
    </div>
  );
}

export function CashFlowChart({ charts, isLoading }: CashFlowChartProps) {
  if (isLoading || !charts) {
    return (
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        {Array.from({ length: 4 }).map((_, i) => (
          <div
            key={i}
            className="h-72 rounded-2xl bg-white border border-stone-200 animate-pulse"
          />
        ))}
      </div>
    );
  }

  return (
    <div className="space-y-5">
      {/* Linha 1: Receitas vs Despesas + Fluxo de Caixa Diário */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        <div className="bg-white rounded-2xl border border-stone-200 p-5 shadow-xs">
          <h4 className="text-sm font-extrabold text-stone-900 mb-3">
            Receitas vs. Despesas (Período)
          </h4>
          {charts.revenueVsExpense.length === 0 ? (
            <EmptyChart />
          ) : (
            <div className="h-64">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={charts.revenueVsExpense}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#e7e5e4" />
                  <XAxis dataKey="label" tick={{ fontSize: 11 }} />
                  <YAxis tick={{ fontSize: 11 }} />
                  <Tooltip formatter={(val) => formatCurrencyBRL(Number(val))} />
                  <Legend wrapperStyle={{ fontSize: 11 }} />
                  <Bar dataKey="receitas" name="Receitas" fill="#103b24" radius={[6, 6, 0, 0]} />
                  <Bar dataKey="despesas" name="Despesas" fill="#e11d48" radius={[6, 6, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          )}
        </div>

        <div className="bg-white rounded-2xl border border-stone-200 p-5 shadow-xs">
          <h4 className="text-sm font-extrabold text-stone-900 mb-3">
            Fluxo de Caixa Diário & Saldo Acumulado
          </h4>
          {charts.dailyCashFlow.length === 0 ? (
            <EmptyChart />
          ) : (
            <div className="h-64">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={charts.dailyCashFlow}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#e7e5e4" />
                  <XAxis dataKey="label" tick={{ fontSize: 11 }} />
                  <YAxis tick={{ fontSize: 11 }} />
                  <Tooltip formatter={(val) => formatCurrencyBRL(Number(val))} />
                  <Legend wrapperStyle={{ fontSize: 11 }} />
                  <Area
                    type="monotone"
                    dataKey="saldo"
                    name="Saldo Acumulado"
                    stroke="#0284c7"
                    fill="#dbeafe"
                  />
                  <Line type="monotone" dataKey="entradas" name="Entradas" stroke="#10b981" />
                  <Line type="monotone" dataKey="saidas" name="Saídas" stroke="#e11d48" />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          )}
        </div>
      </div>

      {/* Linha 2: Evolução Faturamento + Resultado Operacional */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        <div className="bg-white rounded-2xl border border-stone-200 p-5 shadow-xs">
          <h4 className="text-sm font-extrabold text-stone-900 mb-3">
            Evolução do Faturamento (Bruto vs. Líquido)
          </h4>
          {charts.revenueEvolution.length === 0 ? (
            <EmptyChart />
          ) : (
            <div className="h-60">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={charts.revenueEvolution}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#e7e5e4" />
                  <XAxis dataKey="label" tick={{ fontSize: 11 }} />
                  <YAxis tick={{ fontSize: 11 }} />
                  <Tooltip formatter={(val) => formatCurrencyBRL(Number(val))} />
                  <Legend wrapperStyle={{ fontSize: 11 }} />
                  <Line
                    type="monotone"
                    dataKey="faturamento"
                    name="Faturamento Bruto"
                    stroke="#103b24"
                    strokeWidth={2.5}
                  />
                  <Line
                    type="monotone"
                    dataKey="liquido"
                    name="Receita Líquida"
                    stroke="#e5b528"
                    strokeWidth={2}
                  />
                </LineChart>
              </ResponsiveContainer>
            </div>
          )}
        </div>

        <div className="bg-white rounded-2xl border border-stone-200 p-5 shadow-xs">
          <h4 className="text-sm font-extrabold text-stone-900 mb-3">
            Evolução do Resultado Operacional & Lucro Bruto
          </h4>
          {charts.operatingResult.length === 0 ? (
            <EmptyChart />
          ) : (
            <div className="h-60">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={charts.operatingResult}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#e7e5e4" />
                  <XAxis dataKey="label" tick={{ fontSize: 11 }} />
                  <YAxis tick={{ fontSize: 11 }} />
                  <Tooltip formatter={(val) => formatCurrencyBRL(Number(val))} />
                  <Legend wrapperStyle={{ fontSize: 11 }} />
                  <Bar dataKey="lucroBruto" name="Lucro Bruto" fill="#0d9488" radius={[6, 6, 0, 0]} />
                  <Bar dataKey="resultado" name="Resultado Operacional" fill="#1d4ed8" radius={[6, 6, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          )}
        </div>
      </div>

      {/* Linha 3: Fluxo Mensal + Previsão Entradas/Saídas + Evolução Margem */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        <div className="bg-white rounded-2xl border border-stone-200 p-5 shadow-xs">
          <h4 className="text-sm font-extrabold text-stone-900 mb-3">
            Fluxo de Caixa Mensal
          </h4>
          {charts.monthlyCashFlow.length === 0 ? (
            <EmptyChart />
          ) : (
            <div className="h-56">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={charts.monthlyCashFlow}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#e7e5e4" />
                  <XAxis dataKey="label" tick={{ fontSize: 11 }} />
                  <YAxis tick={{ fontSize: 11 }} />
                  <Tooltip formatter={(val) => formatCurrencyBRL(Number(val))} />
                  <Bar dataKey="entradas" name="Entradas" fill="#10b981" radius={[5, 5, 0, 0]} />
                  <Bar dataKey="saidas" name="Saídas" fill="#f97316" radius={[5, 5, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          )}
        </div>

        <div className="bg-white rounded-2xl border border-stone-200 p-5 shadow-xs">
          <h4 className="text-sm font-extrabold text-stone-900 mb-3">
            Previsão de Entradas e Saídas
          </h4>
          {charts.forecastInOut.length === 0 ? (
            <EmptyChart />
          ) : (
            <div className="h-56">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={charts.forecastInOut}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#e7e5e4" />
                  <XAxis dataKey="label" tick={{ fontSize: 11 }} />
                  <YAxis tick={{ fontSize: 11 }} />
                  <Tooltip formatter={(val) => formatCurrencyBRL(Number(val))} />
                  <Bar dataKey="previstoEntrada" name="Entradas Prev." fill="#0284c7" radius={[5, 5, 0, 0]} />
                  <Bar dataKey="previstoSaida" name="Saídas Prev." fill="#d97706" radius={[5, 5, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          )}
        </div>

        <div className="bg-white rounded-2xl border border-stone-200 p-5 shadow-xs">
          <h4 className="text-sm font-extrabold text-stone-900 mb-3">
            Evolução da Margem de Lucro (%)
          </h4>
          {charts.marginEvolution.length === 0 ? (
            <EmptyChart />
          ) : (
            <div className="h-56">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={charts.marginEvolution}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#e7e5e4" />
                  <XAxis dataKey="label" tick={{ fontSize: 11 }} />
                  <YAxis tick={{ fontSize: 11 }} unit="%" />
                  <Tooltip formatter={(val) => `${val}%`} />
                  <Line
                    type="monotone"
                    dataKey="margem"
                    name="Margem (%)"
                    stroke="#7c3aed"
                    strokeWidth={2.5}
                  />
                </LineChart>
              </ResponsiveContainer>
            </div>
          )}
        </div>
      </div>

      {/* Linha 4: Despesas por Categoria, Receitas por Origem, Custos por Fornecedor, Recebimentos por Forma de Pagamento */}
      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-5">
        <div className="bg-white rounded-2xl border border-stone-200 p-5 shadow-xs">
          <h4 className="text-sm font-extrabold text-stone-900 mb-3">
            Despesas por Categoria
          </h4>
          {charts.expensesByCategory.length === 0 ? (
            <EmptyChart />
          ) : (
            <div className="h-52">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={charts.expensesByCategory}
                    dataKey="value"
                    nameKey="name"
                    innerRadius={38}
                    outerRadius={70}
                  >
                    {charts.expensesByCategory.map((entry, idx) => (
                      <Cell
                        key={entry.name}
                        fill={entry.color || PIE_COLORS[idx % PIE_COLORS.length]}
                      />
                    ))}
                  </Pie>
                  <Tooltip formatter={(val) => formatCurrencyBRL(Number(val))} />
                </PieChart>
              </ResponsiveContainer>
            </div>
          )}
        </div>

        <div className="bg-white rounded-2xl border border-stone-200 p-5 shadow-xs">
          <h4 className="text-sm font-extrabold text-stone-900 mb-3">
            Receitas por Origem
          </h4>
          {charts.revenuesByOrigin.length === 0 ? (
            <EmptyChart />
          ) : (
            <div className="h-52">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={charts.revenuesByOrigin}
                    dataKey="value"
                    nameKey="name"
                    innerRadius={38}
                    outerRadius={70}
                  >
                    {charts.revenuesByOrigin.map((entry, idx) => (
                      <Cell
                        key={entry.name}
                        fill={PIE_COLORS[idx % PIE_COLORS.length]}
                      />
                    ))}
                  </Pie>
                  <Tooltip formatter={(val) => formatCurrencyBRL(Number(val))} />
                </PieChart>
              </ResponsiveContainer>
            </div>
          )}
        </div>

        <div className="bg-white rounded-2xl border border-stone-200 p-5 shadow-xs">
          <h4 className="text-sm font-extrabold text-stone-900 mb-3">
            Custos por Fornecedor
          </h4>
          {charts.costsBySupplier.length === 0 ? (
            <EmptyChart message="Nenhum custo vinculado a fornecedor." />
          ) : (
            <div className="h-52">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={charts.costsBySupplier} layout="vertical">
                  <XAxis type="number" hide />
                  <YAxis dataKey="name" type="category" width={90} tick={{ fontSize: 10 }} />
                  <Tooltip formatter={(val) => formatCurrencyBRL(Number(val))} />
                  <Bar dataKey="value" name="Custo" fill="#9f6d43" radius={[0, 6, 6, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          )}
        </div>

        <div className="bg-white rounded-2xl border border-stone-200 p-5 shadow-xs">
          <h4 className="text-sm font-extrabold text-stone-900 mb-3">
            Recebimentos por Pagamento
          </h4>
          {charts.receiptsByMethod.length === 0 ? (
            <EmptyChart />
          ) : (
            <div className="h-52">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={charts.receiptsByMethod}>
                  <XAxis dataKey="name" tick={{ fontSize: 10 }} />
                  <YAxis tick={{ fontSize: 10 }} />
                  <Tooltip formatter={(val) => formatCurrencyBRL(Number(val))} />
                  <Bar dataKey="value" name="Líquido" fill="#0284c7" radius={[6, 6, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
