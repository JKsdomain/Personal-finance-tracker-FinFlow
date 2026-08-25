import { fromMinorUnits } from '@/lib/utils/decimal';

export interface RawTransactionDoc {
  _id: unknown;
  userId?: unknown;
  accountId?: { _id: unknown; name?: string; currency?: string } | unknown;
  destinationAccountId?: { _id: unknown; name?: string; currency?: string } | unknown;
  type?: string;
  amount?: number;
  date?: Date | string;
  category?: string;
  subcategory?: string;
  paymentMethod?: string;
  description?: string;
  tags?: string[];
  notes?: string;
  isDeleted?: boolean;
}

export interface AnalyticsTransaction {
  transactionId: string;
  date: Date;
  dateString: string; // 'YYYY-MM-DD'
  timestamp: number;
  type: 'INCOME' | 'EXPENSE' | 'TRANSFER';
  amount: number; // Minor units
  displayAmount: number; // Major units (e.g. Rupees)
  signedAmount: number; // + for Income, - for Expense, 0 for Transfer
  category: string;
  subcategory: string;
  accountId: string;
  accountName: string;
  destinationAccountId?: string;
  destinationAccountName?: string;
  paymentMethod: string;
  description: string;
  weekday: string;
  weekdayIndex: number; // 0=Sunday, 1=Monday, ..., 6=Saturday
  isoWeekday: number; // 1=Monday, ..., 7=Sunday
  week: number;
  month: string; // 'YYYY-MM'
  monthName: string; // 'Jan', 'Feb', etc.
  year: number;
  day: number;
  isWeekend: boolean;
}

export interface DataQualityReport {
  totalRecords: number;
  validRecords: number;
  excludedRecords: number;
  potentialDuplicatesCount: number;
  qualityScore: number;
  warnings: string[];
  sufficiency: {
    hasData: boolean;
    hasEnoughForTrends: boolean;
    hasEnoughForDistributions: boolean;
    hasEnoughForBehavior: boolean;
    message?: string;
  };
}

export interface PreprocessedAnalyticsDataset {
  transactions: AnalyticsTransaction[];
  incomeTransactions: AnalyticsTransaction[];
  expenseTransactions: AnalyticsTransaction[];
  transferTransactions: AnalyticsTransaction[];
  dataQuality: DataQualityReport;
}

const WEEKDAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

function getWeekNumber(date: Date): number {
  const d = new Date(Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()));
  const dayNum = d.getUTCDay() || 7;
  d.setUTCDate(d.getUTCDate() + 4 - dayNum);
  const yearStart = new Date(Date.UTC(d.getUTCFullYear(), 0, 1));
  return Math.ceil(((d.getTime() - yearStart.getTime()) / 86400000 + 1) / 7);
}

