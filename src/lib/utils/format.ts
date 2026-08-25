import { format, formatDistanceToNow, parseISO, isValid } from 'date-fns';
import { SupportedCurrency } from './categories';
import { fromMinorUnits, formatCurrency } from './decimal';

/**
 * Format a date for display
 */
export function formatDate(date: Date | string | number, dateFormat = 'DD/MM/YYYY'): string {
  try {
    const d = typeof date === 'string' ? parseISO(date) : new Date(date);
    if (!isValid(d)) return 'Invalid date';
    
    const formatMap: Record<string, string> = {
      'DD/MM/YYYY': 'dd/MM/yyyy',
      'MM/DD/YYYY': 'MM/dd/yyyy',
      'YYYY-MM-DD': 'yyyy-MM-dd',
    };
    
    return format(d, formatMap[dateFormat] || 'dd/MM/yyyy');
  } catch {
    return 'Invalid date';
  }
}

/**
 * Format date relative to now (e.g., "2 hours ago")
 */
export function formatRelativeDate(date: Date | string | number): string {
  try {
    const d = typeof date === 'string' ? parseISO(date) : new Date(date);
    return formatDistanceToNow(d, { addSuffix: true });
  } catch {
    return '';
  }
}

/**
 * Format a date for display in transaction lists
 */
export function formatTransactionDate(date: Date | string | number): string {
  try {
    const d = typeof date === 'string' ? parseISO(date) : new Date(date);
    if (!isValid(d)) return '';
    return format(d, 'dd MMM yyyy');
  } catch {
    return '';
  }
}

/**
 * Format percentage safely
 */
export function formatPercentage(value: number, decimals = 1): string {
  if (!isFinite(value) || isNaN(value)) return '—';
  return `${value >= 0 ? '+' : ''}${value.toFixed(decimals)}%`;
}

/**
 * Format percentage without sign
 */
export function formatPercentageAbs(value: number, decimals = 1): string {
  if (!isFinite(value) || isNaN(value)) return '—';
  return `${Math.abs(value).toFixed(decimals)}%`;
}

/**
 * Format amount for display from minor units
 */
export function formatAmount(
  minorAmount: number,
  currency: SupportedCurrency = 'INR',
  options?: { compact?: boolean; showSign?: boolean }
): string {
  const display = fromMinorUnits(minorAmount, currency);
  return formatCurrency(display, currency, options);
}

/**
 * Format transaction type for display
 */
export function formatTransactionType(type: string): string {
  const map: Record<string, string> = {
    INCOME: 'Income',
    EXPENSE: 'Expense',
    TRANSFER: 'Transfer',
  };
  return map[type] || type;
}

/**
 * Format account type for display
 */
export function formatAccountType(type: string): string {
  const map: Record<string, string> = {
    CASH: 'Cash',
    BANK: 'Bank Account',
    WALLET: 'Wallet / UPI',
    CREDIT_CARD: 'Credit Card',
    OTHER: 'Other',
  };
  return map[type] || type;
}

/**
 * Get greeting based on time of day
 */
export function getGreeting(): string {
  const hour = new Date().getHours();
  if (hour < 12) return 'Good morning';
  if (hour < 17) return 'Good afternoon';
  return 'Good evening';
}

/**
 * Get period label
 */
export function getPeriodLabel(period: string): string {
  const map: Record<string, string> = {
    '7d': 'Last 7 Days',
    '30d': 'Last 30 Days',
    '3m': 'Last 3 Months',
    '6m': 'Last 6 Months',
    '1y': 'Last Year',
  };
  return map[period] || period;
}

/**
 * Get date range for a period
 */
export function getPeriodDateRange(period: string): { from: Date; to: Date } {
  const to = new Date();
  const from = new Date();
  
  switch (period) {
    case '7d':
      from.setDate(from.getDate() - 7);
      break;
    case '30d':
      from.setDate(from.getDate() - 30);
      break;
    case '3m':
      from.setMonth(from.getMonth() - 3);
      break;
    case '6m':
      from.setMonth(from.getMonth() - 6);
      break;
    case '1y':
      from.setFullYear(from.getFullYear() - 1);
      break;
    default:
      from.setDate(from.getDate() - 30);
  }
  
  return { from, to };
}
