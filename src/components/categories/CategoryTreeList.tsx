'use client';

import React, { useState } from 'react';
import {
  ChevronDown,
  ChevronRight,
  Plus,
  Edit2,
  Trash2,
  Tag,
  Shield,
  Sparkles,
  Layers,
} from 'lucide-react';
import type { CategoryWithSubcategories } from '@/lib/services/categories/category.service';
import type { ICategory, ICategoryBase } from '@/lib/db/models/Category';

interface CategoryTreeListProps {
  categories: CategoryWithSubcategories[];
  onEdit: (category: ICategoryBase | CategoryWithSubcategories) => void;
  onDelete: (categoryId: string, name: string) => void;
  onAddSubcategory: (parent: CategoryWithSubcategories) => void;
}

export function CategoryTreeList({
  categories,
  onEdit,
  onDelete,
  onAddSubcategory,
}: CategoryTreeListProps) {
  const [expandedMap, setExpandedMap] = useState<Record<string, boolean>>({});

  const toggleExpand = (id: string) => {
    setExpandedMap((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  if (!categories.length) {
    return (
      <div className="empty-state-card" style={{ padding: 40 }}>
        <Tag size={32} color="#94A3B8" />
        <h3 style={{ fontSize: 16, fontWeight: 700, marginTop: 12 }}>No Categories Found</h3>
        <p style={{ fontSize: 13, color: '#64748B' }}>Create a custom category to get started.</p>
      </div>
    );
  }

  return (
    <div className="category-tree-container">
      {categories.map((parent) => {
        const isExpanded = expandedMap[parent._id.toString()] ?? true;
        const hasSubs = parent.subcategories && parent.subcategories.length > 0;

        return (
          <div key={parent._id.toString()} className="category-tree-card">
            {/* Parent Category Row */}
            <div className="category-row-parent">
              <div className="category-row-left" onClick={() => toggleExpand(parent._id.toString())} style={{ cursor: 'pointer' }}>
                <button
                  type="button"
                  className="btn-icon-subtle"
                  style={{ width: 24, height: 24 }}
                  onClick={(e) => {
                    e.stopPropagation();
                    toggleExpand(parent._id.toString());
                  }}
                  aria-label={isExpanded ? 'Collapse subcategories' : 'Expand subcategories'}
                >
                  {hasSubs ? (
                    isExpanded ? <ChevronDown size={16} /> : <ChevronRight size={16} />
                  ) : (
                    <span style={{ width: 16 }} />
                  )}
                </button>

                <div
                  className="category-color-badge"
                  style={{ background: parent.color || '#2563EB' }}
                />

                <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                  <span className="category-name-title">{parent.name}</span>
                  <span
                    className={`badge ${
                      parent.classification === 'ESSENTIAL'
                        ? 'badge-success'
                        : parent.classification === 'DISCRETIONARY'
                        ? 'badge-warning'
                        : 'badge-neutral'
                    }`}
                    style={{ fontSize: 10, padding: '2px 6px' }}
                  >
                    {parent.classification}
                  </span>
                  <span className="badge badge-neutral" style={{ fontSize: 10, padding: '2px 6px' }}>
                    {parent.type}
                  </span>
                  {hasSubs && (
                    <span className="category-subs-count">
                      {parent.subcategories.length} {parent.subcategories.length === 1 ? 'subcategory' : 'subcategories'}
                    </span>
                  )}
                </div>
              </div>

              {/* Action Buttons */}
              <div className="category-row-actions">
                <button
                  type="button"
                  className="btn btn-secondary btn-sm"
                  onClick={() => onAddSubcategory(parent)}
                  title="Add Subcategory"
                >
                  <Plus size={13} /> Subcategory
                </button>

                <button
                  type="button"
                  className="btn-icon-subtle"
                  onClick={() => onEdit(parent)}
                  title="Edit category"
                >
                  <Edit2 size={14} />
                </button>

                <button
                  type="button"
                  className="btn-icon-subtle btn-icon-danger"
                  onClick={() => onDelete(parent._id.toString(), parent.name)}
                  title="Delete category"
                >
                  <Trash2 size={14} />
                </button>
              </div>
            </div>

            {/* Subcategories List */}
            {hasSubs && isExpanded && (
              <div className="category-subs-list">
                {parent.subcategories.map((sub) => (
                  <div key={sub._id.toString()} className="category-row-sub">
                    <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                      <div
                        style={{
                          width: 8,
                          height: 8,
                          borderRadius: '50%',
                          background: sub.color || parent.color || '#2563EB',
                        }}
                      />
                      <span className="category-sub-name">{sub.name}</span>
                      <span
                        className="badge badge-neutral"
                        style={{ fontSize: 9, padding: '1px 5px', color: '#64748B' }}
                      >
                        {sub.classification}
                      </span>
                    </div>

                    <div style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
                      <button
                        type="button"
                        className="btn-icon-subtle"
                        onClick={() => onEdit(sub)}
                        title="Edit subcategory"
                      >
                        <Edit2 size={13} />
                      </button>
                      <button
                        type="button"
                        className="btn-icon-subtle btn-icon-danger"
                        onClick={() => onDelete(sub._id.toString(), sub.name)}
                        title="Delete subcategory"
                      >
                        <Trash2 size={13} />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
}
