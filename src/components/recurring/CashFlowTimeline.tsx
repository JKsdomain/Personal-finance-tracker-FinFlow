'use client';

import React from 'react';
import { ArrowUpRight, ArrowDownRight, Calendar, CreditCard, Clock } from 'lucide-react';
import type { UpcomingCashFlowEvent } from '@/lib/services/recurring/cash-flow.service';

interface CashFlowTimelineProps {
  events: UpcomingCashFlowEvent[];
  isLoading: boolean;
}

export function CashFlowTimeline({ events, isLoading }: CashFlowTimelineProps) {
  if (isLoading) {
    return (
      <div className="card skeleton-card" style={{ padding: 24 }}>
        <div className="skeleton" style={{ height: 20, width: '40%', marginBottom: 16 }} />
        <div className="skeleton" style={{ height: 16, width: '100%', marginBottom: 12 }} />
        <div className="skeleton" style={{ height: 160, width: '100%' }} />
      </div>
    );
  }

  if (!events.length) {
    return (
      <div className="empty-state-card" style={{ padding: 40 }}>
        <Calendar size={32} color="#94A3B8" />
        <h3 style={{ fontSize: 16, fontWeight: 700, marginTop: 12 }}>No Upcoming Events</h3>
        <p style={{ fontSize: 13, color: '#64748B' }}>
          Active recurring subscriptions and incomes will project your upcoming cash flow timeline here.
        </p>
      </div>
    );
  }

  return (
    <div className="cash-flow-timeline">
      <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
        {events.map((ev, index) => {
          const isIncome = ev.type === 'INCOME';
          const isNear = ev.daysUntil <= 3;

          return (
            <div key={ev.id} className="timeline-event-card">
              {/* Left Date Box */}
              <div className="timeline-date-box">
                <span style={{ fontSize: 11, fontWeight: 700, textTransform: 'uppercase', color: '#64748B' }}>
                  {new Date(ev.date).toLocaleDateString('en-IN', { month: 'short' })}
                </span>
                <span style={{ fontSize: 18, fontWeight: 800, color: '#0F172A' }}>
                  {new Date(ev.date).getDate()}
                </span>
              </div>

              {/* Middle Details */}
              <div style={{ display: 'flex', flexDirection: 'column', gap: 3, flex: 1 }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                  <span style={{ fontWeight: 700, fontSize: 14, color: '#0F172A' }}>{ev.name}</span>
                  <span className="badge badge-neutral" style={{ fontSize: 10, padding: '1px 5px' }}>
                    {ev.categoryName}
                  </span>
                  <span className="badge badge-neutral" style={{ fontSize: 9, padding: '1px 4px', color: '#64748B' }}>
                    {ev.frequency.toLowerCase()}
                  </span>
                </div>

                <div style={{ display: 'flex', alignItems: 'center', gap: 12, fontSize: 12, color: '#64748B' }}>
                  <span style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
                    <CreditCard size={12} /> {ev.accountName}
                  </span>
                  <span
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      gap: 4,
                      fontWeight: isNear ? 700 : 500,
                      color: isNear ? '#EF4444' : '#64748B',
                    }}
                  >
                    <Clock size={12} />
                    {ev.daysUntil === 0
                      ? 'Due Today'
                      : ev.daysUntil === 1
                      ? 'Due Tomorrow'
                      : `in ${ev.daysUntil} days`}
                  </span>
                </div>
              </div>

              {/* Right Amount Tag */}
              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: 4,
                  fontWeight: 800,
                  fontSize: 16,
                  color: isIncome ? '#10B981' : '#EF4444',
                }}
              >
                {isIncome ? <ArrowUpRight size={16} /> : <ArrowDownRight size={16} />}
                ₹{ev.amount.toLocaleString('en-IN')}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
