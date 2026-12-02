import { onlyDigits } from './validators';

export function buildWhatsAppUrl(phoneNumber: string, message: string): string {
  const digits = onlyDigits(phoneNumber);
  const normalized =
    digits.startsWith('55') && digits.length >= 12 ? digits : `55${digits}`;
  const encoded = encodeURIComponent(message.trim());
  return `https://wa.me/${normalized}${encoded ? `?text=${encoded}` : ''}`;
}
