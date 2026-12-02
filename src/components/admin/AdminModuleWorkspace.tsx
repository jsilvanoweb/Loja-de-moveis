import { useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowLeft,
  Database,
  Inbox,
  Loader2,
  Plus,
  Search,
  type LucideIcon,
} from 'lucide-react';
import { useToast } from '../../contexts/ToastContext';

interface WorkspaceStat {
  label: string;
  value: string;
  note: string;
}

interface AdminModuleWorkspaceProps {
  title: string;
  description: string;
  icon: LucideIcon;
  primaryActionLabel: string;
  endpointHint: string;
  plannedFeatures: string[];
  stats: WorkspaceStat[];
  tableColumns: string[];
}

export function AdminModuleWorkspace({
  title,
  description,
  icon: Icon,
  primaryActionLabel,
  endpointHint,
  plannedFeatures,
  stats,
  tableColumns,
}: AdminModuleWorkspaceProps) {
  const { showToast } = useToast();
  const [viewState, setViewState] = useState<'ready' | 'loading' | 'empty'>('ready');
  const [searchFilter, setSearchFilter] = useState('');

  return (
    <div className="space-y-6">
      {/* Cabeçalho do Módulo */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div>
          <nav className="text-xs text-stone-500 mb-2 flex items-center gap-1.5">
            <Link to="/admin" className="hover:text-brand-900 font-medium">
              Dashboard
            </Link>
            <span>/</span>
            <span className="text-stone-900 font-semibold">{title}</span>
          </nav>

          <div className="flex items-center gap-3">
            <div className="w-11 h-11 rounded-2xl bg-brand-900 text-gold-400 flex items-center justify-center shrink-0 shadow-xs">
              <Icon size={22} />
            </div>
            <div>
              <h1 className="text-2xl font-extrabold text-brand-950 tracking-tight">
                {title}
              </h1>
              <p className="text-xs sm:text-sm text-stone-500 mt-0.5">{description}</p>
            </div>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <Link
            to="/admin"
            className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-white border border-stone-200 hover:border-brand-700 text-xs font-semibold text-stone-700"
          >
            <ArrowLeft size={14} />
            <span>Dashboard</span>
          </Link>

          <button
            type="button"
            onClick={() =>
              showToast(
                `Ação "${primaryActionLabel}" reservada para a próxima etapa de integração.`,
                'info'
              )
            }
            className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-brand-900 hover:bg-brand-800 text-white text-xs font-bold shadow-xs cursor-pointer"
          >
            <Plus size={15} />
            <span>{primaryActionLabel}</span>
          </button>
        </div>
      </div>

      {/* Cards de resumo do módulo */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        {stats.map((stat) => (
          <div
            key={stat.label}
            className="bg-white rounded-2xl border border-stone-200/80 p-4 shadow-xs"
          >
            <p className="text-xs font-semibold text-stone-500">{stat.label}</p>
            <p className="text-xl font-extrabold text-stone-900 mt-1">{stat.value}</p>
            <p className="text-[11px] text-stone-400 mt-1">{stat.note}</p>
          </div>
        ))}
      </div>

      {/* Espaço de Trabalho Estrutural */}
      <div className="bg-white rounded-2xl border border-stone-200/80 shadow-xs overflow-hidden">
        {/* Barra de ferramentas */}
        <div className="p-4 border-b border-stone-100 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="relative flex-1 max-w-sm">
            <Search
              size={15}
              className="absolute left-3.5 top-1/2 -translate-y-1/2 text-stone-400"
            />
            <input
              type="search"
              value={searchFilter}
              onChange={(e) => setSearchFilter(e.target.value)}
              placeholder={`Filtrar em ${title.toLowerCase()}...`}
              className="w-full h-9 pl-9 pr-3 rounded-xl bg-stone-50 border border-stone-200 text-xs text-stone-800 focus:outline-none focus:border-brand-700"
            />
          </div>

          {/* Controles para pré-visualizar estados da UI */}
          <div className="flex items-center gap-1.5 text-[11px]">
            <span className="text-stone-400 mr-1 hidden sm:inline">Estado da tela:</span>
            {(['ready', 'loading', 'empty'] as const).map((state) => (
              <button
                key={state}
                type="button"
                onClick={() => setViewState(state)}
                className={`px-2.5 py-1 rounded-lg font-semibold transition-colors cursor-pointer ${
                  viewState === state
                    ? 'bg-brand-900 text-white'
                    : 'bg-stone-100 text-stone-600 hover:bg-stone-200'
                }`}
              >
                {state === 'ready'
                  ? 'Estrutura'
                  : state === 'loading'
                    ? 'Carregando'
                    : 'Tela Vazia'}
              </button>
            ))}
          </div>
        </div>

        {/* Conteúdo conforme estado selecionado */}
        {viewState === 'loading' && (
          <div className="p-8 space-y-4">
            <div className="flex items-center gap-2 text-xs font-semibold text-brand-900">
              <Loader2 size={16} className="animate-spin" />
              <span>Carregando registros da API Laravel ({endpointHint})...</span>
            </div>
            <div className="space-y-3 animate-pulse">
              {Array.from({ length: 4 }).map((_, idx) => (
                <div key={idx} className="h-10 bg-stone-100 rounded-xl w-full" />
              ))}
            </div>
          </div>
        )}

        {viewState === 'empty' && (
          <div className="p-12 text-center max-w-md mx-auto">
            <div className="w-12 h-12 rounded-2xl bg-stone-100 text-stone-500 flex items-center justify-center mx-auto mb-3">
              <Inbox size={24} />
            </div>
            <h2 className="text-base font-bold text-stone-900">
              Nenhum registro exibido neste módulo
            </h2>
            <p className="text-xs text-stone-500 mt-1.5 leading-relaxed">
              Quando o backend Laravel + MySQL 8.4 estiver conectado em{' '}
              <code className="text-brand-900 font-semibold">{endpointHint}</code>, os dados aparecerão aqui automaticamente.
            </p>
            <button
              type="button"
              onClick={() => setViewState('ready')}
              className="mt-4 px-4 py-2 rounded-xl bg-brand-900 text-white text-xs font-semibold cursor-pointer"
            >
              Voltar para estrutura do módulo
            </button>
          </div>
        )}

        {viewState === 'ready' && (
          <div className="p-5 sm:p-6 space-y-6">
            {/* Cabeçalho de colunas planejadas */}
            <div className="overflow-x-auto rounded-xl border border-stone-200">
              <table className="w-full text-left border-collapse min-w-[540px]">
                <thead>
                  <tr className="bg-stone-50 text-[11px] font-bold uppercase tracking-wider text-stone-500 border-b border-stone-200">
                    {tableColumns.map((col) => (
                      <th key={col} className="py-3 px-4">
                        {col}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  <tr>
                    <td
                      colSpan={tableColumns.length}
                      className="py-8 px-4 text-center text-xs text-stone-500"
                    >
                      Espaço de trabalho estruturado para <strong>{title}</strong>. A implementação completa do CRUD será feita na próxima etapa.
                    </td>
                  </tr>
                </tbody>
              </table>
            </div>

            {/* Escopo planejado & Endpoint futuro */}
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
              <div className="lg:col-span-8 bg-stone-50 rounded-xl border border-stone-200/80 p-4">
                <h2 className="text-xs font-extrabold uppercase tracking-wider text-stone-700 mb-2.5">
                  Escopo preparado para este módulo
                </h2>
                <ul className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs text-stone-600">
                  {plannedFeatures.map((feature) => (
                    <li key={feature} className="flex items-center gap-2">
                      <span className="w-1.5 h-1.5 rounded-full bg-brand-800 shrink-0" />
                      <span>{feature}</span>
                    </li>
                  ))}
                </ul>
              </div>

              <div className="lg:col-span-4 bg-brand-50/70 rounded-xl border border-brand-200/70 p-4">
                <div className="flex items-center gap-2 text-brand-900 font-bold text-xs mb-1.5">
                  <Database size={15} />
                  <span>Integração Laravel API</span>
                </div>
                <p className="text-[11px] text-stone-600 leading-relaxed">
                  Endpoint reservado:
                </p>
                <code className="mt-1.5 block px-2.5 py-1.5 rounded-lg bg-white border border-brand-200 text-[11px] font-mono text-brand-900">
                  {endpointHint}
                </code>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
