'use client';

import React, { useState, useEffect } from 'react';
import { Modal } from '@/components/ui/Modal';
import { Input } from '@/components/ui/Input';
import { Select } from '@/components/ui/Select';
import { useToast } from '@/components/ui/Toast';
import type { CategoryWithSubcategories } from '@/lib/services/categories/category.service';
import type { ICategoryRule, RuleCondition, RuleField } from '@/lib/db/models/CategoryRule';

interface CategoryRuleModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess: () => void;
  categories: CategoryWithSubcategories[];
  editingRule?: ICategoryRule | null;
}

export function CategoryRuleModal({
  isOpen,
  onClose,
  onSuccess,
  categories,
  editingRule,
}: CategoryRuleModalProps) {
  const [name, setName] = useState('');
  const [priority, setPriority] = useState(10);
  const [field, setField] = useState<RuleField>('DESCRIPTION');
  const [condition, setCondition] = useState<RuleCondition>('CONTAINS');
  const [matchValue, setMatchValue] = useState('');
  const [targetCategoryId, setTargetCategoryId] = useState('');
  const [targetSubcategoryId, setTargetSubcategoryId] = useState('');
  const [saving, setSaving] = useState(false);
  const { success, error: showError } = useToast();

  useEffect(() => {
    if (editingRule) {
      setName(editingRule.name);
      setPriority(editingRule.priority);
      setField(editingRule.field);
      setCondition(editingRule.condition);
      setMatchValue(editingRule.matchValue);
      const catId = editingRule.targetCategoryId
        ? typeof editingRule.targetCategoryId === 'object' && '_id' in editingRule.targetCategoryId
          ? String((editingRule.targetCategoryId as { _id: unknown })._id)
          : String(editingRule.targetCategoryId)
        : '';
      setTargetCategoryId(catId);

      const subId = editingRule.targetSubcategoryId
        ? typeof editingRule.targetSubcategoryId === 'object' && '_id' in editingRule.targetSubcategoryId
          ? String((editingRule.targetSubcategoryId as { _id: unknown })._id)
          : String(editingRule.targetSubcategoryId)
        : '';
      setTargetSubcategoryId(subId);
    } else {
      setName('');
      setPriority(10);
      setField('DESCRIPTION');
      setCondition('CONTAINS');
      setMatchValue('');
      setTargetCategoryId(categories.length ? categories[0]._id.toString() : '');
      setTargetSubcategoryId('');
    }
  }, [editingRule, categories, isOpen]);

  const selectedCategory = categories.find((c) => c._id.toString() === targetCategoryId);
  const availableSubcategories = selectedCategory?.subcategories || [];

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim() || !matchValue.trim() || !targetCategoryId) {
      showError('Validation Error', 'Please fill in all required fields');
      return;
    }

    setSaving(true);
    try {
      const payload = {
        name: name.trim(),
        priority: Number(priority),
        field,
        condition,
        matchValue: matchValue.trim(),
        targetCategoryId,
        targetSubcategoryId: targetSubcategoryId || undefined,
      };

      const url = editingRule ? `/api/category-rules/${editingRule._id}` : '/api/category-rules';
      const method = editingRule ? 'PATCH' : 'POST';

      const res = await fetch(url, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });

      const data = await res.json();
      if (data.success) {
        success(editingRule ? 'Rule updated' : 'Rule created', `"${name}" saved.`);
        onSuccess();
        onClose();
      } else {
        showError('Failed to save rule', data.error?.message);
      }
    } catch {
      showError('Error', 'Please check your connection and try again.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={editingRule ? 'Edit Auto-Categorization Rule' : 'New Auto-Categorization Rule'}
      subtitle="Automatically assign category based on transaction description or keywords"
      size="md"
    >
      <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
        <Input
          label="Rule Name"
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder="e.g. Swiggy Food Delivery, Uber Taxi"
          required
        />

        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
          <Select
            label="Match Field"
            value={field}
            onChange={(e) => setField(e.target.value as RuleField)}
            options={[
              { label: 'Transaction Description', value: 'DESCRIPTION' },
              { label: 'Notes', value: 'NOTES' },
              { label: 'Payment Method', value: 'PAYMENT_METHOD' },
            ]}
          />

          <Select
            label="Condition"
            value={condition}
            onChange={(e) => setCondition(e.target.value as RuleCondition)}
            options={[
              { label: 'Contains keyword', value: 'CONTAINS' },
              { label: 'Exact match', value: 'EQUALS' },
              { label: 'Starts with', value: 'STARTS_WITH' },
              { label: 'Ends with', value: 'ENDS_WITH' },
              { label: 'Regular expression', value: 'REGEX' },
            ]}
          />
        </div>

        <Input
          label="Match Value / Keyword"
          value={matchValue}
          onChange={(e) => setMatchValue(e.target.value)}
          placeholder="e.g. SWIGGY, UBER, NETFLIX"
          required
        />

        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
          <Select
            label="Target Category"
            value={targetCategoryId}
            onChange={(e) => {
              setTargetCategoryId(e.target.value);
              setTargetSubcategoryId('');
            }}
            options={categories.map((c) => ({
              label: `${c.name} (${c.type})`,
              value: c._id.toString(),
            }))}
            required
          />

          <Select
            label="Target Subcategory (Optional)"
            value={targetSubcategoryId}
            onChange={(e) => setTargetSubcategoryId(e.target.value)}
            options={[
              { label: 'None', value: '' },
              ...availableSubcategories.map((s) => ({
                label: s.name,
                value: s._id.toString(),
              })),
            ]}
          />
        </div>

        <Input
          label="Priority (1-100, Higher executes first)"
          type="number"
          value={priority}
          onChange={(e) => setPriority(Number(e.target.value))}
          min={1}
          max={100}
        />

        <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10, marginTop: 8 }}>
          <button type="button" className="btn btn-secondary btn-md" onClick={onClose} disabled={saving}>
            Cancel
          </button>
          <button type="submit" className="btn btn-primary btn-md" disabled={saving}>
            {saving ? 'Saving...' : editingRule ? 'Save Changes' : 'Create Rule'}
          </button>
        </div>
      </form>
    </Modal>
  );
}
