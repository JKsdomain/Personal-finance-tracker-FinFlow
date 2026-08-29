'use client';

import React from 'react';
import { Edit2, Trash2, Repeat, Pause, Play, Calendar } from 'lucide-react';
import { fromMinorUnits } from '@/lib/utils/decimal';
import type { IRecurringTransaction } from '@/lib/db/models/RecurringTransaction';

interface RecurringListProps {
  recurringItems: IRecurringTransaction[];
  onEdit: (item: IRecurringTransaction) => void;
  onDelete: (id: string, name: string) => void;
  onToggleStatus: (item: IRecurringTransaction) => void;
}

export function RecurringList({
  recurringItems,
  onEdit,
  onDelete,
  onToggleStatus,
}: RecurringListProps) {
  if (!recurringItems.length) {
    return (
      <div className="empty-state-card" style={{ padding: 36 }}>
        <Repeat size={28} color="#94A3B8" />
        <h4 style={{ fontSize: 15, fontWeight: 700, marginTop: 10 }}>No Recurring Commitments</h4>
        <p style={{ fontSize: 13, color: '#64748B' }}>
          Add your rent, subscriptions, EMI, or salary to automate future cash flow planning.
        </p>
      </div>
    );
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
      {recurringItems.map((item) => {
        const isIncome = item.type === 'INCOME';
        const displayAmount = fromMinorUnits(item.amount);
        const isActive = item.status === 'ACTIVE';

        return (
          <div
            key={item._id.toString()}
            style={{
              background: '#F8FAFC',
              border: '1px solid #E2E8F0',
              borderRadius: 8,
              padding: '12px 16px',
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              gap: 12,
              opacity: isActive ? 1 : 0.65,
            }}
          >
            <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <span style={{ fontWeight: 700, fontSize: 14, color: '#0F172A' }}>{item.name}</span>
                <span className="badge badge-neutral" style={{ fontSize: 10, padding: '1px 5px' }}>
                  {item.categoryName || 'General'}
                </span>
                <span className="badge badge-neutral" style={{ fontSize: 9, padding: '1px 4px', textTransform: 'lowercase' }}>
                  {item.frequency}
                </span>
                {!isActive && (
                  <span className="badge badge-warning" style={{ fontSize: 9, padding: '1px 4px' }}>
                    PAUSED
                  </span>
                )}
              </div>

              <div style={{ fontSize: 12, color: '#64748B', display: 'flex', alignItems: 'center', gap: 10 }}>
                <span style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
                  <Calendar size={12} /> Next: {new Date(item.nextExpectedDate).toLocaleDateString('en-IN', { month: 'short', day: 'numeric', year: 'numeric' })}
                </span>
                {item.isAutoDetected && (
                  <span className="badge badge-neutral" style={{ fontSize: 9, color: '#8B5CF6' }}>
                    Auto-Detected ({item.detectionConfidence}%)
                  </span>
                )}
              </div>
            </div>

            <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
              <span
                style={{
                  fontWeight: 800,
                  fontSize: 15,
                  color: isIncome ? '#10B981' : '#EF4444',
                }}
              >
                {isIncome ? '+' : '-'}₹{displayAmount.toLocaleString('en-IN')}
              </span>

              <div style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
                <button
                  type="button"
                  className="btn-icon-subtle"
                  onClick={() => onToggleStatus(item)}
                  title={isActive ? 'Pause recurring transaction' : 'Resume recurring transaction'}
                >
                  {isActive ? <Pause size={13} /> : <Play size={13} />}
                </button>

                <button
                  type="button"
                  className="btn-icon-subtle"
                  onClick={() => onEdit(item)}
                  title="Edit recurring transaction"
                >
                  <Edit2 size={13} />
                </button>

                <button
                  type="button"
                  className="btn-icon-subtle btn-icon-danger"
                  onClick={() => onDelete(item._id.toString(), item.name)}
                  title="Delete recurring transaction"
                >
                  <Trash2 size={13} />
                </button>
              </div>
            </div>
          </div>
        );
      })}
    </div>
  );
}
