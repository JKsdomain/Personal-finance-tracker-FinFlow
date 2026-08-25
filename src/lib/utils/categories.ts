// Controlled categories for transactions
export const CATEGORIES = {
  INCOME: {
    Salary: ['Base Salary', 'Bonus', 'Commission', 'Overtime'],
    Freelance: ['Consulting', 'Projects', 'Gigs'],
    Investment: ['Dividends', 'Capital Gains', 'Interest', 'Rental Income'],
    Business: ['Revenue', 'Refund', 'Reimbursement'],
    Other: ['Gift', 'Inheritance', 'Lottery', 'Other Income'],
  },
  EXPENSE: {
    Food: ['Groceries', 'Restaurants', 'Delivery', 'Snacks', 'Coffee'],
    Transport: ['Fuel', 'Public Transport', 'Taxi/Cab', 'Parking', 'Vehicle Maintenance'],
    Housing: ['Rent', 'Mortgage', 'Utilities', 'Maintenance', 'Furniture'],
    Utilities: ['Electricity', 'Water', 'Internet', 'Phone', 'Gas'],
    Healthcare: ['Doctor', 'Medicine', 'Hospital', 'Insurance', 'Gym'],
    Education: ['Tuition', 'Books', 'Courses', 'Stationery'],
    Shopping: ['Clothing', 'Electronics', 'Accessories', 'Home Goods'],
    Entertainment: ['Movies', 'Games', 'Streaming', 'Events', 'Hobbies'],
    Personal: ['Haircut', 'Beauty', 'Laundry', 'Personal Care'],
    Finance: ['Loan EMI', 'Credit Card Bill', 'Insurance Premium', 'Bank Fees'],
    Travel: ['Flights', 'Hotels', 'Tours', 'Visa'],
    Other: ['Miscellaneous', 'Gifts', 'Charity', 'Fines'],
  },
} as const;

export type IncomeCategory = keyof typeof CATEGORIES.INCOME;
export type ExpenseCategory = keyof typeof CATEGORIES.EXPENSE;
export type TransactionCategory = IncomeCategory | ExpenseCategory | 'Transfer';

export const INCOME_CATEGORIES = Object.keys(CATEGORIES.INCOME) as IncomeCategory[];
export const EXPENSE_CATEGORIES = Object.keys(CATEGORIES.EXPENSE) as ExpenseCategory[];
export const TRANSFER_CATEGORIES = ['Internal Transfer', 'Savings Transfer', 'Debt Payment', 'Investment Transfer', 'Other Transfer'] as const;
export const ALL_CATEGORIES = [...INCOME_CATEGORIES, ...EXPENSE_CATEGORIES];

export function getSubcategories(
  type: 'INCOME' | 'EXPENSE',
  category: string
): string[] {
  if (type === 'INCOME') {
    const subs = (CATEGORIES.INCOME as Record<string, readonly string[]>)[category];
    return subs ? [...subs] : [];
  }
  const subs = (CATEGORIES.EXPENSE as Record<string, readonly string[]>)[category];
  return subs ? [...subs] : [];
}

export function isValidCategory(type: 'INCOME' | 'EXPENSE', category: string): boolean {
  if (type === 'INCOME') return category in CATEGORIES.INCOME;
  return category in CATEGORIES.EXPENSE;
}

export function isValidSubcategory(
  type: 'INCOME' | 'EXPENSE',
  category: string,
  subcategory: string
): boolean {
  const subs = getSubcategories(type, category);
  return subs.includes(subcategory);
}

export const SUPPORTED_CURRENCIES = ['INR', 'USD', 'EUR', 'GBP', 'JPY', 'AUD', 'CAD', 'SGD'] as const;
export type SupportedCurrency = (typeof SUPPORTED_CURRENCIES)[number];

export const CURRENCY_SYMBOLS: Record<SupportedCurrency, string> = {
  INR: '₹',
  USD: '$',
  EUR: '€',
  GBP: '£',
  JPY: '¥',
  AUD: 'A$',
  CAD: 'C$',
  SGD: 'S$',
};

export const CURRENCY_MINOR_UNITS: Record<SupportedCurrency, number> = {
  INR: 100,
  USD: 100,
  EUR: 100,
  GBP: 100,
  JPY: 1,
  AUD: 100,
  CAD: 100,
  SGD: 100,
};

export const ACCOUNT_TYPES = ['CASH', 'BANK', 'WALLET', 'CREDIT_CARD', 'OTHER'] as const;
export type AccountType = (typeof ACCOUNT_TYPES)[number];

export const ACCOUNT_TYPE_LABELS: Record<AccountType, string> = {
  CASH: 'Cash',
  BANK: 'Bank Account',
  WALLET: 'Wallet / UPI',
  CREDIT_CARD: 'Credit Card',
  OTHER: 'Other',
};

export const TRANSACTION_TYPES = ['INCOME', 'EXPENSE', 'TRANSFER'] as const;
export type TransactionType = (typeof TRANSACTION_TYPES)[number];

export const PAYMENT_METHODS = [
  'CASH',
  'UPI',
  'DEBIT_CARD',
  'CREDIT_CARD',
  'BANK_TRANSFER',
  'NET_BANKING',
  'CHEQUE',
  'OTHER',
] as const;

export const DATE_FORMATS = ['DD/MM/YYYY', 'MM/DD/YYYY', 'YYYY-MM-DD'] as const;
export const WEEK_STARTS = ['monday', 'sunday'] as const;
export const DASHBOARD_PERIODS = ['7d', '30d', '3m', '6m', '1y'] as const;

export const TIMEZONES = [
  'Asia/Kolkata',
  'America/New_York',
  'America/Los_Angeles',
  'Europe/London',
  'Europe/Paris',
  'Asia/Tokyo',
  'Asia/Singapore',
  'Australia/Sydney',
  'UTC',
] as const;
