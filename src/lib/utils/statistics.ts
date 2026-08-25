/**
 * Pure Mathematical & Statistical Utility Library for Financial Analytics
 * Designed for accurate, high-precision calculations handling integer minor units.
 * Guaranteed to never return NaN, Infinity, or undefined.
 */

export interface Quartiles {
  q1: number;
  q2: number; // Median
  q3: number;
  iqr: number;
}

export interface DistributionBucket {
  min: number;
  max: number;
  count: number;
  percentage: number;
  label: string;
}

export const Statistics = {
  /**
   * Arithmetic Mean
   */
  mean(values: number[]): number {
    if (!values || values.length === 0) return 0;
    const valid = values.filter((v) => typeof v === 'number' && isFinite(v));
    if (valid.length === 0) return 0;
    const sum = valid.reduce((acc, curr) => acc + curr, 0);
    const result = sum / valid.length;
    return isFinite(result) ? result : 0;
  },

  /**
   * Median (handles both odd and even sized datasets accurately)
   */
  median(values: number[]): number {
    if (!values || values.length === 0) return 0;
    const sorted = [...values].filter((v) => typeof v === 'number' && isFinite(v)).sort((a, b) => a - b);
    if (sorted.length === 0) return 0;
    const mid = Math.floor(sorted.length / 2);
    if (sorted.length % 2 === 0) {
      return (sorted[mid - 1] + sorted[mid]) / 2;
    }
    return sorted[mid];
  },

  /**
   * Mode (returns most frequent value or null if uniform)
   */
  mode(values: number[]): number | null {
    if (!values || values.length === 0) return null;
    const valid = values.filter((v) => typeof v === 'number' && isFinite(v));
    if (valid.length === 0) return null;

    const freq = new Map<number, number>();
    let maxFreq = 0;

    for (const val of valid) {
      const count = (freq.get(val) || 0) + 1;
      freq.set(val, count);
      if (count > maxFreq) maxFreq = count;
    }

    if (maxFreq <= 1 && valid.length > 1) return null; // No duplicate mode

    for (const [val, count] of freq.entries()) {
      if (count === maxFreq) return val;
    }
    return null;
  },

  /**
   * Population / Sample Variance
   */
  variance(values: number[], sample = false): number {
    if (!values || values.length <= (sample ? 1 : 0)) return 0;
    const valid = values.filter((v) => typeof v === 'number' && isFinite(v));
    if (valid.length <= (sample ? 1 : 0)) return 0;

    const avg = Statistics.mean(valid);
    const squaredDiffs = valid.map((v) => Math.pow(v - avg, 2));
    const divisor = sample ? valid.length - 1 : valid.length;
    const v = squaredDiffs.reduce((acc, curr) => acc + curr, 0) / divisor;
    return isFinite(v) && v >= 0 ? v : 0;
  },

  /**
   * Standard Deviation
   */
  standardDeviation(values: number[], sample = false): number {
    const v = Statistics.variance(values, sample);
    const sd = Math.sqrt(v);
    return isFinite(sd) ? sd : 0;
  },

  /**
   * Percentile using linear interpolation between nearest ranks
   * p in range [0, 100]
   */
  percentile(values: number[], p: number): number {
    if (!values || values.length === 0) return 0;
    const sorted = [...values].filter((v) => typeof v === 'number' && isFinite(v)).sort((a, b) => a - b);
    if (sorted.length === 0) return 0;
    if (sorted.length === 1) return sorted[0];

    const clampedP = Math.max(0, Math.min(100, p));
    const rank = (clampedP / 100) * (sorted.length - 1);
    const lowerIndex = Math.floor(rank);
    const upperIndex = Math.ceil(rank);
    const weight = rank - lowerIndex;

    if (lowerIndex === upperIndex) {
      return sorted[lowerIndex];
    }
    const result = sorted[lowerIndex] * (1 - weight) + sorted[upperIndex] * weight;
    return isFinite(result) ? result : 0;
  },

  /**
   * Quartiles (Q1, Q2/Median, Q3, IQR)
   */
  quartiles(values: number[]): Quartiles {
    if (!values || values.length === 0) {
      return { q1: 0, q2: 0, q3: 0, iqr: 0 };
    }
    const q1 = Statistics.percentile(values, 25);
    const q2 = Statistics.percentile(values, 50);
    const q3 = Statistics.percentile(values, 75);
    const iqr = Math.max(0, q3 - q1);

    return { q1, q2, q3, iqr };
  },

  /**
   * Moving Average with rolling window
   */
  movingAverage(values: (number | null | undefined)[], windowSize: number): (number | null)[] {
    if (!values || values.length === 0 || windowSize <= 0) return [];
    const result: (number | null)[] = [];

    for (let i = 0; i < values.length; i++) {
      if (i < windowSize - 1) {
        result.push(null);
        continue;
      }
      const window = values.slice(i - windowSize + 1, i + 1);
      const validNums = window.filter((v): v is number => typeof v === 'number' && isFinite(v));

      if (validNums.length === 0) {
        result.push(null);
      } else {
        const sum = validNums.reduce((acc, curr) => acc + curr, 0);
        result.push(Math.round((sum / validNums.length) * 100) / 100);
      }
    }

    return result;
  },

  /**
   * Compute histogram frequency buckets
   */
  distributionBuckets(values: number[], targetBuckets = 5): DistributionBucket[] {
    if (!values || values.length === 0) return [];
    const valid = values.filter((v) => typeof v === 'number' && isFinite(v) && v > 0);
    if (valid.length === 0) return [];

    const min = Math.min(...valid);
    const max = Math.max(...valid);

    if (min === max) {
      return [
        {
          min,
          max,
          count: valid.length,
          percentage: 100,
          label: `₹${min.toLocaleString('en-IN')}`,
        },
      ];
    }

    const numBuckets = Math.max(2, Math.min(targetBuckets, valid.length));
    const step = (max - min) / numBuckets;
    const buckets: DistributionBucket[] = [];

    for (let i = 0; i < numBuckets; i++) {
      const bucketMin = Math.round(min + i * step);
      const bucketMax = i === numBuckets - 1 ? max : Math.round(min + (i + 1) * step);
      const count = valid.filter((v) =>
        i === numBuckets - 1 ? v >= bucketMin && v <= bucketMax : v >= bucketMin && v < bucketMax
      ).length;

      const percentage = valid.length > 0 ? (count / valid.length) * 100 : 0;
      buckets.push({
        min: bucketMin,
        max: bucketMax,
        count,
        percentage: Math.round(percentage * 10) / 10,
        label: `₹${bucketMin.toLocaleString('en-IN')} - ₹${bucketMax.toLocaleString('en-IN')}`,
      });
    }

    return buckets;
  },

  /**
   * Safe percentage change between two values
   */
  percentageChange(current: number, previous: number): number | null {
    if (!isFinite(current) || !isFinite(previous)) return null;
    if (previous === 0) {
      if (current === 0) return 0;
      return null; // No comparable baseline
    }
    const pct = ((current - previous) / Math.abs(previous)) * 100;
    return isFinite(pct) ? Math.round(pct * 10) / 10 : null;
  },
};
