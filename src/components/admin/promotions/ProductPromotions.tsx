import { useState } from 'react';
import { History, Plus, Power, Tag, X } from 'lucide-react';
import { useQuery } from '@tanstack/react-query';
import { CAMPAIGN_STATUS_STYLES } from '../../../data/promotionConfig';
import {
  formatCentsBRL,
  toCents,
} from '../../../services/installmentCalculator';
import { productRepository } from '../../../services/productRepository';
import type { ProductPromotion } from '../../../types/promotion';

interface ProductPromotionsProps {
  promotions: ProductPromotion[];
  onSave: (
    input: Omit<
      ProductPromotion,
      'id' | 'soldCount' | 'priceHistory' | 'createdAt'
    > & { id?: string }
  ) => void;
}

export function ProductPromotions({
  promotions,
  onSave,
}: ProductPromotionsProps) {
  const { data: products = [] } = useQuery({
    queryKey: ['admin', 'products'],
    queryFn: () => productRepository.getAll(),
  });

  const [open, setOpen] = useState(false);
  const [selectedProdId, setSelectedProdId] = useState(
    () => products[0]?.id ?? ''
  );
  const [promoPriceReais, setPromoPriceReais] = useState('1499');
  const [startDT, setStartDT] = useState(() =>
    new Date().toISOString().slice(0, 16)
  );
  const [endDT, setEndDT] = useState('2027-03-31T23:59');
  const [stockLimit, setStockLimit] = useState('');
  const [perCustLimit, setPerCustLimit] = useState('2');
  const [badgeLabel, setBadgeLabel] = useState('Oferta Especial');
  const [featuredOnHome, setFeaturedOnHome] = useState(true);
  const [historyTarget, setHistoryTarget] = useState<ProductPromotion | null>(
    null
  );

  const selectedProduct = products.find((p) => p.id === selectedProdId);
  const origCents = selectedProduct
    ? toCents(
        selectedProduct.originalPrice > selectedProduct.price
          ? selectedProduct.originalPrice
          : selectedProduct.price
      )
    : 0;
  const promoCents = toCents(Number(promoPriceReais) || 0);
  const autoDiscPercent =
    origCents > 0 && promoCents < origCents
      ? Math.round(((origCents - promoCents) / origCents) * 100)
      : 0;

  const handleCreate = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedProduct || promoCents <= 0) return;
    onSave({
      productId: selectedProduct.id,
      originalPriceCents: origCents,
      promoPriceCents: promoCents,
      discountPercent: autoDiscPercent,
      startDateTime: startDT,
      endDateTime: endDT,
      campaignStockLimit: stockLimit ? Number(stockLimit) : null,
      perCustomerLimit: perCustLimit ? Number(perCustLimit) : null,
      featuredOnHome,
      badgeLabel: badgeLabel.trim() || `-${autoDiscPercent}% OFF`,
      status: 'active',
    });
    setOpen(false);
  };

  return (
    <div className="space-y-4 text-xs">
      <div className="flex flex-wrap items-center justify-between gap-3 bg-brand-50/70 border border-brand-200 rounded-2xl p-4 text-brand-950">
        <span>
          <strong>Preço-base preservado:</strong> ao encerrar ou pausar uma
          promoção de produto, o preço normal original do catálogo é restaurado
          automaticamente sem perda de histórico.
        </span>
        <button
          type="button"
          onClick={() => setOpen((v) => !v)}
          className="h-9 px-4 rounded-xl bg-brand-900 text-white font-bold inline-flex items-center gap-1.5"
        >
          <Plus className="w-4 h-4" />
          Nova Promoção de Produto
        </button>
      </div>

      {open && (
        <form
          onSubmit={handleCreate}
          className="bg-white rounded-2xl border border-brand-300 p-5 space-y-3 shadow-sm"
        >
          <div className="flex justify-between items-center">
            <strong className="text-sm text-brand-950">
              Configurar Promoção por Produto
            </strong>
            <button type="button" onClick={() => setOpen(false)}>
              <X className="w-4 h-4" />
            </button>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div className="sm:col-span-2">
              <label className="block font-bold text-stone-600 mb-1">
                Produto
              </label>
              <select
                value={selectedProdId}
                onChange={(e) => {
                  const id = e.target.value;
                  setSelectedProdId(id);
                  const found = products.find((p) => p.id === id);
                  if (found) {
                    setPromoPriceReais(
                      String(Math.round(found.price * 0.85))
                    );
                  }
                }}
                className="w-full h-9 px-3 rounded-lg border border-stone-200 bg-white font-semibold"
              >
                {products.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.name} — Base: {formatCentsBRL(toCents(p.price))} (Est:{' '}
                    {p.stockQuantity})
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block font-bold text-stone-600 mb-1">
                Preço promocional (R$) • Auto: -{autoDiscPercent}%
              </label>
              <input
                type="number"
                step="0.01"
                value={promoPriceReais}
                onChange={(e) => setPromoPriceReais(e.target.value)}
                className="w-full h-9 px-3 rounded-lg border border-stone-200 font-bold"
              />
            </div>
            <div>
              <label className="block font-bold text-stone-600 mb-1">
                Início
              </label>
              <input
                type="datetime-local"
                value={startDT}
                onChange={(e) => setStartDT(e.target.value)}
                className="w-full h-9 px-2 rounded-lg border border-stone-200"
              />
            </div>
            <div>
              <label className="block font-bold text-stone-600 mb-1">
                Encerramento
              </label>
              <input
                type="datetime-local"
                value={endDT}
                onChange={(e) => setEndDT(e.target.value)}
                className="w-full h-9 px-2 rounded-lg border border-stone-200"
              />
            </div>
            <div>
              <label className="block font-bold text-stone-600 mb-1">
                Selo promocional
              </label>
              <input
                value={badgeLabel}
                onChange={(e) => setBadgeLabel(e.target.value)}
                className="w-full h-9 px-3 rounded-lg border border-stone-200"
              />
            </div>
            <div>
              <label className="block font-bold text-stone-600 mb-1">
                Qtd. disponível p/ campanha
              </label>
              <input
                type="number"
                min={1}
                placeholder="Sem limite extra"
                value={stockLimit}
                onChange={(e) => setStockLimit(e.target.value)}
                className="w-full h-9 px-3 rounded-lg border border-stone-200"
              />
            </div>
            <div>
              <label className="block font-bold text-stone-600 mb-1">
                Limite por cliente
              </label>
              <input
                type="number"
                min={1}
                value={perCustLimit}
                onChange={(e) => setPerCustLimit(e.target.value)}
                className="w-full h-9 px-3 rounded-lg border border-stone-200"
              />
            </div>
            <div className="flex items-end">
              <label className="flex items-center gap-2 font-bold text-brand-950 h-9">
                <input
                  type="checkbox"
                  checked={featuredOnHome}
                  onChange={(e) => setFeaturedOnHome(e.target.checked)}
                />
                Destacar na Home
              </label>
            </div>
          </div>
          <div className="flex justify-end">
            <button
              type="submit"
              className="h-9 px-4 rounded-xl bg-brand-900 text-white font-bold"
            >
              Salvar promoção
            </button>
          </div>
        </form>
      )}

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {promotions.map((pp) => {
          const prod = products.find((p) => p.id === pp.productId);
          return (
            <div
              key={pp.id}
              className="bg-white rounded-2xl border border-stone-200/80 p-4 shadow-xs flex items-center justify-between gap-3"
            >
              <div className="flex items-center gap-3 min-w-0">
                <Tag className="w-5 h-5 text-brand-900 shrink-0" />
                <div className="min-w-0">
                  <p className="font-extrabold text-brand-950 truncate">
                    {prod?.name ?? pp.productId}
                  </p>
                  <p className="text-stone-500">
                    De {formatCentsBRL(pp.originalPriceCents)} por{' '}
                    <strong className="text-emerald-700">
                      {formatCentsBRL(pp.promoPriceCents)} (-{pp.discountPercent}%)
                    </strong>
                  </p>
                  <p className="text-[11px] text-stone-400">
                    {pp.badgeLabel} • Até{' '}
                    {new Date(pp.endDateTime).toLocaleDateString('pt-BR')}
                  </p>
                </div>
              </div>
              <div className="flex items-center gap-1.5 shrink-0">
                <span
                  className={`px-2 py-0.5 rounded-full text-[10px] font-bold border ${
                    CAMPAIGN_STATUS_STYLES[pp.status]
                  }`}
                >
                  {pp.status}
                </span>
                <button
                  type="button"
                  onClick={() => setHistoryTarget(pp)}
                  title="Histórico de preços"
                  className="p-1.5 rounded-lg text-stone-600 hover:bg-stone-100"
                >
                  <History className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={() =>
                    onSave({
                      ...pp,
                      status: pp.status === 'active' ? 'ended' : 'active',
                    })
                  }
                  title="Ativar / Encerrar"
                  className="p-1.5 rounded-lg text-emerald-700 hover:bg-emerald-50"
                >
                  <Power className="w-4 h-4" />
                </button>
              </div>
            </div>
          );
        })}
      </div>

      {historyTarget && (
        <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-md w-full p-5 space-y-3 shadow-2xl">
            <div className="flex justify-between items-center border-b border-stone-100 pb-2">
              <strong className="text-sm text-brand-950">
                Histórico de Preços Praticados
              </strong>
              <button type="button" onClick={() => setHistoryTarget(null)}>
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="divide-y divide-stone-100">
              {historyTarget.priceHistory.map((h) => (
                <div key={h.id} className="py-2 flex justify-between">
                  <div>
                    <p className="font-bold text-brand-950">
                      {formatCentsBRL(h.priceCents)}
                    </p>
                    <p className="text-[11px] text-stone-500">{h.note}</p>
                  </div>
                  <span className="text-[11px] text-stone-400">
                    {new Date(h.changedAt).toLocaleString('pt-BR')}
                  </span>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
