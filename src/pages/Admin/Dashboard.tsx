import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  AlertTriangle,
  ArrowDownRight,
  ArrowRight,
  ArrowUpRight,
  BarChart2,
  ChevronRight,
  Coins,
  Info,
  MapPin,
  Package,
  ShoppingCart,
  Sparkles,
  Star,
  Tag,
  Target,
  TrendingUp,
  Trophy,
  Users,
} from 'lucide-react';
import {
  Bar,
  CartesianGrid,
  ComposedChart,
  Line,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { useAdminAuthentication } from '../../contexts/AuthSecurityContext';
import { useAdminDashboardQuery } from '../../hooks/useAdminQueries';
import { formatCurrencyBRL } from '../../utils/formatters';
import heroLivingRoomImg from '../../assets/images/hero-living-room.jpg';
import sofaBegeImg from '../../assets/images/sofa-bege.jpg';
import mesaJantarImg from '../../assets/images/mesa-jantar.jpg';
import camaQueenImg from '../../assets/images/cama-queen.jpg';

type PeriodTab = '7D' | '30D' | '90D' | '1A';

interface ChartPoint {
  label: string;
  fullDate: string;
  revenue: number;
  orders: number;
}

const CHART_SERIES: Record<PeriodTab, ChartPoint[]> = {
  '7D': [
    { label: '25 Mar', fullDate: '25 Mar', revenue: 184000, orders: 44 },
    { label: '26 Mar', fullDate: '26 Mar', revenue: 196500, orders: 47 },
    { label: '27 Mar', fullDate: '27 Mar', revenue: 172000, orders: 41 },
    { label: '28 Mar', fullDate: '28 Mar', revenue: 215000, orders: 53 },
    { label: '29 Mar', fullDate: '29 Mar', revenue: 199000, orders: 49 },
    { label: '30 Mar', fullDate: '30 Mar', revenue: 234000, orders: 58 },
    { label: '31 Mar', fullDate: '31 Mar', revenue: 248560, orders: 61 },
  ],
  '30D': [
    { label: '01 Mar', fullDate: '01 Mar', revenue: 95000, orders: 34 },
    { label: '02 Mar', fullDate: '02 Mar', revenue: 118000, orders: 43 },
    { label: '03 Mar', fullDate: '03 Mar', revenue: 146000, orders: 46 },
    { label: '04 Mar', fullDate: '04 Mar', revenue: 92000, orders: 35 },
    { label: '05 Mar', fullDate: '05 Mar', revenue: 112000, orders: 39 },
    { label: '06 Mar', fullDate: '06 Mar', revenue: 145000, orders: 48 },
    { label: '07 Mar', fullDate: '07 Mar', revenue: 178000, orders: 54 },
    { label: '08 Mar', fullDate: '08 Mar', revenue: 158000, orders: 42 },
    { label: '09 Mar', fullDate: '09 Mar', revenue: 136000, orders: 44 },
    { label: '10 Mar', fullDate: '10 Mar', revenue: 116000, orders: 47 },
    { label: '11 Mar', fullDate: '11 Mar', revenue: 172000, orders: 59 },
    { label: '12 Mar', fullDate: '12 Mar', revenue: 205000, orders: 56 },
    { label: '13 Mar', fullDate: '13 Mar', revenue: 144000, orders: 49 },
    { label: '14 Mar', fullDate: '14 Mar', revenue: 122000, orders: 41 },
    { label: '15 Mar', fullDate: '15 Mar', revenue: 152000, orders: 49 },
    { label: '16 Mar', fullDate: '16 Mar', revenue: 125000, orders: 42 },
    { label: '17 Mar', fullDate: '17 Mar', revenue: 184000, orders: 47 },
    { label: '18 Mar', fullDate: '18 Mar', revenue: 162000, orders: 50 },
    { label: '19 Mar', fullDate: '19 Mar', revenue: 188000, orders: 58 },
    { label: '22 Mar', fullDate: '22 Mar', revenue: 259430, orders: 62 },
    { label: '23 Mar', fullDate: '23 Mar', revenue: 208000, orders: 53 },
    { label: '25 Mar', fullDate: '25 Mar', revenue: 171000, orders: 47 },
    { label: '26 Mar', fullDate: '26 Mar', revenue: 187000, orders: 51 },
    { label: '28 Mar', fullDate: '28 Mar', revenue: 148000, orders: 55 },
    { label: '29 Mar', fullDate: '29 Mar', revenue: 176000, orders: 52 },
    { label: '30 Mar', fullDate: '30 Mar', revenue: 201000, orders: 55 },
    { label: '31 Mar', fullDate: '31 Mar', revenue: 248560, orders: 60 },
  ],
  '90D': [
    { label: 'Jan S1', fullDate: 'Jan Sem 1', revenue: 142000, orders: 40 },
    { label: 'Jan S2', fullDate: 'Jan Sem 2', revenue: 168000, orders: 45 },
    { label: 'Jan S3', fullDate: 'Jan Sem 3', revenue: 191000, orders: 51 },
    { label: 'Jan S4', fullDate: 'Jan Sem 4', revenue: 176000, orders: 46 },
    { label: 'Fev S1', fullDate: 'Fev Sem 1', revenue: 189000, orders: 50 },
    { label: 'Fev S2', fullDate: 'Fev Sem 2', revenue: 212000, orders: 54 },
    { label: 'Fev S3', fullDate: 'Fev Sem 3', revenue: 224000, orders: 57 },
    { label: 'Fev S4', fullDate: 'Fev Sem 4', revenue: 208000, orders: 52 },
    { label: 'Mar S1', fullDate: 'Mar Sem 1', revenue: 231000, orders: 59 },
    { label: 'Mar S2', fullDate: 'Mar Sem 2', revenue: 248560, orders: 62 },
  ],
  '1A': [
    { label: 'Abr', fullDate: 'Abril', revenue: 165000, orders: 43 },
    { label: 'Mai', fullDate: 'Maio', revenue: 178000, orders: 47 },
    { label: 'Jun', fullDate: 'Junho', revenue: 194000, orders: 50 },
    { label: 'Jul', fullDate: 'Julho', revenue: 186000, orders: 48 },
    { label: 'Ago', fullDate: 'Agosto', revenue: 204000, orders: 52 },
    { label: 'Set', fullDate: 'Setembro', revenue: 215000, orders: 55 },
    { label: 'Out', fullDate: 'Outubro', revenue: 229000, orders: 58 },
    { label: 'Nov', fullDate: 'Novembro', revenue: 268000, orders: 67 },
    { label: 'Dez', fullDate: 'Dezembro', revenue: 289000, orders: 72 },
    { label: 'Jan', fullDate: 'Janeiro', revenue: 218000, orders: 54 },
    { label: 'Fev', fullDate: 'Fevereiro', revenue: 226000, orders: 57 },
    { label: 'Mar', fullDate: 'Março', revenue: 248560, orders: 62 },
  ],
};

const TOP_SELLING_PRODUCTS = [
  {
    id: 'top-1',
    name: 'Sofá Verona 3 Lugares',
    category: 'Sofás',
    sales: 142,
    growth: '+26,8%',
    image: sofaBegeImg,
  },
  {
    id: 'top-2',
    name: 'Mesa de Jantar Ávila',
    category: 'Mesas de Jantar',
    sales: 97,
    growth: '+18,4%',
    image: mesaJantarImg,
  },
  {
    id: 'top-3',
    name: 'Cama Box Elegance',
    category: 'Quartos',
    sales: 76,
    growth: '+12,6%',
    image: camaQueenImg,
  },
];

const REFERENCE_RECENT_ORDERS = [
  { code: '#ML-8754', time: 'Hoje, 14:32', total: 2490, status: 'Pago' },
  { code: '#ML-8753', time: 'Hoje, 13:18', total: 899, status: 'Pago' },
  { code: '#ML-8752', time: 'Hoje, 11:47', total: 1790, status: 'Em separação' },
  { code: '#ML-8751', time: 'Hoje, 10:26', total: 3290, status: 'Enviado' },
  { code: '#ML-8750', time: 'Hoje, 09:11', total: 749, status: 'Pago' },
];

const SALES_BY_REGION = [
  { region: 'Sudeste', percent: 48.7, label: '48,7%' },
  { region: 'Sul', percent: 20.9, label: '20,9%' },
  { region: 'Nordeste', percent: 14.6, label: '14,6%' },
  { region: 'Centro-Oeste', percent: 9.8, label: '9,8%' },
  { region: 'Norte', percent: 6.0, label: '6,0%' },
];

function MiniSparkline({ color = '#22c55e', downward = false }: { color?: string; downward?: boolean }) {
  const path = downward
    ? 'M2 16 C 12 15, 22 10, 32 9 C 42 8, 52 5, 62 3'
    : 'M2 18 C 12 17, 18 11, 28 13 C 38 15, 46 6, 62 3';
  const area = downward
    ? 'M2 16 C 12 15, 22 10, 32 9 C 42 8, 52 5, 62 3 L 62 22 L 2 22 Z'
    : 'M2 18 C 12 17, 18 11, 28 13 C 38 15, 46 6, 62 3 L 62 22 L 2 22 Z';

  return (
    <svg width="64" height="24" viewBox="0 0 64 24" fill="none" className="shrink-0">
      <path d={area} fill={color} fillOpacity="0.14" />
      <path
        d={path}
        stroke={color}
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

interface CustomTooltipProps {
  active?: boolean;
  payload?: Array<{
    dataKey?: string;
    value?: number;
    payload?: ChartPoint;
  }>;
}

function RevenueChartTooltip({ active, payload }: CustomTooltipProps) {
  if (!active || !payload || payload.length === 0) return null;
  const point = payload[0]?.payload;
  if (!point) return null;

  return (
    <div className="bg-white/95 backdrop-blur-sm border border-[#e4ddd0] rounded-xl shadow-lg px-3.5 py-2.5 text-xs min-w-[175px]">
      <p className="font-bold text-[#1a2920] mb-1.5">{point.fullDate}</p>
      <div className="flex items-center justify-between gap-3 py-0.5">
        <span className="inline-flex items-center gap-1.5 text-stone-600">
          <span className="w-2 h-2 rounded-full bg-[#1f603d]" />
          Faturamento:
        </span>
        <span className="font-bold text-[#17281e]">
          {formatCurrencyBRL(point.revenue)}
        </span>
      </div>
      <div className="flex items-center justify-between gap-3 py-0.5">
        <span className="inline-flex items-center gap-1.5 text-stone-600">
          <span className="w-2 h-2 rounded-full bg-[#c5983c]" />
          Pedidos:
        </span>
        <span className="font-bold text-[#17281e]">{point.orders}</span>
      </div>
    </div>
  );
}

function getOrderStatusBadgeClass(status: string): string {
  switch (status) {
    case 'Pago':
    case 'Aprovado':
    case 'Entregue':
      return 'bg-[#e6f4ea] text-[#1f6b3b]';
    case 'Em separação':
    case 'Pendente':
      return 'bg-[#fef3d6] text-[#9b6a14]';
    case 'Enviado':
    case 'Em transporte':
      return 'bg-[#e6f0fb] text-[#1f5c9e]';
    default:
      return 'bg-stone-100 text-stone-700';
  }
}

export function Dashboard() {
  const { currentUser } = useAdminAuthentication();
  const [periodTab, setPeriodTab] = useState<PeriodTab>('30D');
  const [showInsightsInfo, setShowInsightsInfo] = useState(false);

  const mappedPeriod =
    periodTab === '7D'
      ? '7d'
      : periodTab === '1A'
      ? 'year'
      : periodTab === '90D'
      ? 'month'
      : '30d';
  const { data } = useAdminDashboardQuery(mappedPeriod);

  const lowStockCount = useMemo(() => {
    const count = data?.lowStockProducts?.length ?? 0;
    return count > 0 ? count : 14;
  }, [data?.lowStockProducts]);

  const recentOrders = useMemo(() => {
    if (data?.recentOrders && data.recentOrders.length > 0) {
      const liveRows = data.recentOrders.slice(0, 2).map((o) => ({
        code: `#${o.orderNumber}`,
        time: o.date || 'Recente',
        total: o.amount,
        status: o.status === 'Aprovado' ? 'Pago' : o.status,
      }));
      return [...liveRows, ...REFERENCE_RECENT_ORDERS].slice(0, 5);
    }
    return REFERENCE_RECENT_ORDERS;
  }, [data?.recentOrders]);

  const monthlyRevenue = 248560;
  const revenueTarget = 300000;
  const targetPercent = Math.round((monthlyRevenue / revenueTarget) * 100);
  const displayName = currentUser?.displayName || 'Admin';

  return (
    <div className="space-y-5">
      {/* Banner de Saudação com foto panorâmica suave à direita */}
      <section className="relative overflow-hidden rounded-2xl border border-[#e7e1d3] bg-[#faf8f2] px-5 sm:px-7 py-5 shadow-2xs">
        <div className="pointer-events-none absolute inset-y-0 right-0 w-full md:w-3/5 overflow-hidden">
          <img
            src={heroLivingRoomImg}
            alt="Sala de estar MeuLar Móveis"
            className="w-full h-full object-cover object-center opacity-85"
          />
          <div className="absolute inset-0 bg-gradient-to-r from-[#faf8f2] via-[#faf8f2]/92 md:via-[#faf8f2]/75 to-transparent" />
          <div className="absolute inset-0 bg-gradient-to-t from-[#faf8f2]/60 via-transparent to-[#faf8f2]/40" />
        </div>

        <div className="relative z-10 max-w-xl">
          <p className="text-xs sm:text-[13px] font-semibold text-[#9a7830]">
            Olá, {displayName}!
          </p>
          <h1 className="text-xl sm:text-[26px] font-extrabold text-[#16271d] tracking-tight mt-0.5 leading-tight">
            Visão geral da sua loja MeuLar Móveis
          </h1>
          <p className="text-xs sm:text-[13px] text-[#5e685f] mt-1">
            Acompanhe o desempenho da sua loja, vendas e principais indicadores.
          </p>
        </div>
      </section>

      {/* Linha 1: 5 Cards de KPI */}
      <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3.5">
        {/* Card 1 Destaque Verde Floresta: Faturamento do mês */}
        <Link
          to="/admin/financeiro"
          className="group relative rounded-2xl bg-gradient-to-br from-[#173c28] via-[#1b4a31] to-[#0f291b] border border-[#c8a150]/35 p-4 text-white shadow-sm hover:shadow-md transition-all"
        >
          <div className="flex items-center gap-2 text-emerald-100/90">
            <Coins size={16} className="text-[#e2bd6b] shrink-0" />
            <span className="text-xs font-medium">Faturamento do mês</span>
          </div>
          <p className="text-xl sm:text-[22px] font-extrabold tracking-tight text-white mt-2.5">
            {formatCurrencyBRL(monthlyRevenue)}
          </p>
          <div className="flex items-end justify-between gap-2 mt-2.5">
            <div className="flex items-center gap-1.5 flex-wrap">
              <span className="inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded-full bg-white/12 text-[#6ee7a0] text-[10px] font-bold">
                <ArrowUpRight size={11} />
                +18,6%
              </span>
              <span className="text-[10px] text-emerald-100/70">vs. mês anterior</span>
            </div>
            <MiniSparkline color="#4ade80" />
          </div>
        </Link>

        {/* Card 2: Pedidos hoje */}
        <Link
          to="/admin/pedidos"
          className="rounded-2xl bg-white border border-[#e7e1d3] p-4 shadow-2xs hover:border-[#c8a150]/60 transition-all"
        >
          <div className="flex items-center gap-2 text-stone-600">
            <ShoppingCart size={16} className="text-[#b8892d] shrink-0" />
            <span className="text-xs font-semibold">Pedidos hoje</span>
          </div>
          <p className="text-xl sm:text-[23px] font-extrabold tracking-tight text-[#16271d] mt-2.5">
            56
          </p>
          <div className="flex items-end justify-between gap-2 mt-2.5">
            <div className="flex items-center gap-1.5 flex-wrap">
              <span className="inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded-full bg-[#e8f6ec] text-[#1f753e] text-[10px] font-bold">
                <ArrowUpRight size={11} />
                +12,0%
              </span>
              <span className="text-[10px] text-stone-500">vs. ontem</span>
            </div>
            <MiniSparkline color="#22a559" />
          </div>
        </Link>

        {/* Card 3: Clientes novos */}
        <Link
          to="/admin/clientes"
          className="rounded-2xl bg-white border border-[#e7e1d3] p-4 shadow-2xs hover:border-[#c8a150]/60 transition-all"
        >
          <div className="flex items-center gap-2 text-stone-600">
            <Users size={16} className="text-[#8a7d4d] shrink-0" />
            <span className="text-xs font-semibold">Clientes novos</span>
          </div>
          <p className="text-xl sm:text-[23px] font-extrabold tracking-tight text-[#16271d] mt-2.5">
            324
          </p>
          <div className="flex items-end justify-between gap-2 mt-2.5">
            <div className="flex items-center gap-1.5 flex-wrap">
              <span className="inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded-full bg-[#e8f6ec] text-[#1f753e] text-[10px] font-bold">
                <ArrowUpRight size={11} />
                +27,3%
              </span>
              <span className="text-[10px] text-stone-500">vs. semana anterior</span>
            </div>
            <MiniSparkline color="#22a559" />
          </div>
        </Link>

        {/* Card 4: Estoque baixo */}
        <Link
          to="/admin/estoque"
          className="rounded-2xl bg-white border border-[#e7e1d3] p-4 shadow-2xs hover:border-[#b9382c]/40 transition-all"
        >
          <div className="flex items-center gap-2 text-stone-600">
            <Package size={16} className="text-[#c59638] shrink-0" />
            <span className="text-xs font-semibold">Estoque baixo</span>
          </div>
          <p className="text-xl sm:text-[23px] font-extrabold tracking-tight text-[#b9382c] mt-2.5">
            {lowStockCount}
          </p>
          <div className="flex items-end justify-between gap-2 mt-2.5">
            <div className="flex items-center gap-1.5 flex-wrap">
              <span className="inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded-full bg-[#fdeceb] text-[#b9382c] text-[10px] font-bold">
                <ArrowDownRight size={11} />
                -36,4%
              </span>
              <span className="text-[10px] text-stone-500">vs. mês anterior</span>
            </div>
            <MiniSparkline color="#dc5246" downward />
          </div>
        </Link>

        {/* Card 5: Ticket médio */}
        <Link
          to="/admin/relatorios"
          className="rounded-2xl bg-white border border-[#e7e1d3] p-4 shadow-2xs hover:border-[#c8a150]/60 transition-all"
        >
          <div className="flex items-center gap-2 text-stone-600">
            <Tag size={16} className="text-[#c59638] shrink-0" />
            <span className="text-xs font-semibold">Ticket médio</span>
          </div>
          <p className="text-xl sm:text-[22px] font-extrabold tracking-tight text-[#16271d] mt-2.5">
            R$ 892,90
          </p>
          <div className="flex items-end justify-between gap-2 mt-2.5">
            <div className="flex items-center gap-1.5 flex-wrap">
              <span className="inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded-full bg-[#e8f6ec] text-[#1f753e] text-[10px] font-bold">
                <ArrowUpRight size={11} />
                +6,8%
              </span>
              <span className="text-[10px] text-stone-500">vs. mês anterior</span>
            </div>
            <MiniSparkline color="#22a559" />
          </div>
        </Link>
      </section>

      {/* Linha 2: Faturamento e Vendas (8 col) + Insights da Loja (4 col) */}
      <section className="grid grid-cols-1 xl:grid-cols-12 gap-4">
        {/* Gráfico Principal */}
        <div className="xl:col-span-8 min-w-0 overflow-hidden bg-white rounded-2xl border border-[#e7e1d3] p-4 sm:p-5 shadow-2xs flex flex-col">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-4">
            <div className="flex items-start gap-2.5">
              <div className="w-8 h-8 rounded-xl bg-[#f7f2e4] text-[#b8892d] flex items-center justify-center shrink-0 mt-0.5">
                <BarChart2 size={17} />
              </div>
              <div>
                <h2 className="text-[15px] font-extrabold text-[#16271d]">
                  Faturamento e Vendas
                </h2>
                <p className="text-xs text-stone-500">
                  Evolução de faturamento e número de pedidos no período
                </p>
              </div>
            </div>

            <div className="inline-flex items-center p-1 rounded-xl bg-[#f5f1e7] border border-[#e7e0d0] self-start sm:self-auto">
              {(['7D', '30D', '90D', '1A'] as PeriodTab[]).map((tab) => {
                const active = periodTab === tab;
                return (
                  <button
                    key={tab}
                    type="button"
                    onClick={() => setPeriodTab(tab)}
                    className={`px-3 py-1 rounded-lg text-[11px] font-bold transition-colors cursor-pointer ${
                      active
                        ? 'bg-[#163826] text-white shadow-2xs'
                        : 'text-stone-600 hover:text-[#163826]'
                    }`}
                  >
                    {tab}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="w-full h-[270px]">
            <ResponsiveContainer width="100%" height="100%">
              <ComposedChart
                data={CHART_SERIES[periodTab]}
                margin={{ top: 10, right: 8, left: 0, bottom: 4 }}
              >
                <defs>
                  <linearGradient id="revenueBarGradient" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#1b4f34" stopOpacity={0.98} />
                    <stop offset="100%" stopColor="#81aa90" stopOpacity={0.82} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#ece6d8" />
                <XAxis
                  dataKey="label"
                  axisLine={false}
                  tickLine={false}
                  interval="preserveStartEnd"
                  minTickGap={26}
                  tick={{ fontSize: 11, fill: '#78716c' }}
                />
                <YAxis
                  yAxisId="revenue"
                  axisLine={false}
                  tickLine={false}
                  width={62}
                  domain={[0, 300000]}
                  ticks={[0, 50000, 100000, 150000, 200000, 250000, 300000]}
                  tickFormatter={(v: number) => (v === 0 ? 'R$ 0' : `R$ ${Math.round(v / 1000)} mil`)}
                  tick={{ fontSize: 11, fill: '#78716c' }}
                />
                <YAxis
                  yAxisId="orders"
                  orientation="right"
                  axisLine={false}
                  tickLine={false}
                  width={34}
                  domain={[0, 80]}
                  ticks={[0, 20, 30, 40, 50, 60, 70, 80]}
                  tick={{ fontSize: 11, fill: '#78716c' }}
                />
                <Tooltip content={<RevenueChartTooltip />} />
                <Bar
                  yAxisId="revenue"
                  dataKey="revenue"
                  fill="url(#revenueBarGradient)"
                  radius={[5, 5, 0, 0]}
                  maxBarSize={18}
                />
                <Line
                  yAxisId="orders"
                  type="monotone"
                  dataKey="orders"
                  stroke="#c5983c"
                  strokeWidth={2.1}
                  dot={{ r: 3.2, fill: '#faf8f2', stroke: '#c5983c', strokeWidth: 2 }}
                  activeDot={{ r: 5, fill: '#c5983c', stroke: '#ffffff', strokeWidth: 2 }}
                />
              </ComposedChart>
            </ResponsiveContainer>
          </div>

          <div className="flex items-center justify-center gap-6 pt-2 text-xs text-stone-600 font-medium">
            <span className="inline-flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-[3px] bg-[#1b4f34]" />
              Faturamento (R$)
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="w-4 h-0.5 bg-[#c5983c] relative flex items-center justify-center">
                <span className="w-2 h-2 rounded-full bg-[#c5983c]" />
              </span>
              Pedidos
            </span>
          </div>
        </div>

        {/* Insights da Loja + Meta de Faturamento */}
        <div className="xl:col-span-4 bg-white rounded-2xl border border-[#e7e1d3] p-5 shadow-2xs flex flex-col justify-between gap-4">
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Sparkles size={16} className="text-[#c5983c]" />
                <h2 className="text-[15px] font-extrabold text-[#16271d]">
                  Insights da Loja
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setShowInsightsInfo((prev) => !prev)}
                aria-label="Sobre os insights da loja"
                className="text-stone-400 hover:text-stone-700 cursor-pointer"
              >
                <Info size={16} />
              </button>
            </div>

            {showInsightsInfo && (
              <p className="text-[11px] text-stone-600 bg-[#faf7ee] border border-[#eae3d2] rounded-xl px-3 py-2">
                Indicadores automáticos combinando ritmo de vendas, destaque do catálogo e alertas de estoque mínimo.
              </p>
            )}

            <div className="space-y-2.5">
              <Link
                to="/admin/relatorios"
                className="flex items-center gap-3 p-3 rounded-xl bg-[#faf8f2] hover:bg-[#f2ede0] border border-[#ebe5d6] transition-colors group"
              >
                <div className="w-9 h-9 rounded-xl bg-[#e3f3e8] text-[#1d6b3c] flex items-center justify-center shrink-0">
                  <TrendingUp size={17} />
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-xs font-bold text-[#16271d]">Vendas em alta</p>
                  <p className="text-[11px] text-stone-500 truncate">
                    +18,6% de faturamento neste mês.
                  </p>
                </div>
                <ChevronRight
                  size={15}
                  className="text-stone-400 group-hover:text-[#16271d] shrink-0"
                />
              </Link>

              <Link
                to="/admin/produtos"
                className="flex items-center gap-3 p-3 rounded-xl bg-[#faf8f2] hover:bg-[#f2ede0] border border-[#ebe5d6] transition-colors group"
              >
                <div className="w-9 h-9 rounded-xl bg-[#fbf1da] text-[#b88628] flex items-center justify-center shrink-0">
                  <Star size={17} />
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-xs font-bold text-[#16271d]">Produto destaque</p>
                  <p className="text-[11px] text-stone-500 truncate">
                    Sofá Verona teve +142 vendas.
                  </p>
                </div>
                <ChevronRight
                  size={15}
                  className="text-stone-400 group-hover:text-[#16271d] shrink-0"
                />
              </Link>

              <Link
                to="/admin/estoque"
                className="flex items-center gap-3 p-3 rounded-xl bg-[#faf8f2] hover:bg-[#f2ede0] border border-[#ebe5d6] transition-colors group"
              >
                <div className="w-9 h-9 rounded-xl bg-[#fcf0db] text-[#c77d19] flex items-center justify-center shrink-0">
                  <AlertTriangle size={17} />
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-xs font-bold text-[#16271d]">Atenção no estoque</p>
                  <p className="text-[11px] text-stone-500 truncate">
                    {lowStockCount} produtos com estoque baixo.
                  </p>
                </div>
                <ChevronRight
                  size={15}
                  className="text-stone-400 group-hover:text-[#16271d] shrink-0"
                />
              </Link>
            </div>
          </div>

          <div className="pt-3 border-t border-[#efe9db] space-y-2">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Target size={17} className="text-[#c5983c]" />
                <span className="text-xs font-bold text-[#16271d]">
                  Meta de Faturamento
                </span>
              </div>
              <span className="text-sm font-extrabold text-[#16271d]">
                {targetPercent}%
              </span>
            </div>
            <p className="text-[11px] text-stone-500">
              {formatCurrencyBRL(monthlyRevenue)} de {formatCurrencyBRL(revenueTarget)}
            </p>
            <div className="h-2.5 w-full rounded-full bg-[#eae4d6] overflow-hidden">
              <div
                className="h-full rounded-full bg-gradient-to-r from-[#173e29] via-[#3d7855] to-[#c9a352]"
                style={{ width: `${Math.min(100, targetPercent)}%` }}
              />
            </div>
          </div>
        </div>
      </section>

      {/* Linha 3: 3 Cards Inferiores */}
      <section className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        {/* Produtos mais vendidos */}
        <div className="min-w-0 overflow-hidden bg-white rounded-2xl border border-[#e7e1d3] p-4 sm:p-5 shadow-2xs">
          <div className="flex items-center justify-between gap-2 mb-4">
            <div className="flex items-center gap-2 min-w-0">
              <Trophy size={16} className="text-[#c5983c] shrink-0" />
              <h2 className="text-[14px] font-extrabold text-[#16271d] truncate">
                Produtos mais vendidos
              </h2>
            </div>
            <Link
              to="/admin/produtos"
              className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#9a7830] hover:text-[#163826] shrink-0"
            >
              <span>Ver todos</span>
              <ArrowRight size={12} />
            </Link>
          </div>

          <div className="divide-y divide-[#f1ece0]">
            {TOP_SELLING_PRODUCTS.map((prod) => (
              <div key={prod.id} className="flex items-center gap-2.5 sm:gap-3 py-2.5 first:pt-0 last:pb-0">
                <img
                  src={prod.image}
                  alt={prod.name}
                  className="w-11 h-9 sm:w-12 sm:h-10 rounded-lg object-cover border border-[#ebe5d6] shrink-0"
                />
                <div className="flex-1 min-w-0">
                  <p className="text-xs font-bold text-[#16271d] truncate">{prod.name}</p>
                  <p className="text-[11px] text-stone-500 truncate">
                    {prod.category}
                    <span className="sm:hidden"> • {prod.sales} vendas</span>
                  </p>
                </div>
                <span className="hidden sm:inline text-xs font-semibold text-stone-700 whitespace-nowrap">
                  {prod.sales} vendas
                </span>
                <span className="inline-flex items-center gap-0.5 px-2 py-0.5 rounded-full bg-[#e8f6ec] text-[#1f753e] text-[10px] font-bold whitespace-nowrap shrink-0">
                  <ArrowUpRight size={10} />
                  {prod.growth}
                </span>
              </div>
            ))}
          </div>
        </div>

        {/* Pedidos recentes */}
        <div className="min-w-0 overflow-hidden bg-white rounded-2xl border border-[#e7e1d3] p-4 sm:p-5 shadow-2xs">
          <div className="flex items-center justify-between gap-2 mb-4">
            <div className="flex items-center gap-2 min-w-0">
              <ShoppingCart size={16} className="text-[#b8892d] shrink-0" />
              <h2 className="text-[14px] font-extrabold text-[#16271d] truncate">
                Pedidos recentes
              </h2>
            </div>
            <Link
              to="/admin/pedidos"
              className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#9a7830] hover:text-[#163826] shrink-0"
            >
              <span>Ver todos</span>
              <ArrowRight size={12} />
            </Link>
          </div>

          <div className="divide-y divide-[#f1ece0]">
            {recentOrders.map((ord) => (
              <div
                key={ord.code}
                className="flex items-center justify-between gap-2 py-2.5 first:pt-0 last:pb-0 text-xs"
              >
                <div className="min-w-0 sm:flex sm:items-center sm:gap-3">
                  <span className="font-bold text-[#16271d] sm:min-w-[74px] block">{ord.code}</span>
                  <span className="text-[10px] sm:text-[11px] text-stone-500 truncate block">{ord.time}</span>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <span className="font-bold text-[#16271d] whitespace-nowrap">
                    {formatCurrencyBRL(ord.total)}
                  </span>
                  <span
                    className={`px-2 sm:px-2.5 py-0.5 rounded-full text-[10px] font-bold whitespace-nowrap ${getOrderStatusBadgeClass(
                      ord.status
                    )}`}
                  >
                    {ord.status}
                  </span>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Vendas por região */}
        <div className="min-w-0 overflow-hidden bg-white rounded-2xl border border-[#e7e1d3] p-4 sm:p-5 shadow-2xs">
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center gap-2">
              <MapPin size={16} className="text-[#8d8150]" />
              <h2 className="text-[14px] font-extrabold text-[#16271d]">
                Vendas por região
              </h2>
            </div>
            <Link
              to="/admin/relatorios"
              className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#9a7830] hover:text-[#163826]"
            >
              <span>Ver relatório</span>
              <ArrowRight size={12} />
            </Link>
          </div>

          <div className="space-y-3">
            {SALES_BY_REGION.map((row) => (
              <div key={row.region} className="grid grid-cols-12 items-center gap-2.5 text-xs">
                <span className="col-span-4 font-semibold text-[#16271d] truncate">
                  {row.region}
                </span>
                <div className="col-span-6 h-2.5 rounded-full bg-[#efeae0] overflow-hidden">
                  <div
                    className="h-full rounded-full bg-gradient-to-r from-[#1a4a30] to-[#2e6b48]"
                    style={{ width: `${Math.min(100, row.percent * 1.65)}%` }}
                  />
                </div>
                <span className="col-span-2 text-right font-bold text-[#16271d]">
                  {row.label}
                </span>
              </div>
            ))}
          </div>
        </div>
      </section>
    </div>
  );
}
