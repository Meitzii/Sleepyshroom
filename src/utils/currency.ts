import type { CartItem, DiscountCode } from '../types/index.ts';

export type SupportedCurrencyCode =
  | 'USD'
  | 'PHP'
  | 'EUR'
  | 'GBP'
  | 'JPY'
  | 'CAD'
  | 'AUD'
  | 'SGD'
  | 'KRW'
  | 'MYR';

export interface CurrencyOption {
  code: SupportedCurrencyCode;
  symbol: string;
  name: string;
  rateFromUsd: number;
  decimals: number;
}

export const CURRENCY_STORAGE_KEY = 'cheumeitzii_currency';

export const SUPPORTED_CURRENCIES: readonly CurrencyOption[] = [
  { code: 'USD', symbol: '$', name: 'US Dollar', rateFromUsd: 1, decimals: 2 },
  { code: 'PHP', symbol: '₱', name: 'Philippine Peso', rateFromUsd: 56.5, decimals: 2 },
  { code: 'EUR', symbol: '€', name: 'Euro', rateFromUsd: 0.92, decimals: 2 },
  { code: 'GBP', symbol: '£', name: 'British Pound', rateFromUsd: 0.79, decimals: 2 },
  { code: 'JPY', symbol: '¥', name: 'Japanese Yen', rateFromUsd: 152, decimals: 0 },
  { code: 'CAD', symbol: 'CA$', name: 'Canadian Dollar', rateFromUsd: 1.38, decimals: 2 },
  { code: 'AUD', symbol: 'A$', name: 'Australian Dollar', rateFromUsd: 1.52, decimals: 2 },
  { code: 'SGD', symbol: 'S$', name: 'Singapore Dollar', rateFromUsd: 1.34, decimals: 2 },
  { code: 'KRW', symbol: '₩', name: 'South Korean Won', rateFromUsd: 1380, decimals: 0 },
  { code: 'MYR', symbol: 'RM', name: 'Malaysian Ringgit', rateFromUsd: 4.45, decimals: 2 },
];

export function isSupportedCurrency(code: string | null | undefined): code is SupportedCurrencyCode {
  const upper = String(code || '').trim().toUpperCase();
  return SUPPORTED_CURRENCIES.some((c) => c.code === upper);
}

export function normalizeCurrencyCode(code: string | null | undefined): SupportedCurrencyCode {
  const upper = String(code || '').trim().toUpperCase();
  const match = SUPPORTED_CURRENCIES.find((c) => c.code === upper);
  return match ? match.code : 'USD';
}

export function getCurrencyOption(
  code: SupportedCurrencyCode | string | null | undefined,
  phpExchangeRate?: number
): CurrencyOption {
  const normalized = normalizeCurrencyCode(code);
  const found = SUPPORTED_CURRENCIES.find((c) => c.code === normalized) || SUPPORTED_CURRENCIES[0];
  if (found.code === 'PHP') {
    const validPhpRate =
      typeof phpExchangeRate === 'number' && Number.isFinite(phpExchangeRate) && phpExchangeRate > 0
        ? phpExchangeRate
        : found.rateFromUsd;
    return { ...found, rateFromUsd: validPhpRate };
  }
  return found;
}

export function convertUsdAmount(
  usdAmount: number,
  currency: SupportedCurrencyCode | string,
  phpExchangeRate?: number
): number {
  const num = Number(usdAmount || 0);
  if (!Number.isFinite(num)) return 0;
  const option = getCurrencyOption(currency, phpExchangeRate);
  const converted = num * option.rateFromUsd;
  const factor = 10 ** option.decimals;
  return Math.round(converted * factor) / factor;
}

export function formatCurrencyAmount(
  amount: number,
  currency: SupportedCurrencyCode | string,
  includeCode = false
): string {
  const option = getCurrencyOption(currency);
  const num = Number(amount || 0);
  const safe = Number.isFinite(num) ? num : 0;
  const formatted = safe.toLocaleString('en-US', {
    minimumFractionDigits: option.decimals,
    maximumFractionDigits: option.decimals,
  });
  return includeCode ? `${option.symbol}${formatted} ${option.code}` : `${option.symbol}${formatted}`;
}

