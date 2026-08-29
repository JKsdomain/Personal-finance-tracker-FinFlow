'use client';

import React from 'react';
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer,
} from 'recharts';
import type { CategoryBudgetAnalysis } from '@/lib/services/budgets/budget-analytics.service';

interface BudgetVsActualChartProps {
  budgets: CategoryBudgetAnalysis[];
}

export function BudgetVsActualChart({ budgets }: BudgetVsActualChartProps) {
  if (!budgets.length) return null;

  const data = budgets.map((b) => ({
    name: b.categoryName,
    Budget: b.budgetAmount,
    Actual: b.actualSpent,
  }));

  return (
    <div className="card" style={{ padding: 24 }}>
      <div style={{ marginBottom: 16 }}>
        <h3 style={{ fontSize: 16, fontWeight: 700, margin: 0, color: '#0F172A' }}>
          Budget vs Actual Outlay
        </h3>
        <p style={{ fontSize: 13, color: '#64748B', margin: '2px 0 0 0' }}>
          Direct category comparison for the selected monthly period
        </p>
      </div>

      <div style={{ width: '100%', height: 260 }}>
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={data} margin={{ top: 10, right: 10, left: 0, bottom: 20 }}>
            <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#F1F5F9" />
            <XAxis
              dataKey="name"
              tick={{ fontSize: 11, fill: '#64748B' }}
              interval={0}
              angle={-20}
              textAnchor="end"
            />
            <YAxis
              tick={{ fontSize: 11, fill: '#64748B' }}
              tickFormatter={(val) => `₹${val >= 1000 ? `${Math.round(val / 1000)}k` : val}`}
            />
            <Tooltip
              formatter={(val: unknown) => [`₹${Number(val || 0).toLocaleString('en-IN')}`]}
              contentStyle={{
                background: 'white',
                border: '1px solid #E2E8F0',
                borderRadius: 8,
                boxShadow: '0 4px 12px rgba(0,0,0,0.1)',
                fontSize: 12,
              }}
            />
            <Legend wrapperStyle={{ fontSize: 12, paddingTop: 10 }} />
            <Bar dataKey="Budget" fill="#93C5FD" radius={[4, 4, 0, 0]} />
            <Bar dataKey="Actual" fill="#2563EB" radius={[4, 4, 0, 0]} />
          </BarChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
}
