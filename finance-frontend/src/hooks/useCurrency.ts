import { useAuth } from '@/contexts/AuthContext';

/**
 * Returns a formatter function that formats a number as currency
 * using the current user's currency setting (default: INR).
 */
export function useCurrency() {
  const { user } = useAuth();
  const currency = user?.currency ?? 'INR';

  const symbol = getCurrencySymbol(currency);

  const format = (value: number, options?: { showSymbol?: boolean }) => {
    const abs = Math.abs(value);
    const formatted = new Intl.NumberFormat('en-IN', {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    }).format(abs);
    if (options?.showSymbol === false) return formatted;
    return `${symbol}${formatted}`;
  };

  const formatFull = (value: number) => {
    return new Intl.NumberFormat('en-IN', {
      style: 'currency',
      currency,
      minimumFractionDigits: 2,
    }).format(value);
  };

  return { format, formatFull, symbol, currency };
}

/**
 * Get the symbol for a given ISO 4217 currency code.
 * Falls back to the code itself if no mapping exists.
 */
export function getCurrencySymbol(currency: string): string {
  const symbols: Record<string, string> = {
    INR: '₹',
    USD: '$',
    EUR: '€',
    GBP: '£',
    JPY: '¥',
    CNY: '¥',
    AUD: 'A$',
    CAD: 'C$',
    CHF: 'Fr',
    SGD: 'S$',
    AED: 'AED ',
    MYR: 'RM',
    THB: '฿',
    KRW: '₩',
    BRL: 'R$',
    ZAR: 'R',
    NGN: '₦',
    MXN: 'MX$',
    HKD: 'HK$',
    NZD: 'NZ$',
  };
  return symbols[currency.toUpperCase()] ?? `${currency} `;
}