export function formatPriceFromUsd(
  usdAmount: number,
  currency: SupportedCurrencyCode | string,
  options?: { includeCode?: boolean; phpExchangeRate?: number }
): string {
  const converted = convertUsdAmount(usdAmount, currency, options?.phpExchangeRate);
  return formatCurrencyAmount(converted, currency, Boolean(options?.includeCode));
}

export function formatPriceRangeFromUsd(
  priceRange: string | undefined,
  basePriceUsd: number,
  currency: SupportedCurrencyCode | string,
  phpExchangeRate?: number
): string {
  const trimmed = String(priceRange || '').trim();
  const normalized = normalizeCurrencyCode(currency);

  if (trimmed && normalized === 'USD') {
    return trimmed;
  }

  if (trimmed) {
    const match = trimmed.match(/\$\s*([\d,.]+)(?:\s*[–\-]\s*\$\s*([\d,.]+))?/);
    if (match) {
      const low = Number(match[1].replace(/,/g, ''));
      const high = match[2] ? Number(match[2].replace(/,/g, '')) : null;
      if (Number.isFinite(low)) {
        const lowStr = formatPriceFromUsd(low, normalized, { phpExchangeRate });
        if (high !== null && Number.isFinite(high)) {
          const highStr = formatPriceFromUsd(high, normalized, { phpExchangeRate });
          return `${lowStr} – ${highStr} ${normalized}`;
        }
        return `From ${lowStr}`;
      }
    }
  }

  return `From ${formatPriceFromUsd(Number(basePriceUsd || 0), normalized, { phpExchangeRate })}`;
}

export function usdToCents(usdAmount: number): number {
  const num = Number(usdAmount || 0);
  if (!Number.isFinite(num) || num <= 0) return 0;
  return Math.round(num * 100);
}

export function centsToUsd(cents: number): number {
  const num = Number(cents || 0);
  if (!Number.isFinite(num) || num <= 0) return 0;
  return Number((Math.round(num) / 100).toFixed(2));
}

export function formatUsd(usdAmount: number, includeCode = true): string {
  const num = Number(usdAmount || 0);
  const safe = Number.isFinite(num) ? num : 0;
  const formatted = safe.toLocaleString('en-US', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
  return includeCode ? `$${formatted} USD` : `$${formatted}`;
}

export function formatOrderMoney(amount: number, currency?: string): string {
  const code = String(currency || 'USD').toUpperCase();
  if (isSupportedCurrency(code)) {
    return formatCurrencyAmount(amount, code, true);
  }
  return formatUsd(amount, true);
}

export interface CheckoutUsdBreakdown {
  items: {
    productId: string;
    quantity: number;
    unitUsd: number;
    unitCents: number;
    lineUsd: number;
    lineCents: number;
  }[];
  subtotalUsd: number;
  subtotalCents: number;
  discountUsd: number;
  discountCents: number;
  totalUsd: number;
  totalCents: number;
}

export function calculateCheckoutBreakdown(
  cart: CartItem[],
  appliedDiscount: DiscountCode | null
): CheckoutUsdBreakdown {
  let subtotalCents = 0;

  const items = cart.map((item) => {
    const qty = Math.max(1, Math.min(50, Math.floor(Number(item.quantity) || 1)));
    const unitCents = usdToCents(item.product.price);
    const unitUsd = centsToUsd(unitCents);
    const lineCents = unitCents * qty;

    subtotalCents += lineCents;

    return {
      productId: item.product.id,
      quantity: qty,
      unitUsd,
      unitCents,
      lineUsd: centsToUsd(lineCents),
      lineCents,
    };
  });

  let discountCents = 0;
  if (appliedDiscount && subtotalCents >= usdToCents(Number(appliedDiscount.minSpend || 0))) {
    if (appliedDiscount.type === 'percentage') {
      discountCents = Math.round((subtotalCents * Number(appliedDiscount.value || 0)) / 100);
    } else {
      discountCents = usdToCents(Number(appliedDiscount.value || 0));
    }
  }

  discountCents = Math.max(0, Math.min(subtotalCents, discountCents));
  const totalCents = Math.max(0, subtotalCents - discountCents);

  return {
    items,
    subtotalUsd: centsToUsd(subtotalCents),
    subtotalCents,
    discountUsd: centsToUsd(discountCents),
    discountCents,
    totalUsd: centsToUsd(totalCents),
    totalCents,
  };
}
