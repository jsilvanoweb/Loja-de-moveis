export function formatCurrencyBRL(value: number): string {
  return value.toLocaleString('pt-BR', {
    style: 'currency',
    currency: 'BRL',
  });
}

export function calculateDiscountPercent(originalPrice: number, promoPrice: number): number {
  if (originalPrice <= 0 || promoPrice >= originalPrice) return 0;
  return Math.round(((originalPrice - promoPrice) / originalPrice) * 100);
}

export function formatInstallment(value: number, count: number): string {
  const installmentValue = value / count;
  return `${count}x de ${formatCurrencyBRL(installmentValue)} sem juros`;
}

export function isValidEmail(email: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim());
}
