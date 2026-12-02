import type { PersonType } from '../types/customer';

export function onlyDigits(value: string): string {
  return value.replace(/\D/g, '');
}

export function isValidPhone(phone: string): boolean {
  const digits = onlyDigits(phone);
  return digits.length >= 10 && digits.length <= 13;
}

export function isValidDocumentFormat(doc: string, personType: PersonType): boolean {
  if (doc.includes('*')) return true; // Documento já mascarado para privacidade
  const digits = onlyDigits(doc);
  if (!digits) return true; // Opcional se não informado
  return personType === 'PF' ? digits.length === 11 : digits.length === 14;
}

export function formatDocumentMask(doc: string, reveal = false): string {
  const digits = onlyDigits(doc);
  if (!digits) return 'Não informado';
  if (reveal) return doc;
  if (digits.length === 11) {
    return `***.${digits.slice(3, 6)}.${digits.slice(6, 9)}-**`;
  }
  if (digits.length === 14) {
    return `**.${digits.slice(2, 5)}.${digits.slice(5, 8)}/${digits.slice(8, 12)}-**`;
  }
  return '***';
}
