import { AppearanceService } from '../services/appearanceService';

export function exportRowsToCsv(
  filename: string,
  headers: string[],
  rows: (string | number)[][]
) {
  const lines = [
    headers.map((h) => `"${String(h).replace(/"/g, '""')}"`).join(','),
    ...rows.map((row) =>
      row.map((cell) => `"${String(cell).replace(/"/g, '""')}"`).join(',')
    ),
  ];
  const blob = new Blob([lines.join('\n')], {
    type: 'text/csv;charset=utf-8;',
  });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  link.click();
  URL.revokeObjectURL(url);
}

export interface PrintableFinanceDocumentInput {
  title: string;
  subtitle: string;
  summaryPairs: { label: string; value: string }[];
  tableHeaders: string[];
  tableRows: string[][];
}

function escapeHtml(text: string): string {
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

/**
 * Gera versão profissional para impressão / salvar como PDF pelo navegador,
 * utilizando a identidade visual configurada na Etapa 13 sem executar scripts dinâmicos.
 */
export function openPrintableFinanceDocument(doc: PrintableFinanceDocumentInput) {
  const appearance = AppearanceService.getPublishedConfig();
  const brandColor = appearance.colors.primary || '#103b24';
  const popup = window.open('', '_blank', 'width=960,height=740');
  if (!popup) return;

  const summaryHtml = doc.summaryPairs
    .map(
      (p) =>
        `<div class="stat"><div class="stat-label">${escapeHtml(p.label)}</div><div class="stat-value">${escapeHtml(p.value)}</div></div>`
    )
    .join('');

  const headCells = doc.tableHeaders
    .map((h) => `<th>${escapeHtml(h)}</th>`)
    .join('');

  const bodyRows = doc.tableRows
    .map(
      (row) =>
        `<tr>${row.map((cell) => `<td>${escapeHtml(cell)}</td>`).join('')}</tr>`
    )
    .join('');

  popup.document.write(`<!doctype html>
<html lang="pt-BR">
<head>
<meta charset="utf-8" />
<title>${escapeHtml(doc.title)} — ${escapeHtml(appearance.brand.storeName)}</title>
<style>
  body { font-family: system-ui, -apple-system, sans-serif; color: #1f2937; margin: 28px; }
  .header { border-bottom: 3px solid ${escapeHtml(brandColor)}; padding-bottom: 14px; margin-bottom: 18px; display: flex; justify-content: space-between; align-items: flex-end; gap: 16px; }
  .brand { font-size: 20px; font-weight: 800; color: ${escapeHtml(brandColor)}; }
  .meta { font-size: 11px; color: #6b7280; text-align: right; }
  h1 { font-size: 18px; margin: 0 0 4px; color: #111827; }
  .sub { font-size: 12px; color: #4b5563; margin: 0 0 16px; }
  .stats { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 10px; margin-bottom: 18px; }
  .stat { border: 1px solid #e5e7eb; border-radius: 8px; padding: 10px; background: #f9fafb; }
  .stat-label { font-size: 10px; text-transform: uppercase; color: #6b7280; font-weight: 700; }
  .stat-value { font-size: 14px; font-weight: 800; color: #111827; margin-top: 3px; }
  table { width: 100%; border-collapse: collapse; font-size: 11px; margin-top: 8px; }
  th { background: ${escapeHtml(brandColor)}; color: #ffffff; text-align: left; padding: 8px; font-weight: 700; }
  td { border-bottom: 1px solid #e5e7eb; padding: 7px 8px; }
  tr:nth-child(even) td { background: #f9fafb; }
  .disclaimer { margin-top: 20px; padding: 10px; border: 1px dashed #d1d5db; background: #fffbeb; font-size: 11px; color: #78350f; border-radius: 6px; }
  @media print { button.no-print { display: none; } }
</style>
</head>
<body>
  <div class="header">
    <div>
      <div class="brand">${escapeHtml(appearance.brand.storeName)}</div>
      <div style="font-size:11px;color:#6b7280">${escapeHtml(appearance.brand.slogan)} • ${escapeHtml(appearance.brand.cnpj)}</div>
    </div>
    <div class="meta">
      <div>${escapeHtml(appearance.brand.phone)} • ${escapeHtml(appearance.brand.email)}</div>
      <div>Emitido em ${new Date().toLocaleString('pt-BR')}</div>
    </div>
  </div>
  <h1>${escapeHtml(doc.title)}</h1>
  <p class="sub">${escapeHtml(doc.subtitle)}</p>
  ${doc.summaryPairs.length > 0 ? `<div class="stats">${summaryHtml}</div>` : ''}
  <table>
    <thead><tr>${headCells}</tr></thead>
    <tbody>${bodyRows}</tbody>
  </table>
  <div class="disclaimer">
    <strong>Documento de Controle Gerencial (Demonstração):</strong> Este comprovante/relatório tem finalidade exclusivamente gerencial no ambiente frontend, não substituindo documento fiscal, contábil ou comprovante bancário oficial.
  </div>
  <div style="margin-top:16px">
    <button class="no-print" onclick="window.print()" style="padding:8px 16px;background:${escapeHtml(brandColor)};color:#fff;border:none;border-radius:6px;font-weight:700;cursor:pointer;">Imprimir / Salvar PDF</button>
  </div>
</body>
</html>`);
  popup.document.close();
}
