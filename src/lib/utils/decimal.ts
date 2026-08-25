import Decimal from 'decimal.js';
import { CURRENCY_SYMBOLS, CURRENCY_MINOR_UNITS, SupportedCurrency } from './categories';

// Configure Decimal.js for financial precision
Decimal.set({ precision: 20, rounding: Decimal.ROUND_HALF_EVEN });

/**
 * Convert display amount (e.g. 1250.50) to minor units (e.g. 125050 paise)
 */
export function toMinorUnits(amount: number | string, currency: SupportedCurrency = 'INR'): number {
  const factor = CURRENCY_MINOR_UNITS[currency] || 100;
  const dec = new Decimal(amount.toString());
  return dec.times(factor).round().toNumber();
}

/**
 * Convert minor units (e.g. 125050 paise) to display amount (e.g. 1250.50)
 */
export function fromMinorUnits(amount: number, currency: SupportedCurrency = 'INR'): number {
  const factor = CURRENCY_MINOR_UNITS[currency] || 100;
  return new Decimal(amount).dividedBy(factor).toNumber();
}

/**
 * Add two minor-unit amounts safely
 */
export function addMinorUnits(a: number, b: number): number {
  return new Decimal(a).plus(b).toNumber();
}

/**
 * Subtract two minor-unit amounts safely
 */
export function subtractMinorUnits(a: number, b: number): number {
  return new Decimal(a).minus(b).toNumber();
}

/**
 * Validate that a value is a valid monetary amount
 */
export function isValidMonetaryAmount(value: unknown): boolean {
  if (typeof value !== 'number' && typeof value !== 'string') return false;
  const num = Number(value);
  if (isNaN(num) || !isFinite(num)) return false;
  if (num < 0) return false;
  // Max transaction ~₹1 crore (100000000 minor units → ₹10,00,000)
  if (num > 100000000) return false;
  return true;
}

/**
 * Format amount for display (already in display units)
 */
export function formatCurrency(
  amount: number,
  currency: SupportedCurrency = 'INR',
  options?: { compact?: boolean; showSign?: boolean }
): string {
  const symbol = CURRENCY_SYMBOLS[currency] || currency;
  const absAmount = Math.abs(amount);
  const sign = amount < 0 ? '-' : options?.showSign && amount > 0 ? '+' : '';

  if (options?.compact && absAmount >= 100000) {
    if (absAmount >= 10000000) {
      return `${sign}${symbol}${(absAmount / 10000000).toFixed(1)}Cr`;
    }
    if (absAmount >= 100000) {
      return `${sign}${symbol}${(absAmount / 100000).toFixed(1)}L`;
    }
  }

  const formatted = new Intl.NumberFormat('en-IN', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(absAmount);

  return `${sign}${symbol}${formatted}`;
}

/**
 * Format minor-unit amount from DB for display
 */
export function formatMinorCurrency(
  minorAmount: number,
  currency: SupportedCurrency = 'INR',
  options?: { compact?: boolean; showSign?: boolean }
): string {
  const displayAmount = fromMinorUnits(minorAmount, currency);
  return formatCurrency(displayAmount, currency, options);
}
