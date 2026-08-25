export type InsightCategory =
  | 'TREND'
  | 'CATEGORY_CHANGE'
  | 'SPENDING_PATTERN'
  | 'ANOMALY'
  | 'RECURRING'
  | 'BEHAVIOR'
  | 'CASH_FLOW'
  | 'SAVINGS';

export type InsightSeverity = 'INFO' | 'NOTICE' | 'WARNING';
export type InsightConfidence = 'LOW' | 'MEDIUM' | 'HIGH';
export type InsightStatus = 'NEW' | 'VIEWED' | 'DISMISSED' | 'RESOLVED';

export interface Baseline {
  mean: number;
  median: number;
  standardDeviation: number;
  quartiles: {
    q1: number;
    q2: number;
    q3: number;
    iqr: number;
  };
  min: number;
  max: number;
  p90: number;
  sampleSize: number;
  label: string;
}

export interface AnomalyEvidence {
  isIqrOutlier: boolean;
  iqrUpperBound: number;
  isZScoreOutlier: boolean;
  zScore: number;
  isCategoryOutlier: boolean;
  categoryMedian: number;
  multiplierOfMedian: number;
  isDailySpike?: boolean;
  dailyMovingAverage?: number;
  signalsCount: number;
  summary: string[];
}

export interface RelatedTransactionSummary {
  id: string;
  description: string;
  amount: number;
  date: string;
  category: string;
  accountName: string;
  paymentMethod?: string;
}

export interface Insight {
  id: string;
  fingerprint: string;
  type: string; // e.g. 'CATEGORY_INCREASE', 'TRANSACTION_ANOMALY', 'WEEKEND_SPIKE', 'SAVINGS_DROP'
  category: InsightCategory;
  title: string;
  message: string;
  severity: InsightSeverity;
  confidence: InsightConfidence;
  priorityScore: number; // 0 to 100
  detectedAt: string; // ISO date string

  metricLabel?: string;
  currentValue?: number;
  previousValue?: number;
  percentageChange?: number | null;
  absoluteChange?: number;

  explanation: string[];
  recommendedAction?: {
    label: string;
    actionType: 'NAVIGATE_TRANSACTIONS' | 'NAVIGATE_ANALYTICS' | 'VIEW_CATEGORY' | 'DISMISS';
    targetUrl?: string;
  };

  anomalyEvidence?: AnomalyEvidence;
  supportingData?: Record<string, unknown>;

  relatedTransactionIds: string[];
  relatedTransactions?: RelatedTransactionSummary[];
  relatedCategory?: string;
  relatedAccount?: string;

  status: InsightStatus;
}

export interface InsightSummary {
  totalActive: number;
  warningCount: number;
  noticeCount: number;
  infoCount: number;
  anomalyCount: number;
  topInsights: Insight[];
}
