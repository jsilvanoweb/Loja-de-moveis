import { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import {
  ArrowDownCircle,
  ArrowUpCircle,
  Boxes,
  History,
  Sliders,
} from 'lucide-react';
import type { Product } from '../../../types';
import { useAdminProductsQuery } from '../../../hooks/useAdminProducts';
import {
  useAdminInventoryMutations,
  useAdminInventoryQuery,
} from '../../../hooks/useAdminInventory';
import { InventorySummaryCards } from '../../../components/admin/inventory/InventorySummaryCards';
import { InventoryAlertsBanner } from '../../../components/admin/inventory/InventoryAlertsBanner';
import { InventoryTable } from '../../../components/admin/inventory/InventoryTable';
import { StockHistoryView } from '../../../components/admin/inventory/StockHistoryView';
import { StockEntryModal } from '../../../components/admin/inventory/StockEntryModal';
import { StockExitModal } from '../../../components/admin/inventory/StockExitModal';
import { StockAdjustmentModal } from '../../../components/admin/inventory/StockAdjustmentModal';
import { MinStockModal } from '../../../components/admin/inventory/MinStockModal';

interface AdminInventoryPageProps {
  defaultTab?: 'overview' | 'history';
}

export function AdminInventoryPage({
  defaultTab = 'overview',
}: AdminInventoryPageProps) {
  const [searchParams, setSearchParams] = useSearchParams();
  const { data: products = [] } = useAdminProductsQuery();
  const { data: inventoryData } = useAdminInventoryQuery();
  const {
    registerEntry,
    registerExit,
    registerAdjustment,
    updateMinStock,
    isSubmitting,
  } = useAdminInventoryMutations();

  const [activeTab, setActiveTab] = useState<'overview' | 'history'>(defaultTab);
  const [entryModal, setEntryModal] = useState<{
    open: boolean;
    productId?: string;
    variationId?: string;
  }>({ open: searchParams.get('acao') === 'entrada' });

  const [exitModal, setExitModal] = useState<{
    open: boolean;
    productId?: string;
    variationId?: string;
  }>({ open: false });

  const [adjustModal, setAdjustModal] = useState<{
    open: boolean;
    productId?: string;
    variationId?: string;
  }>({ open: false });

  const [minStockTarget, setMinStockTarget] = useState<Product | null>(null);

  useEffect(() => {
    setActiveTab(defaultTab);
  }, [defaultTab]);

  useEffect(() => {
    if (searchParams.get('acao') === 'entrada') {
      setEntryModal({ open: true });
    }
  }, [searchParams]);

  function closeEntryModal() {
    setEntryModal({ open: false });
    if (searchParams.get('acao')) {
      const next = new URLSearchParams(searchParams);
      next.delete('acao');
      setSearchParams(next, { replace: true });
    }
  }

  const summary = inventoryData?.summary ?? {
    totalProducts: products.length,
    totalUnits: products.reduce((s, p) => s + p.stockQuantity, 0),
    lowStockCount: 0,
    nearMinCount: 0,
    outOfStockCount: 0,
    normalStockCount: products.length,
    totalMovements: 0,
  };

  return (
    <div className="space-y-6">
      {/* Cabeçalho + Ações Principais */}
      <div className="flex flex-col xl:flex-row xl:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-brand-950 tracking-tight">
            Controle de Estoque
          </h1>
          <p className="text-xs sm:text-sm text-stone-500 mt-0.5">
            Gerencie entradas, saídas manuais, ajustes, variações e histórico completo de movimentações.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setEntryModal({ open: true })}
            className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-brand-900 hover:bg-brand-800 text-white text-xs font-bold shadow-xs cursor-pointer"
          >
            <ArrowUpCircle size={15} />
            <span>Entrada de Mercadoria</span>
          </button>

          <button
            type="button"
            onClick={() => setExitModal({ open: true })}
            className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-white hover:bg-rose-50 text-rose-700 border border-rose-200 text-xs font-bold shadow-xs cursor-pointer"
          >
            <ArrowDownCircle size={15} />
            <span>Saída Manual</span>
          </button>

          <button
            type="button"
            onClick={() => setAdjustModal({ open: true })}
            className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-white hover:bg-stone-50 text-stone-800 border border-stone-200 text-xs font-bold shadow-xs cursor-pointer"
          >
            <Sliders size={15} />
            <span>Ajustar Estoque</span>
          </button>
        </div>
      </div>

      {/* Indicadores */}
      <InventorySummaryCards summary={summary} />

      {/* Alertas automáticos */}
      <InventoryAlertsBanner
        products={products}
        onQuickEntry={(product) =>
          setEntryModal({
            open: true,
            productId: product.id,
            variationId: product.variations[0]?.id,
          })
        }
      />

      {/* Navegação entre Painel e Histórico */}
      <div className="flex items-center gap-2 border-b border-stone-200">
        <Link
          to="/admin/estoque"
          onClick={() => setActiveTab('overview')}
          className={`inline-flex items-center gap-2 px-4 py-2.5 text-xs sm:text-sm font-bold border-b-2 transition-colors ${
            activeTab === 'overview'
              ? 'border-brand-900 text-brand-900'
              : 'border-transparent text-stone-500 hover:text-stone-800'
          }`}
        >
          <Boxes size={16} />
          <span>Saldos e Produtos</span>
        </Link>

        <Link
          to="/admin/estoque/historico"
          onClick={() => setActiveTab('history')}
          className={`inline-flex items-center gap-2 px-4 py-2.5 text-xs sm:text-sm font-bold border-b-2 transition-colors ${
            activeTab === 'history'
              ? 'border-brand-900 text-brand-900'
              : 'border-transparent text-stone-500 hover:text-stone-800'
          }`}
        >
          <History size={16} />
          <span>Histórico de Movimentações ({summary.totalMovements})</span>
        </Link>
      </div>

      {/* Conteúdo da Aba */}
      {activeTab === 'overview' ? (
        <InventoryTable
          products={products}
          lastMovementByProduct={inventoryData?.lastMovementByProduct ?? {}}
          onOpenEntry={(p, vId) =>
            setEntryModal({ open: true, productId: p.id, variationId: vId })
          }
          onOpenExit={(p, vId) =>
            setExitModal({ open: true, productId: p.id, variationId: vId })
          }
          onOpenAdjustment={(p, vId) =>
            setAdjustModal({ open: true, productId: p.id, variationId: vId })
          }
          onEditMinStock={(p) => setMinStockTarget(p)}
        />
      ) : (
        <StockHistoryView
          movements={inventoryData?.movements ?? []}
          products={products}
        />
      )}

      {/* Modais de Operação */}
      <StockEntryModal
        isOpen={entryModal.open}
        products={products}
        initialProductId={entryModal.productId}
        initialVariationId={entryModal.variationId}
        isSubmitting={isSubmitting}
        onClose={closeEntryModal}
        onSubmit={async (input) => {
          await registerEntry(input);
        }}
      />

      <StockExitModal
        isOpen={exitModal.open}
        products={products}
        initialProductId={exitModal.productId}
        initialVariationId={exitModal.variationId}
        isSubmitting={isSubmitting}
        onClose={() => setExitModal({ open: false })}
        onSubmit={async (input) => {
          await registerExit(input);
        }}
      />

      <StockAdjustmentModal
        isOpen={adjustModal.open}
        products={products}
        initialProductId={adjustModal.productId}
        initialVariationId={adjustModal.variationId}
        isSubmitting={isSubmitting}
        onClose={() => setAdjustModal({ open: false })}
        onSubmit={async (input) => {
          await registerAdjustment(input);
        }}
      />

      <MinStockModal
        product={minStockTarget}
        isSubmitting={isSubmitting}
        onClose={() => setMinStockTarget(null)}
        onSave={async (productId, minStock) => {
          await updateMinStock({ productId, minStock });
        }}
      />
    </div>
  );
}
