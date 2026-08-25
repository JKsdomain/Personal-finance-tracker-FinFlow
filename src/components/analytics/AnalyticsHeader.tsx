'use client';

import React from 'react';
import { RefreshCw, ShieldCheck, AlertCircle } from 'lucide-react';
import type { DataQualityReport } from '@/lib/services/analytics/preprocessing.service';

interface AnalyticsHeaderProps {
  dataQuality?: DataQualityReport;
  onRefresh: () => void;
  isLoading: boolean;
}

export function AnalyticsHeader({
  dataQuality,
  onRefresh,
  isLoading,
}: AnalyticsHeaderProps) {
  const isHealthy = (dataQuality?.qualityScore ?? 100) >= 95;

  return (
    <div className="analytics-header">
      <div className="analytics-header-left">
        <h1 className="app-header-title">Analytics & Financial Behavior</h1>
        <p className="app-header-subtitle">
          Exploratory data analysis, spending habits, and statistical pattern recognition
        </p>
      </div>

      <div className="analytics-header-right">
        {dataQuality && (
          <div
            className={`data-quality-pill ${
              isHealthy ? 'data-quality-healthy' : 'data-quality-warning'
            }`}
            title={dataQuality.warnings.join(' • ') || 'All transactions analyzed'}
          >
            {isHealthy ? (
              <ShieldCheck size={14} className="data-quality-icon" />
            ) : (
              <AlertCircle size={14} className="data-quality-icon" />
            )}
            <span>
              {dataQuality.validRecords} of {dataQuality.totalRecords} records analyzed ({dataQuality.qualityScore}%)
            </span>
          </div>
        )}

        <button
          className="btn btn-secondary btn-sm"
          onClick={onRefresh}
          disabled={isLoading}
          title="Refresh analytics data"
          aria-label="Refresh analytics data"
        >
          <RefreshCw size={14} className={isLoading ? 'animate-spin' : ''} />
          <span>Refresh</span>
        </button>
      </div>
    </div>
  );
}