export const PreprocessingService = {
  /**
   * Process raw database transaction documents into a clean analytical dataset
   */
  process(rawTransactions: RawTransactionDoc[]): PreprocessedAnalyticsDataset {
    if (!rawTransactions || rawTransactions.length === 0) {
      return {
        transactions: [],
        incomeTransactions: [],
        expenseTransactions: [],
        transferTransactions: [],
        dataQuality: {
          totalRecords: 0,
          validRecords: 0,
          excludedRecords: 0,
          potentialDuplicatesCount: 0,
          qualityScore: 100,
          warnings: [],
          sufficiency: {
            hasData: false,
            hasEnoughForTrends: false,
            hasEnoughForDistributions: false,
            hasEnoughForBehavior: false,
            message: 'No transaction data available for this period.',
          },
        },
      };
    }

    const totalRecords = rawTransactions.length;
    let excludedRecords = 0;
    const warnings: string[] = [];
    const validAnalyticsTxns: AnalyticsTransaction[] = [];

    // Duplicate detection map: key = `${accountId}_${amount}_${type}_${dateString}_${descriptionPrefix}`
    const duplicateKeyCounts = new Map<string, number>();
    let potentialDuplicatesCount = 0;

    for (const raw of rawTransactions) {
      // 1. Schema & Required Field Validation
      if (!raw || raw.isDeleted) {
        excludedRecords++;
        continue;
      }

      const txId = raw._id ? String(raw._id) : '';
      const amount = typeof raw.amount === 'number' && isFinite(raw.amount) ? raw.amount : 0;
      const typeStr = (raw.type || '').toUpperCase();

      if (!txId || amount <= 0 || !['INCOME', 'EXPENSE', 'TRANSFER'].includes(typeStr)) {
        excludedRecords++;
        continue;
      }

      const rawDate = raw.date ? new Date(raw.date) : null;
      if (!rawDate || isNaN(rawDate.getTime())) {
        excludedRecords++;
        continue;
      }

      const type = typeStr as 'INCOME' | 'EXPENSE' | 'TRANSFER';

      // 2. Account & Category Normalization
      let accountId = '';
      let accountName = 'Primary Account';
      if (raw.accountId) {
        if (typeof raw.accountId === 'object' && raw.accountId !== null && '_id' in raw.accountId) {
          accountId = String(raw.accountId._id);
          accountName = (raw.accountId as { name?: string }).name || 'Account';
        } else {
          accountId = String(raw.accountId);
        }
      }

      let destAccountId: string | undefined;
      let destAccountName: string | undefined;
      if (raw.destinationAccountId) {
        if (typeof raw.destinationAccountId === 'object' && raw.destinationAccountId !== null && '_id' in raw.destinationAccountId) {
          destAccountId = String(raw.destinationAccountId._id);
          destAccountName = (raw.destinationAccountId as { name?: string }).name || 'Destination Account';
        } else {
          destAccountId = String(raw.destinationAccountId);
        }
      }

      const category = raw.category ? raw.category.trim() : type === 'TRANSFER' ? 'Transfer' : 'Uncategorized';
      const subcategory = raw.subcategory ? raw.subcategory.trim() : '';
      const paymentMethod = raw.paymentMethod ? raw.paymentMethod.trim() : 'OTHER';
      const description = raw.description ? raw.description.trim() : 'Transaction';

      // 3. Temporal Feature Engineering
      const date = rawDate;
      const timestamp = date.getTime();
      const year = date.getFullYear();
      const monthNum = date.getMonth(); // 0-11
      const month = `${year}-${String(monthNum + 1).padStart(2, '0')}`;
      const monthName = MONTHS[monthNum] || 'Unknown';
      const day = date.getDate();
      const dateString = `${year}-${String(monthNum + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
      const weekdayIndex = date.getDay(); // 0=Sun..6=Sat
      const weekday = WEEKDAYS[weekdayIndex] || 'Unknown';
      const isoWeekday = weekdayIndex === 0 ? 7 : weekdayIndex; // 1=Mon..7=Sun
      const isWeekend = weekdayIndex === 0 || weekdayIndex === 6;
      const week = getWeekNumber(date);

      // 4. Financial Decimal & Signed Value Derivation
      const displayAmount = fromMinorUnits(amount);
      let signedAmount = 0;
      if (type === 'INCOME') signedAmount = amount;
      else if (type === 'EXPENSE') signedAmount = -amount;

      // 5. Duplicate Detection Heuristic (Non-destructive)
      const descPrefix = description.slice(0, 10).toLowerCase();
      const dupKey = `${accountId}_${amount}_${type}_${dateString}_${descPrefix}`;
      const prevCount = duplicateKeyCounts.get(dupKey) || 0;
      duplicateKeyCounts.set(dupKey, prevCount + 1);
      if (prevCount === 1) {
        potentialDuplicatesCount += 2; // Count original and duplicate
      } else if (prevCount > 1) {
        potentialDuplicatesCount += 1;
      }

      validAnalyticsTxns.push({
        transactionId: txId,
        date,
        dateString,
        timestamp,
        type,
        amount,
        displayAmount,
        signedAmount,
        category,
        subcategory,
        accountId,
        accountName,
        destinationAccountId: destAccountId,
        destinationAccountName: destAccountName,
        paymentMethod,
        description,
        weekday,
        weekdayIndex,
        isoWeekday,
        week,
        month,
        monthName,
        year,
        day,
        isWeekend,
      });
    }

    // Sort chronologically by date and timestamp
    validAnalyticsTxns.sort((a, b) => a.timestamp - b.timestamp);

    const validRecords = validAnalyticsTxns.length;
    const qualityScore = totalRecords > 0 ? Math.round((validRecords / totalRecords) * 1000) / 10 : 100;

    if (potentialDuplicatesCount > 0) {
      warnings.push(`${potentialDuplicatesCount} potential duplicate records detected.`);
    }
    if (excludedRecords > 0) {
      warnings.push(`${excludedRecords} records were excluded due to missing or invalid required fields.`);
    }

    const incomeTransactions = validAnalyticsTxns.filter((t) => t.type === 'INCOME');
    const expenseTransactions = validAnalyticsTxns.filter((t) => t.type === 'EXPENSE');
    const transferTransactions = validAnalyticsTxns.filter((t) => t.type === 'TRANSFER');

    // Dataset sufficiency rules
    const uniqueDays = new Set(validAnalyticsTxns.map((t) => t.dateString)).size;
    const hasData = validRecords > 0;
    const hasEnoughForTrends = validRecords >= 2 && uniqueDays >= 2;
    const hasEnoughForDistributions = expenseTransactions.length >= 3;
    const hasEnoughForBehavior = validRecords >= 5;

    let sufficiencyMessage = '';
    if (!hasData) {
      sufficiencyMessage = 'No transactions available in this period.';
    } else if (!hasEnoughForTrends) {
      sufficiencyMessage = 'Limited activity in this period. Add more transactions to unlock full trend analysis.';
    }

    return {
      transactions: validAnalyticsTxns,
      incomeTransactions,
      expenseTransactions,
      transferTransactions,
      dataQuality: {
        totalRecords,
        validRecords,
        excludedRecords,
        potentialDuplicatesCount,
        qualityScore,
        warnings,
        sufficiency: {
          hasData,
          hasEnoughForTrends,
          hasEnoughForDistributions,
          hasEnoughForBehavior,
          message: sufficiencyMessage,
        },
      },
    };
  },
};
