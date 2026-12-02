import { useState } from 'react';
import { Flame, Plus, Power, X } from 'lucide-react';
import { useQuery } from '@tanstack/react-query';
import { FlashSaleCountdown } from '../../promotions/FlashSaleCountdown';
import { formatCentsBRL, toCents } from '../../../services/installmentCalculator';
import { productRepository } from '../../../services/productRepository';
import type { FlashSale } from '../../../types/promotion';

interface FlashSaleManagementProps {
  flashSales: FlashSale[];
  onSave: (
    input: Omit<FlashSale, 'id' | 'soldCount' | 'createdAt'> & { id?: string }
  ) => void;
}

export function FlashSaleManagement({
  flashSales,
  onSave,
}: FlashSaleManagementProps) {
  const { data: products = [] } = useQuery({
    queryKey: ['admin', 'products'],
    queryFn: () => productRepository.getAll(),
  });

  const [open, setOpen] = useState(false);
  const [title, setTitle] = useState('');
  const [productId, setProductId] = useState(() => products[0]?.id ?? '');
  const [promoReais, setPromoReais] = useState('849');
  const [startDT, setStartDT] = useState(() =>
    new Date().toISOString().slice(0, 16)
  );
  const [endDT, setEndDT] = useState('2026-12-20T23:59');
  const [allocatedStock, setAllocatedStock] = useState(5);
  const [perCustLimit, setPerCustLimit] = useState(1);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || !productId) return;
    onSave({
      title: title.trim(),
      productId,
      promoPriceCents: toCents(Number(promoReais) || 0),
      startDateTime: startDT,
      endDateTime: endDT,
      allocatedStock,
      perCustomerLimit: perCustLimit,
      badgeLabel: 'Oferta Relâmpago',
      featuredOnHome: true,
      status: 'active',
    });
    setTitle('');
    setOpen(false);
  };

  return (
    <div className="space-y-4 text-xs">
      <div className="flex flex-wrap items-center justify-between gap-3 bg-amber-50 border border-amber-200 rounded-2xl p-4 text-amber-950">
        <div className="flex items-center gap-2">
          <Flame className="w-5 h-5 text-amber-700" />
          <span>
            <strong>Contador Real Persistente:</strong> as ofertas relâmpago
            utilizam a data e horário exatos configurados aqui (sem reiniciar ao
            atualizar a página).
          </span>
        </div>
        <button
          type="button"
          onClick={() => setOpen((v) => !v)}
          className="h-9 px-4 rounded-xl bg-brand-900 text-white font-bold inline-flex items-center gap-1.5"
        >
          <Plus className="w-4 h-4" />
          Nova Oferta Relâmpago
        </button>
      </div>

      {open && (
        <form
          onSubmit={handleSubmit}
          className="bg-white rounded-2xl border border-brand-300 p-5 space-y-3 shadow-sm"
        >
          <div className="flex justify-between">
            <strong className="text-sm text-brand-950">
              Criar Oferta Relâmpago
            </strong>
            <button type="button" onClick={() => setOpen(false)}>
              <X className="w-4 h-4" />
            </button>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <input
              required
              placeholder="Título da oferta relâmpago *"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              className="h-9 px-3 rounded-lg border border-stone-200"
            />
            <select
              value={productId}
              onChange={(e) => setProductId(e.target.value)}
              className="h-9 px-3 rounded-lg border border-stone-200 bg-white font-semibold"
            >
              {products.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name} (Est: {p.stockQuantity})
                </option>
              ))}
            </select>
            <input
              type="number"
              step="0.01"
              placeholder="Preço relâmpago (R$)"
              value={promoReais}
              onChange={(e) => setPromoReais(e.target.value)}
              className="h-9 px-3 rounded-lg border border-stone-200 font-bold"
            />
            <input
              type="datetime-local"
              value={startDT}
              onChange={(e) => setStartDT(e.target.value)}
              className="h-9 px-2 rounded-lg border border-stone-200"
            />
            <input
              type="datetime-local"
              value={endDT}
              onChange={(e) => setEndDT(e.target.value)}
              className="h-9 px-2 rounded-lg border border-stone-200"
            />
            <div className="flex gap-2">
              <input
                type="number"
                min={1}
                placeholder="Qtd estoque"
                value={allocatedStock}
                onChange={(e) => setAllocatedStock(Number(e.target.value) || 1)}
                className="w-1/2 h-9 px-2 rounded-lg border border-stone-200"
              />
              <input
                type="number"
                min={1}
                placeholder="Máx/cliente"
                value={perCustLimit}
                onChange={(e) => setPerCustLimit(Number(e.target.value) || 1)}
                className="w-1/2 h-9 px-2 rounded-lg border border-stone-200"
              />
            </div>
          </div>
          <div className="flex justify-end">
            <button
              type="submit"
              className="h-9 px-4 rounded-xl bg-brand-900 text-white font-bold"
            >
              Publicar oferta relâmpago
            </button>
          </div>
        </form>
      )}

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {flashSales.map((fs) => {
          const prod = products.find((p) => p.id === fs.productId);
          return (
            <div
              key={fs.id}
              className="bg-white rounded-2xl border border-stone-200/80 p-4 shadow-xs flex items-center justify-between gap-3"
            >
              <div className="space-y-1">
                <p className="font-extrabold text-brand-950">{fs.title}</p>
                <p className="text-stone-500">
                  {prod?.name} •{' '}
                  <strong className="text-emerald-700">
                    {formatCentsBRL(fs.promoPriceCents)}
                  </strong>{' '}
                  • Lote: {fs.allocatedStock - fs.soldCount}/{fs.allocatedStock}{' '}
                  un.
                </p>
                <FlashSaleCountdown endDateTime={fs.endDateTime} compact />
              </div>
              <button
                type="button"
                onClick={() =>
                  onSave({
                    ...fs,
                    status: fs.status === 'active' ? 'paused' : 'active',
                  })
                }
                className={`p-2 rounded-xl border ${
                  fs.status === 'active'
                    ? 'bg-emerald-50 border-emerald-200 text-emerald-700'
                    : 'bg-stone-50 border-stone-200 text-stone-500'
                }`}
              >
                <Power className="w-4 h-4" />
              </button>
            </div>
          );
        })}
      </div>
    </div>
  );
}
