import { useState } from 'react';
import { FileText, Printer, X } from 'lucide-react';
import { STORE_CONFIG } from '../../../data/storeConfig';
import type { Shipment } from '../../../types/shipping';

interface ShippingDocumentsModalProps {
  shipment: Shipment | null;
  allShipments: Shipment[];
  onClose: () => void;
}

type DocKind =
  | 'ordem'
  | 'resumo'
  | 'etiqueta'
  | 'separacao'
  | 'comprovante'
  | 'relacao_dia';

const DOC_TABS: { id: DocKind; label: string }[] = [
  { id: 'ordem', label: 'Ordem de Entrega' },
  { id: 'resumo', label: 'Resumo de Transporte' },
  { id: 'etiqueta', label: 'Etiqueta de Identificação' },
  { id: 'separacao', label: 'Lista de Separação' },
  { id: 'comprovante', label: 'Comprovante (Demo)' },
  { id: 'relacao_dia', label: 'Relação do Dia' },
];

export function ShippingDocumentsModal({
  shipment,
  allShipments,
  onClose,
}: ShippingDocumentsModalProps) {
  const [docKind, setDocKind] = useState<DocKind>('ordem');

  if (!shipment) return null;

  const targetDate = shipment.scheduledDate || shipment.estimatedDate;
  const dayShipments = allShipments.filter(
    (s) => (s.scheduledDate || s.estimatedDate) === targetDate
  );

  return (
    <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4">
      <div className="bg-white rounded-2xl max-w-3xl w-full shadow-2xl border border-stone-200 overflow-hidden max-h-[92vh] flex flex-col">
        <div className="px-5 py-3.5 bg-brand-950 text-white flex flex-wrap items-center justify-between gap-2 print:hidden">
          <div className="flex items-center gap-2">
            <FileText className="w-4 h-4 text-gold-400" />
            <div>
              <h3 className="text-sm font-bold">
                Documentos Operacionais — {shipment.deliveryCode}
              </h3>
              <p className="text-[11px] text-white/70">
                Controles internos de logística (não substituem NF-e / CT-e)
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => window.print()}
              className="h-8 px-3 rounded-lg bg-gold-500 text-brand-950 text-xs font-bold inline-flex items-center gap-1.5"
            >
              <Printer className="w-3.5 h-3.5" />
              Imprimir / Salvar PDF
            </button>
            <button
              type="button"
              onClick={onClose}
              className="p-1.5 rounded-lg hover:bg-white/10"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Seletor de Documento */}
        <div className="px-5 py-2.5 bg-cream-50 border-b border-stone-200 flex flex-wrap gap-1.5 print:hidden">
          {DOC_TABS.map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => setDocKind(t.id)}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold ${
                docKind === t.id
                  ? 'bg-brand-900 text-white'
                  : 'bg-white border border-stone-200 text-stone-700'
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>

        {/* Conteúdo Imprimível */}
        <div className="p-6 sm:p-8 overflow-y-auto text-xs text-stone-700 space-y-5">
          <div className="flex items-start justify-between border-b border-stone-200 pb-4">
            <div>
              <p className="text-base font-extrabold text-brand-950">
                {STORE_CONFIG.name}
              </p>
              <p className="text-stone-500">{STORE_CONFIG.address}</p>
              <p className="text-stone-500">
                Tel: {STORE_CONFIG.phone} • CNPJ: {STORE_CONFIG.cnpj}
              </p>
            </div>
            <div className="text-right">
              <span className="inline-block px-2 py-0.5 rounded bg-amber-50 border border-amber-200 text-amber-800 text-[10px] font-bold uppercase mb-1">
                Controle Operacional • Não é Documento Fiscal
              </span>
              <p className="font-extrabold text-brand-950 text-sm">
                {DOC_TABS.find((d) => d.id === docKind)?.label}
              </p>
              <p className="text-stone-500">
                Ref.: {shipment.deliveryCode} / Pedido {shipment.orderNumber}
              </p>
            </div>
          </div>

          {docKind === 'etiqueta' && (
            <div className="border-2 border-dashed border-brand-900 rounded-2xl p-6 max-w-md mx-auto space-y-3 bg-cream-50/40">
              <div className="flex justify-between items-center border-b border-stone-200 pb-2">
                <strong className="text-base text-brand-950">
                  {STORE_CONFIG.name}
                </strong>
                <span className="font-mono font-bold">
                  {shipment.trackingCode}
                </span>
              </div>
              <div>
                <span className="text-[10px] uppercase text-stone-400">
                  Destinatário
                </span>
                <p className="text-sm font-extrabold text-brand-950">
                  {shipment.customerNameSnapshot}
                </p>
                {shipment.deliveryAddressSnapshot ? (
                  <p>
                    {shipment.deliveryAddressSnapshot.street},{' '}
                    {shipment.deliveryAddressSnapshot.number} —{' '}
                    {shipment.deliveryAddressSnapshot.neighborhood}
                    <br />
                    <strong>
                      {shipment.deliveryAddressSnapshot.city}/
                      {shipment.deliveryAddressSnapshot.state} — CEP{' '}
                      {shipment.deliveryAddressSnapshot.zipCode}
                    </strong>
                  </p>
                ) : (
                  <p>RETIRADA NA LOJA</p>
                )}
              </div>
              <div className="flex justify-between pt-2 border-t border-stone-200 text-[11px]">
                <span>Pedido: {shipment.orderNumber}</span>
                <span>Peso: {shipment.totalWeightKg} kg</span>
                <span>Volumes: {shipment.items.reduce((a, i) => a + i.quantity, 0)}</span>
              </div>
            </div>
          )}

          {docKind === 'relacao_dia' && (
            <div className="space-y-3">
              <p className="font-bold text-brand-950">
                Relação de Entregas — Data:{' '}
                {new Date(`${targetDate}T12:00:00`).toLocaleDateString('pt-BR')} (
                {dayShipments.length} entrega(s))
              </p>
              <table className="w-full border-collapse">
                <thead>
                  <tr className="border-b border-stone-200 text-[10px] uppercase text-stone-500">
                    <th className="py-2 text-left">Entrega / Pedido</th>
                    <th className="py-2 text-left">Cliente</th>
                    <th className="py-2 text-left">Destino</th>
                    <th className="py-2 text-left">Responsável</th>
                    <th className="py-2 text-left">Situação</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-stone-100">
                  {dayShipments.map((s) => (
                    <tr key={s.id}>
                      <td className="py-2 font-bold">
                        {s.deliveryCode} ({s.orderNumber})
                      </td>
                      <td className="py-2">{s.customerNameSnapshot}</td>
                      <td className="py-2">
                        {s.deliveryAddressSnapshot
                          ? `${s.deliveryAddressSnapshot.city}/${s.deliveryAddressSnapshot.state}`
                          : 'Retirada Loja'}
                      </td>
                      <td className="py-2">
                        {s.carrierName || s.driverName || s.methodName}
                      </td>
                      <td className="py-2">{s.status}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          {docKind !== 'etiqueta' && docKind !== 'relacao_dia' && (
            <>
              <div className="grid grid-cols-2 gap-4 bg-cream-50 rounded-xl p-4 border border-stone-200">
                <div>
                  <span className="text-[10px] uppercase text-stone-400">
                    Destinatário
                  </span>
                  <p className="font-bold text-brand-950">
                    {shipment.customerNameSnapshot}
                  </p>
                  <p>{shipment.customerPhoneSnapshot}</p>
                  {shipment.deliveryAddressSnapshot ? (
                    <p>
                      {shipment.deliveryAddressSnapshot.street},{' '}
                      {shipment.deliveryAddressSnapshot.number} —{' '}
                      {shipment.deliveryAddressSnapshot.city}/
                      {shipment.deliveryAddressSnapshot.state} (
                      {shipment.deliveryAddressSnapshot.zipCode})
                    </p>
                  ) : (
                    <p>Retirada na Loja Física</p>
                  )}
                </div>
                <div>
                  <span className="text-[10px] uppercase text-stone-400">
                    Dados Logísticos
                  </span>
                  <p>
                    <strong>Modalidade:</strong> {shipment.methodName}
                  </p>
                  <p>
                    <strong>Responsável:</strong>{' '}
                    {shipment.carrierName || shipment.driverName || 'A definir'}
                  </p>
                  <p>
                    <strong>Previsão:</strong>{' '}
                    {new Date(
                      `${shipment.scheduledDate || shipment.estimatedDate}T12:00:00`
                    ).toLocaleDateString('pt-BR')}
                  </p>
                  <p>
                    <strong>Rastreio:</strong> {shipment.trackingCode}
                  </p>
                </div>
              </div>

              <table className="w-full border-collapse">
                <thead>
                  <tr className="border-b border-stone-200 text-[10px] uppercase text-stone-500">
                    <th className="py-2 text-left">SKU</th>
                    <th className="py-2 text-left">Produto</th>
                    <th className="py-2 text-center">Qtd.</th>
                    <th className="py-2 text-right">Peso</th>
                    <th className="py-2 text-center">Conferência</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-stone-100">
                  {shipment.items.map((item) => (
                    <tr key={item.orderItemId}>
                      <td className="py-2 font-mono">{item.productSku}</td>
                      <td className="py-2 font-bold text-brand-950">
                        {item.productName}
                      </td>
                      <td className="py-2 text-center">{item.quantity}</td>
                      <td className="py-2 text-right">{item.weightKg} kg</td>
                      <td className="py-2 text-center">[ &nbsp; ] OK</td>
                    </tr>
                  ))}
                </tbody>
              </table>

              {docKind === 'comprovante' && (
                <div className="border border-stone-300 rounded-xl p-4 space-y-4">
                  <p className="font-bold text-brand-950">
                    Termo Demonstrativo de Recebimento
                  </p>
                  <p className="text-stone-600">
                    Declaro ter conferido e recebido os volumes descritos acima
                    referentes ao pedido {shipment.orderNumber}.
                  </p>
                  <div className="grid grid-cols-2 gap-6 pt-4">
                    <div className="border-t border-stone-400 pt-1 text-center text-[11px]">
                      Assinatura do Recebedor ({shipment.proof?.receiverName || '________________'})
                    </div>
                    <div className="border-t border-stone-400 pt-1 text-center text-[11px]">
                      Data e Hora: {shipment.proof ? new Date(shipment.proof.deliveredAt).toLocaleString('pt-BR') : '____/____/______ __:__'}
                    </div>
                  </div>
                </div>
              )}
            </>
          )}
        </div>
      </div>
    </div>
  );
}
