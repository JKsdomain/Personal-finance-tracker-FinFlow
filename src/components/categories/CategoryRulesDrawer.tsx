'use client';

import React from 'react';
import { X, Plus, Edit2, Trash2, Zap, ArrowRight } from 'lucide-react';
import type { ICategoryRule } from '@/lib/db/models/CategoryRule';

interface CategoryRulesDrawerProps {
  isOpen: boolean;
  onClose: () => void;
  rules: ICategoryRule[];
  onAddRule: () => void;
  onEditRule: (rule: ICategoryRule) => void;
  onDeleteRule: (ruleId: string, ruleName: string) => void;
}

export function CategoryRulesDrawer({
  isOpen,
  onClose,
  rules,
  onAddRule,
  onEditRule,
  onDeleteRule,
}: CategoryRulesDrawerProps) {
  if (!isOpen) return null;

  return (
    <div className="drawer-backdrop" onClick={onClose} role="dialog" aria-modal="true">
      <div className="drawer-panel animate-slide-in" onClick={(e) => e.stopPropagation()}>
        {/* Header */}
        <div className="drawer-header">
          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 6, marginBottom: 4 }}>
              <Zap size={16} color="#F59E0B" />
              <span className="badge badge-warning" style={{ fontSize: 10 }}>Rule Engine</span>
            </div>
            <h2 className="drawer-title">Auto-Categorization Rules ({rules.length})</h2>
          </div>
          <button type="button" className="btn-icon-subtle" onClick={onClose} aria-label="Close rules">
            <X size={20} />
          </button>
        </div>

        {/* Body */}
        <div className="drawer-body">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <p style={{ fontSize: 13, color: '#64748B', margin: 0 }}>
              Rules execute automatically when new transactions are added or imported.
            </p>
            <button type="button" className="btn btn-primary btn-sm" onClick={onAddRule}>
              <Plus size={13} /> Add Rule
            </button>
          </div>

          {rules.length === 0 ? (
            <div className="empty-state-card" style={{ padding: 32, marginTop: 12 }}>
              <Zap size={28} color="#94A3B8" />
              <h3 style={{ fontSize: 15, fontWeight: 700, marginTop: 10 }}>No rules yet</h3>
              <p style={{ fontSize: 13, color: '#64748B' }}>
                Create your first rule to automatically categorize merchants like Swiggy, Uber, or Netflix.
              </p>
            </div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 10, marginTop: 12 }}>
              {rules.map((r) => (
                <div
                  key={r._id.toString()}
                  style={{
                    background: '#F8FAFC',
                    border: '1px solid #E2E8F0',
                    borderRadius: 8,
                    padding: '12px 14px',
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    gap: 10,
                  }}
                >
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                      <span style={{ fontWeight: 700, fontSize: 14, color: '#0F172A' }}>{r.name}</span>
                      <span className="badge badge-neutral" style={{ fontSize: 9, padding: '1px 5px' }}>
                        Priority {r.priority}
                      </span>
                    </div>

                    <div style={{ fontSize: 12, color: '#64748B', display: 'flex', alignItems: 'center', gap: 6 }}>
                      <span>IF {r.field.toLowerCase()} {r.condition.toLowerCase()} &quot;{r.matchValue}&quot;</span>
                      <ArrowRight size={11} />
                      <span style={{ fontWeight: 600, color: '#2563EB' }}>
                        {r.targetCategoryName}
                        {r.targetSubcategoryName ? ` > ${r.targetSubcategoryName}` : ''}
                      </span>
                    </div>
                  </div>

                  <div style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
                    <button
                      type="button"
                      className="btn-icon-subtle"
                      onClick={() => onEditRule(r)}
                      title="Edit rule"
                    >
                      <Edit2 size={13} />
                    </button>
                    <button
                      type="button"
                      className="btn-icon-subtle btn-icon-danger"
                      onClick={() => onDeleteRule(r._id.toString(), r.name)}
                      title="Delete rule"
                    >
                      <Trash2 size={13} />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="drawer-footer">
          <button type="button" className="btn btn-secondary btn-sm" onClick={onClose}>
            Close
          </button>
        </div>
      </div>
    </div>
  );
}
