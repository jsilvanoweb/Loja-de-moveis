import { Download, Printer } from 'lucide-react';
import {
  exportRowsToCsv,
  openPrintableFinanceDocument,
} from '../../../utils/financePrint';

interface ReportExportProps {
  filenameBase: string;
  reportTitle: string;
  periodLabel: string;
  filtersApplied?: string;
  summaryPairs?: { label: string; value: string }[];
  headers: string[];
  rows: (string | number)[][];
}

export function ReportExport({
  filenameBase,
  reportTitle,
  periodLabel,
  filtersApplied = 'Nenhum filtro adicional',
  summaryPairs = [],
  headers,
  rows,
}: ReportExportProps) {
  function handleCsv() {
    exportRowsToCsv(`${filenameBase}.csv`, headers, rows);
  }

  function handlePrint() {
    openPrintableFinanceDocument({
      title: reportTitle,
      subtitle: `Período: ${periodLabel} • Filtros: ${filtersApplied}`,
      summaryPairs,
      tableHeaders: headers,
      tableRows: rows.map((r) => r.map((c) => String(c))),
    });
  }

  return (
    <div className="flex items-center gap-2 shrink-0">
      <button
        type="button"
        onClick={handleCsv}
        className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-stone-200 bg-white hover:bg-stone-50 text-xs font-bold text-stone-700 cursor-pointer"
      >
        <Download size={14} />
        CSV
      </button>
      <button
        type="button"
        onClick={handlePrint}
        className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-brand-900 hover:bg-brand-800 text-white text-xs font-bold cursor-pointer"
      >
        <Printer size={14} />
        Imprimir / PDF
      </button>
    </div>
  );
}
