'use client';

import React, { useState, useEffect } from 'react';
import { Modal } from '@/components/ui/Modal';
import { Input } from '@/components/ui/Input';
import { Select } from '@/components/ui/Select';
import { useToast } from '@/components/ui/Toast';
import type { CategoryWithSubcategories } from '@/lib/services/categories/category.service';
import type { CategoryClassification, CategoryType } from '@/lib/db/models/Category';

interface CategoryModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess: () => void;
  parentCategories: CategoryWithSubcategories[];
  editingCategory?: {
    _id: string;
    name: string;
    type: CategoryType;
    classification: CategoryClassification;
    color: string;
    icon: string;
    parentId?: string;
  } | null;
  defaultParentId?: string | null;
  defaultType?: CategoryType;
}

const PRESET_COLORS = [
  '#EF4444', '#F97316', '#F59E0B', '#10B981', '#06B6D4',
  '#3B82F6', '#2563EB', '#6366F1', '#8B5CF6', '#EC4899',
  '#64748B', '#0F172A',
];

const PRESET_ICONS = [
  'Utensils', 'Car', 'Home', 'Zap', 'HeartPulse', 'GraduationCap',
  'ShoppingBag', 'Tv', 'User', 'CreditCard', 'Plane', 'Briefcase',
  'Laptop', 'TrendingUp', 'Building', 'Gift', 'Tag', 'Shield',
];

export function CategoryModal({
  isOpen,
  onClose,
  onSuccess,
  parentCategories,
  editingCategory,
  defaultParentId = null,
  defaultType = 'EXPENSE',
}: CategoryModalProps) {
  const [name, setName] = useState('');
  const [type, setType] = useState<CategoryType>(defaultType);
  const [classification, setClassification] = useState<CategoryClassification>('ESSENTIAL');
  const [color, setColor] = useState('#2563EB');
  const [icon, setIcon] = useState('Tag');
  const [parentId, setParentId] = useState<string>('');
  const [saving, setSaving] = useState(false);
  const { success, error: showError } = useToast();

  useEffect(() => {
    if (editingCategory) {
      setName(editingCategory.name);
      setType(editingCategory.type);
      setClassification(editingCategory.classification);
      setColor(editingCategory.color || '#2563EB');
      setIcon(editingCategory.icon || 'Tag');
      setParentId(editingCategory.parentId || '');
    } else {
      setName('');
      setType(defaultType);
      setClassification('ESSENTIAL');
      setColor('#2563EB');
      setIcon('Tag');
      setParentId(defaultParentId || '');
    }
  }, [editingCategory, defaultParentId, defaultType, isOpen]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) {
      showError('Validation Error', 'Category name is required');
      return;
    }

    setSaving(true);
    try {
      const payload = {
        name: name.trim(),
        type,
        classification,
        color,
        icon,
        parentId: parentId ? parentId : null,
      };

      const url = editingCategory
        ? `/api/categories/${editingCategory._id}`
        : '/api/categories';
      const method = editingCategory ? 'PATCH' : 'POST';

      const res = await fetch(url, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });

      const data = await res.json();
      if (data.success) {
        success(
          editingCategory ? 'Category updated' : 'Category created',
          `"${name}" was saved successfully.`
        );
        onSuccess();
        onClose();
      } else {
        showError('Failed to save category', data.error?.message);
      }
    } catch {
      showError('Error', 'Please check your connection and try again.');
    } finally {
      setSaving(false);
    }
  };

  const eligibleParents = parentCategories.filter(
    (p) => p.type === type && (!editingCategory || p._id.toString() !== editingCategory._id)
  );

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={editingCategory ? 'Edit Category' : 'Create New Category'}
      subtitle="Organize transactions into custom parent categories and subcategories"
      size="md"
    >
      <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
        {/* Name */}
        <Input
          label="Category Name"
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder="e.g. Groceries, Streaming, Subscriptions"
          required
          maxLength={60}
        />

        {/* Parent Category (Optional) */}
        <Select
          label="Parent Category (Optional for Subcategory)"
          value={parentId}
          onChange={(e) => setParentId(e.target.value)}
          options={[
            { label: 'None (This is a Main Category)', value: '' },
            ...eligibleParents.map((p) => ({
              label: `${p.name} (${p.type})`,
              value: p._id.toString(),
            })),
          ]}
          disabled={!!editingCategory && parentCategories.some((p) => p._id.toString() === editingCategory._id && p.subcategories.length > 0)}
        />

        {/* Type & Classification Row */}
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 14 }}>
          <Select
            label="Transaction Type"
            value={type}
            onChange={(e) => setType(e.target.value as CategoryType)}
            options={[
              { label: 'Expense (Outflow)', value: 'EXPENSE' },
              { label: 'Income (Inflow)', value: 'INCOME' },
            ]}
          />

          <Select
            label="Spending Classification"
            value={classification}
            onChange={(e) => setClassification(e.target.value as CategoryClassification)}
            options={[
              { label: 'Essential (Needs / Living)', value: 'ESSENTIAL' },
              { label: 'Discretionary (Wants / Lifestyle)', value: 'DISCRETIONARY' },
              { label: 'Other / Neutral', value: 'OTHER' },
            ]}
          />
        </div>

        {/* Color Picker Palette */}
        <div>
          <label className="input-label" style={{ marginBottom: 8, display: 'block' }}>
            Category Color
          </label>
          <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
            {PRESET_COLORS.map((c) => (
              <button
                key={c}
                type="button"
                onClick={() => setColor(c)}
                style={{
                  width: 28,
                  height: 28,
                  borderRadius: 6,
                  background: c,
                  border: color === c ? '3px solid #0F172A' : '1px solid rgba(0,0,0,0.1)',
                  cursor: 'pointer',
                  transform: color === c ? 'scale(1.15)' : 'scale(1)',
                  transition: 'all 0.15s ease',
                }}
              />
            ))}
          </div>
        </div>

        {/* Icon Selector */}
        <div>
          <label className="input-label" style={{ marginBottom: 8, display: 'block' }}>
            Icon Identifier
          </label>
          <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
            {PRESET_ICONS.map((ic) => (
              <button
                key={ic}
                type="button"
                onClick={() => setIcon(ic)}
                className={`btn btn-sm ${icon === ic ? 'btn-primary' : 'btn-secondary'}`}
                style={{ fontSize: 11, padding: '4px 10px' }}
              >
                {ic}
              </button>
            ))}
          </div>
        </div>

        {/* Actions */}
        <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10, marginTop: 8 }}>
          <button type="button" className="btn btn-secondary btn-md" onClick={onClose} disabled={saving}>
            Cancel
          </button>
          <button type="submit" className="btn btn-primary btn-md" disabled={saving}>
            {saving ? 'Saving...' : editingCategory ? 'Save Changes' : 'Create Category'}
          </button>
        </div>
      </form>
    </Modal>
  );
}
