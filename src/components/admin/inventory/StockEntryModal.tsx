import { useEffect, useState, type FormEvent } from 'react';
import { ArrowUpCircle, X } from 'lucide-react';
import type { Product } from '../../../types';
import type { StockEntryInput } from '../../../types/inventory';
import { useAdminSuppliersQuery } from '../../../hooks/useAdminSuppliers';
import { formatCurrencyBRL } from '../../../utils/formatters';

interface StockEntryModalProps {
  isOpen: boolean;
  products: Product[];
  initialProductId?: string;
  initialVariationId?: string;
  isSubmitting: boolean;
  onClose: () => void;
  onSubmit: (input: StockEntryInput) => Promise<void>;
}

export function StockEntryModal({
  isOpen,
  products,
  initialProductId,
  initialVariationId,
  isSubmitting,
  onClose,
  onSubmit,
}: StockEntryModalProps) {
  const { data: suppliers = [] } = useAdminSuppliersQuery();
  const activeSuppliers = suppliers.filter((s) => s.status === 'active');

  const [productId, setProductId] = useState(
    initialProductId || products[0]?.id || ''
  );
  const [variationId, setVariationId] = useState(initialVariationId || '');
  const [quantity, setQuantity] = useState('1');
  const [date, setDate] = useState(new Date().toISOString().slice(0, 10));
  const [supplierId, setSupplierId] = useState('');
  const [customSupplier, setCustomSupplier] = useState('');
  const [invoiceNumber, setInvoiceNumber] = useState('');
  const [unitCost, setUnitCost] = useState('');
  const [responsible, setResponsible] = useState('Ana Paula (Admin)');
  const [notes, setNotes] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    if (isOpen) {
      const targetProdId = initialProductId || products[0]?.id || '';
      setProductId(targetProdId);
      const prod = products.find((p) => p.id === targetProdId);
      setVariationId(
        initialVariationId || (prod?.variations[0]?.id ?? '')
      );
      const defaultSupId =
        prod?.primarySupplierId &&
        activeSuppliers.some((s) => s.id === prod.primarySupplierId)
          ? prod.primarySupplierId
          : activeSuppliers[0]?.id ?? '';
      setSupplierId(defaultSupId);
      setCustomSupplier('');
      setQuantity('1');
      setError('');
    }
  }, [isOpen, initialProductId, initialVariationId, products, suppliers.length]);

  if (!isOpen) return null;

  const selectedProduct = products.find((p) => p.id === productId);
  const variations = selectedProduct?.variations ?? [];
  const selectedVariation = variations.find((v) => v.id === variationId);
  const currentBalance =
    variations.length > 0
      ? selectedVariation?.stock ?? 0
      : selectedProduct?.stockQuantity ?? 0;

  const selectedSupplierObj = activeSuppliers.find((s) => s.id === supplierId);
  const resolvedSupplierName =
    supplierId === 'other'
      ? customSupplier.trim()
      : selectedSupplierObj?.tradeName ?? '';

  const parsedUnitCost = Number(unitCost) || 0;
  const parsedQty = Number(quantity) || 0;
  const calculatedTotalCost =
    parsedUnitCost > 0 && parsedQty > 0 ? parsedUnitCost * parsedQty : 0;

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    const qty = Number(quantity);
    if (!productId) {
      setError('Selecione um produto.');
      return;
    }
    if (variations.length > 0 && !variationId) {
      setError('Selecione a variação do produto.');
      return;
    }
    if (qty <= 0 || Number.isNaN(qty)) {
      setError('A quantidade recebida deve ser maior que zero.');
      return;
    }
    if (!resolvedSupplierName) {
      setError('Selecione ou informe o fornecedor responsável pela entrada.');
      return;
    }

    try {
      await onSubmit({
        productId,
        variationId: variations.length > 0 ? variationId : undefined,
        quantity: qty,
        date,
        supplierId: supplierId !== 'other' ? supplierId || undefined : undefined,
        supplier: resolvedSupplierName,
        invoiceNumber,
        unitCost: unitCost ? Number(unitCost) : undefined,
        responsible,
        notes,
      });
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erro ao registrar entrada.');
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div
        className="fixed inset-0 bg-black/50 backdrop-blur-xs"
        onClick={onClose}
      />
      <form
        onSubmit={handleSubmit}
        className="relative z-10 bg-white rounded-3xl shadow-2xl border border-stone-200 w-full max-w-xl max-h-[92vh] overflow-y-auto"
      >
        <div className="px-6 py-4 border-b border-stone-100 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-emerald-100 text-emerald-700 flex items-center justify-center">
              <ArrowUpCircle size={20} />
            </div>
            <div>
              <h2 className="text-base font-extrabold text-stone-900">
                Registrar Entrada de Estoque
              </h2>
              <p className="text-xs text-stone-500">
                Recebimento de mercadorias com atualização automática de saldo
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Fechar"
            className="p-2 rounded-xl hover:bg-stone-100 text-stone-500 cursor-pointer"
          >
            <X size={18} />
          </button>
        </div>

        <div className="p-6 space-y-4 text-xs sm:text-sm">
          {error && (
            <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-xs text-rose-700 font-semibold">
              {error}
            </div>
          )}

          <div>
            <label className="block text-xs font-bold text-stone-700 mb-1">
              Produto *
            </label>
            <select
              value={productId}
              onChange={(e) => {
                const nextId = e.target.value;
                setProductId(nextId);
                const prod = products.find((p) => p.id === nextId);
                setVariationId(prod?.variations[0]?.id ?? '');
              }}
              className="w-full px-3.5 py-2.5 rounded-xl border border-stone-200 bg-white text-sm"
            >
              {products.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name} ({p.sku})
                </option>
              ))}
            </select>
          </div>

          {variations.length > 0 && (
            <div>
              <label className="block text-xs font-bold text-stone-700 mb-1">
                Variação *
              </label>
              <select
                value={variationId}
                onChange={(e) => setVariationId(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl border border-stone-200 bg-white text-sm"
              >
                {variations.map((v) => (
                  <option key={v.id} value={v.id}>
                    {v.type}: {v.name} ({v.sku}) — Saldo atual: {v.stock} un.
                  </option>
                ))}
              </select>
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-bold text-stone-700 mb-1">
                Quantidade Recebida * (Saldo atual: {currentBalance} un.)
              </label>
              <input
                type="number"
                min="1"
                required
                value={quantity}
                onChange={(e) => setQuantity(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl border border-stone-200 text-sm"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-stone-700 mb-1">
                Data da Entrada *
              </label>
              <input
                type="date"
                required
                value={date}
                onChange={(e) => setDate(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl border border-stone-200 text-sm"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-bold text-stone-700 mb-1">
                Fornecedor *
              </label>
              <select
                value={supplierId}
                onChange={(e) => setSupplierId(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl border border-stone-200 bg-white text-sm"
              >
                {activeSuppliers.map((sup) => (
                  <option key={sup.id} value={sup.id}>
                    {sup.tradeName}
                    {selectedProduct?.primarySupplierId === sup.id
                      ? ' (Principal)'
                      : ''}
                  </option>
                ))}
                <option value="other">Outro fornecedor (digitar)</option>
              </select>
              {supplierId === 'other' && (
                <input
                  type="text"
                  required
                  value={customSupplier}
                  onChange={(e) => setCustomSupplier(e.target.value)}
                  placeholder="Digite o nome do fornecedor"
                  className="mt-2 w-full px-3.5 py-2 rounded-xl border border-stone-200 text-sm"
                />
              )}
            </div>

            <div>
              <label className="block text-xs font-bold text-stone-700 mb-1">
                Número da Nota Fiscal (opcional)
              </label>
              <input
                type="text"
                value={invoiceNumber}
                onChange={(e) => setInvoiceNumber(e.target.value)}
                placeholder="NF-004920"
                className="w-full px-3.5 py-2.5 rounded-xl border border-stone-200 text-sm"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-bold text-stone-700 mb-1">
                Custo Unitário (R$, opcional)
              </label>
              <input
                type="number"
                step="0.01"
                min="0"
                value={unitCost}
                onChange={(e) => setUnitCost(e.target.value)}
                placeholder="0,00"
                className="w-full px-3.5 py-2.5 rounded-xl border border-stone-200 text-sm"
              />
              {calculatedTotalCost > 0 && (
                <p className="text-[11px] font-bold text-brand-900 mt-1">
                  Valor total da entrada: {formatCurrencyBRL(calculatedTotalCost)}
                </p>
              )}
            </div>

            <div>
              <label className="block text-xs font-bold text-stone-700 mb-1">
                Responsável
              </label>
              <input
                type="text"
                value={responsible}
                onChange={(e) => setResponsible(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl border border-stone-200 text-sm"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-bold text-stone-700 mb-1">
              Observações
            </label>
            <textarea
              rows={2}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Detalhes do recebimento, lote ou conferência..."
              className="w-full px-3.5 py-2 rounded-xl border border-stone-200 text-sm"
            />
          </div>
        </div>

        <div className="px-6 py-4 border-t border-stone-100 bg-stone-50 flex justify-end gap-2.5">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2.5 rounded-xl border border-stone-200 bg-white text-xs font-semibold text-stone-700 cursor-pointer"
          >
            Cancelar
          </button>
          <button
            type="submit"
            disabled={isSubmitting}
            className="px-5 py-2.5 rounded-xl bg-brand-900 hover:bg-brand-800 text-white text-xs font-bold cursor-pointer"
          >
            Confirmar Entrada
          </button>
        </div>
      </form>
    </div>
  );
}
