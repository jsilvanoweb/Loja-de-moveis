import type { Customer, CustomerUpsertPayload, PersonType } from '../types/customer';
import { isValidEmail } from './formatters';
import { isValidDocumentFormat, isValidPhone, onlyDigits } from './validators';

function escapeCsvCell(value: string): string {
  const clean = value.replace(/"/g, '""');
  return `"${clean}"`;
}

export function exportCustomersToCsv(customers: Customer[]): string {
  const headers = [
    'codigo',
    'tipo',
    'nome',
    'documento',
    'email',
    'telefone',
    'whatsapp',
    'cidade',
    'uf',
    'origem',
    'status',
    'cadastro',
  ];

  const rows = customers.map((c) => {
    const primaryAddr =
      c.addresses.find((a) => a.isPrimary) ?? c.addresses[0];
    return [
      c.code,
      c.personType,
      c.name,
      c.document,
      c.email,
      c.phone,
      c.whatsapp,
      primaryAddr?.city ?? '',
      primaryAddr?.state ?? '',
      c.origin,
      c.status === 'active' ? 'Ativo' : 'Inativo',
      c.createdAt,
    ]
      .map((cell) => escapeCsvCell(String(cell)))
      .join(';');
  });

  return '\uFEFF' + [headers.join(';'), ...rows].join('\n');
}

export function downloadCsvFile(filename: string, content: string): void {
  const blob = new Blob([content], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.setAttribute('download', filename);
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

export interface CsvImportPreviewRow {
  lineNumber: number;
  valid: boolean;
  errors: string[];
  payload: CustomerUpsertPayload;
}

export function parseCustomersCsv(
  rawText: string,
  existingCustomers: Customer[]
): CsvImportPreviewRow[] {
  const lines = rawText
    .replace(/\r/g, '')
    .split('\n')
    .map((l) => l.trim())
    .filter(Boolean);

  if (lines.length === 0) return [];

  const separator = lines[0].includes(';') ? ';' : ',';
  const startIndex = lines[0].toLowerCase().includes('nome') || lines[0].toLowerCase().includes('email') ? 1 : 0;

  const seenDocs = new Set(
    existingCustomers
      .map((c) => onlyDigits(c.document))
      .filter(Boolean)
  );

  const preview: CsvImportPreviewRow[] = [];

  for (let i = startIndex; i < lines.length; i++) {
    const cols = lines[i]
      .split(separator)
      .map((c) => c.replace(/^"|"$/g, '').trim());

    // Formato esperado: nome;tipo(PF/PJ);documento;email;telefone;whatsapp;cidade;uf
    const [
      name = '',
      rawType = 'PF',
      document = '',
      email = '',
      phone = '',
      whatsapp = '',
      city = '',
      state = '',
    ] = cols;

    const personType: PersonType =
      rawType.toUpperCase() === 'PJ' ? 'PJ' : 'PF';

    const rowErrors: string[] = [];
    if (!name) rowErrors.push('Nome obrigatório');
    if (!isValidEmail(email)) rowErrors.push('E-mail inválido');
    if (!isValidPhone(phone)) rowErrors.push('Telefone inválido');
    if (document && !isValidDocumentFormat(document, personType)) {
      rowErrors.push(personType === 'PF' ? 'CPF deve ter 11 dígitos' : 'CNPJ deve ter 14 dígitos');
    }

    const docDigits = onlyDigits(document);
    if (docDigits && seenDocs.has(docDigits)) {
      rowErrors.push('CPF/CNPJ duplicado');
    } else if (docDigits) {
      seenDocs.add(docDigits);
    }

    const payload: CustomerUpsertPayload = {
      personType,
      name,
      document,
      status: 'active',
      phone,
      whatsapp: whatsapp || phone,
      email,
      contactPreference: 'WhatsApp',
      addresses: city
        ? [
            {
              id: `addr-imp-${Date.now()}-${i}`,
              label: 'Principal',
              zipCode: '',
              street: 'A confirmar',
              number: 'S/N',
              neighborhood: '',
              city,
              state: state.toUpperCase().slice(0, 2) || 'SP',
              isPrimary: true,
              isBilling: true,
              isDelivery: true,
            },
          ]
        : [],
      origin: 'Importação CSV',
      internalNotes: 'Importado via planilha CSV demonstrativa.',
      purchasePreferences: '',
      marketingOptIn: false,
      tagIds: ['tag-new'],
    };

    preview.push({
      lineNumber: i + 1,
      valid: rowErrors.length === 0,
      errors: rowErrors,
      payload,
    });
  }

  return preview;
}
