import { useMemo, useState, type ChangeEvent } from 'react';
import { AlertCircle, CheckCircle2, Download, Upload, X } from 'lucide-react';
import type { Customer, CustomerUpsertPayload } from '../../../types/customer';
import { downloadCsvFile, parseCustomersCsv } from '../../../utils/customerCsv';

interface CustomerCsvImportModalProps {
  isOpen: boolean;
  existingCustomers: Customer[];
  isImporting: boolean;
  onClose: () => void;
  onConfirmImport: (payloads: CustomerUpsertPayload[]) => Promise<void>;
}

const SAMPLE_CSV =
  'nome;tipo;documento;email;telefone;whatsapp;cidade;uf\n' +
  'Beatriz Lima (Demo);PF;666.777.888-99;beatriz.demo@exemplo.com;(11) 3344-5566;(11) 9 9344-5566;São Paulo;SP\n' +
  'Studio Casa Norte Ltda (Demo);PJ;77.888.999/0001-11;contato.norte@exemplo.com;(41) 3011-2233;(41) 9 9011-2233;Curitiba;PR';

export function CustomerCsvImportModal({
  isOpen,
  existingCustomers,
  isImporting,
  onClose,
  onConfirmImport,
}: CustomerCsvImportModalProps) {
  const [csvText, setCsvText] = useState('');

  const previewRows = useMemo(
    () => parseCustomersCsv(csvText, existingCustomers),
    [csvText, existingCustomers]
  );

  if (!isOpen) return null;

  const validRows = previewRows.filter((r) => r.valid);

  function handleFileChange(e: ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      setCsvText(String(reader.result || ''));
    };
    reader.readAsText(file, 'utf-8');
    e.target.value = '';
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div
        className="fixed inset-0 bg-black/50 backdrop-blur-xs"
        onClick={onClose}
      />
      <div className="relative z-10 bg-white rounded-3xl shadow-2xl border border-stone-200 w-full max-w-3xl max-h-[90vh] overflow-y-auto">
        <div className="px-6 py-4 border-b border-stone-100 flex items-center justify-between">
          <div>
            <h2 className="text-lg font-extrabold text-brand-950">
              Importar Clientes via CSV
            </h2>
            <p className="text-xs text-stone-500">
              Pré-visualize e valide e-mails, telefones e duplicidade de CPF/CNPJ antes de importar.
            </p>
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
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap items-center gap-2">
              <label className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-brand-50 hover:bg-brand-100 text-brand-900 text-xs font-bold cursor-pointer">
                <Upload size={14} />
                <span>Selecionar arquivo .csv</span>
                <input
                  type="file"
                  accept=".csv,text/csv"
                  onChange={handleFileChange}
                  className="hidden"
                />
              </label>

              <button
                type="button"
                onClick={() => setCsvText(SAMPLE_CSV)}
                className="px-3.5 py-2 rounded-xl border border-stone-200 bg-white hover:bg-stone-50 text-xs font-semibold text-stone-700 cursor-pointer"
              >
                Carregar exemplo
              </button>
            </div>

            <button
              type="button"
              onClick={() => downloadCsvFile('modelo-clientes-demo.csv', SAMPLE_CSV)}
              className="inline-flex items-center gap-1.5 text-xs font-bold text-brand-900 hover:underline cursor-pointer"
            >
              <Download size={14} />
              <span>Baixar modelo CSV</span>
            </button>
          </div>

          <textarea
            rows={4}
            value={csvText}
            onChange={(e) => setCsvText(e.target.value)}
            placeholder="Cole o conteúdo CSV aqui (colunas: nome;tipo;documento;email;telefone;whatsapp;cidade;uf)..."
            className="w-full p-3 rounded-xl border border-stone-200 font-mono text-xs focus:outline-none focus:border-brand-700"
          />

          {previewRows.length > 0 && (
            <div className="space-y-2">
              <div className="flex items-center justify-between text-xs font-bold">
                <span className="text-stone-700">
                  Pré-visualização ({previewRows.length} linha(s))
                </span>
                <span className="text-emerald-700">
                  {validRows.length} válida(s) •{' '}
                  {previewRows.length - validRows.length} com erro
                </span>
              </div>

              <div className="overflow-x-auto rounded-xl border border-stone-200 max-h-56">
                <table className="w-full text-left text-xs">
                  <thead className="bg-stone-50 text-stone-500">
                    <tr>
                      <th className="py-2 px-3">Linha</th>
                      <th className="py-2 px-3">Nome</th>
                      <th className="py-2 px-3">E-mail</th>
                      <th className="py-2 px-3">Documento</th>
                      <th className="py-2 px-3">Validação</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-stone-100">
                    {previewRows.map((row) => (
                      <tr key={row.lineNumber}>
                        <td className="py-2 px-3 text-stone-400">#{row.lineNumber}</td>
                        <td className="py-2 px-3 font-semibold">{row.payload.name || '—'}</td>
                        <td className="py-2 px-3">{row.payload.email || '—'}</td>
                        <td className="py-2 px-3 font-mono">
                          {row.payload.document || '—'}
                        </td>
                        <td className="py-2 px-3">
                          {row.valid ? (
                            <span className="inline-flex items-center gap-1 text-emerald-700 font-bold">
                              <CheckCircle2 size={13} />
                              <span>Válido</span>
                            </span>
                          ) : (
                            <span className="inline-flex items-center gap-1 text-rose-600 font-semibold">
                              <AlertCircle size={13} />
                              <span>{row.errors.join(', ')}</span>
                            </span>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </div>

        <div className="px-6 py-4 border-t border-stone-100 bg-stone-50 flex justify-end gap-2.5">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 rounded-xl border border-stone-200 bg-white text-xs font-semibold text-stone-700 cursor-pointer"
          >
            Cancelar
          </button>
          <button
            type="button"
            disabled={validRows.length === 0 || isImporting}
            onClick={async () => {
              await onConfirmImport(validRows.map((r) => r.payload));
              setCsvText('');
              onClose();
            }}
            className="px-5 py-2 rounded-xl bg-brand-900 hover:bg-brand-800 disabled:bg-stone-300 text-white text-xs font-bold cursor-pointer"
          >
            Importar {validRows.length} Registro(s) Válido(s)
          </button>
        </div>
      </div>
    </div>
  );
}
