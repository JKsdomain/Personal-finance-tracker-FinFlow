'use client';

import React, { useState, useEffect, useCallback } from 'react';
import { Plus, Zap, RefreshCw, Layers, Tag, ShieldCheck, Sparkles } from 'lucide-react';
import { AppLayout } from '@/components/layout/AppLayout';
import { CategoryTreeList } from '@/components/categories/CategoryTreeList';
import { CategoryModal } from '@/components/categories/CategoryModal';
import { CategoryAnalyticsCard } from '@/components/categories/CategoryAnalyticsCard';
import { CategoryRulesDrawer } from '@/components/categories/CategoryRulesDrawer';
import { CategoryRuleModal } from '@/components/categories/CategoryRuleModal';
import { useToast } from '@/components/ui/Toast';
import type {
  CategoryWithSubcategories,
  CategoryAnalyticsResult,
} from '@/lib/services/categories/category.service';
import type { ICategoryRule } from '@/lib/db/models/CategoryRule';
import type { ICategory, ICategoryBase, CategoryType } from '@/lib/db/models/Category';

interface CategoriesClientProps {
  user: { name: string; email: string };
}

export function CategoriesClient({ user }: CategoriesClientProps) {
  const [categories, setCategories] = useState<CategoryWithSubcategories[]>([]);
  const [rules, setRules] = useState<ICategoryRule[]>([]);
  const [analytics, setAnalytics] = useState<CategoryAnalyticsResult | null>(null);
  const [activeTab, setActiveTab] = useState<'ALL' | 'EXPENSE' | 'INCOME'>('ALL');
  const [isLoading, setIsLoading] = useState(true);

  // Modal states
  const [isCategoryModalOpen, setIsCategoryModalOpen] = useState(false);
  const [editingCategory, setEditingCategory] = useState<ICategoryBase | CategoryWithSubcategories | null>(null);
  const [defaultParentId, setDefaultParentId] = useState<string | null>(null);

  const [isRulesDrawerOpen, setIsRulesDrawerOpen] = useState(false);
  const [isRuleModalOpen, setIsRuleModalOpen] = useState(false);
  const [editingRule, setEditingRule] = useState<ICategoryRule | null>(null);

  const { success, error: showError } = useToast();

  const fetchData = useCallback(async () => {
    setIsLoading(true);
    try {
      const [catRes, ruleRes, anaRes] = await Promise.all([
        fetch('/api/categories'),
        fetch('/api/category-rules'),
        fetch('/api/categories/analytics'),
      ]);

      const [catData, ruleData, anaData] = await Promise.all([
        catRes.json(),
        ruleRes.json(),
        anaRes.json(),
      ]);

      if (catData.success) setCategories(catData.data);
      if (ruleData.success) setRules(ruleData.data);
      if (anaData.success) setAnalytics(anaData.data);
    } catch {
      showError('Error', 'Failed to load category data');
    } finally {
      setIsLoading(false);
    }
  }, [showError]);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  const handleAddCategory = () => {
    setEditingCategory(null);
    setDefaultParentId(null);
    setIsCategoryModalOpen(true);
  };

  const handleAddSubcategory = (parent: CategoryWithSubcategories) => {
    setEditingCategory(null);
    setDefaultParentId(parent._id.toString());
    setIsCategoryModalOpen(true);
  };

  const handleEditCategory = (category: ICategoryBase | CategoryWithSubcategories) => {
    setEditingCategory(category);
    setDefaultParentId(category.parentId ? category.parentId.toString() : null);
    setIsCategoryModalOpen(true);
  };

  const handleDeleteCategory = async (categoryId: string, name: string) => {
    if (!confirm(`Are you sure you want to delete/archive "${name}"?`)) return;
    try {
      const res = await fetch(`/api/categories/${categoryId}`, { method: 'DELETE' });
      const data = await res.json();
      if (data.success) {
        success(
          data.data.action === 'ARCHIVED' ? 'Category archived' : 'Category deleted',
          `"${name}" was processed.`
        );
        fetchData();
      } else {
        showError('Delete failed', data.error?.message);
      }
    } catch {
      showError('Error', 'Please check your connection and try again.');
    }
  };

  const handleAddRule = () => {
    setEditingRule(null);
    setIsRuleModalOpen(true);
  };

  const handleEditRule = (rule: ICategoryRule) => {
    setEditingRule(rule);
    setIsRuleModalOpen(true);
  };

  const handleDeleteRule = async (ruleId: string, name: string) => {
    if (!confirm(`Delete rule "${name}"?`)) return;
    try {
      const res = await fetch(`/api/category-rules/${ruleId}`, { method: 'DELETE' });
      const data = await res.json();
      if (data.success) {
        success('Rule deleted', `"${name}" removed.`);
        fetchData();
      } else {
        showError('Delete failed', data.error?.message);
      }
    } catch {
      showError('Error', 'Please check your connection.');
    }
  };

  const filteredCategories = categories.filter((c) => {
    if (activeTab === 'EXPENSE') return c.type === 'EXPENSE';
    if (activeTab === 'INCOME') return c.type === 'INCOME';
    return true;
  });

  const totalParentCategories = categories.length;
  const totalSubcategories = categories.reduce((sum, c) => sum + (c.subcategories?.length || 0), 0);

  return (
    <AppLayout user={user}>
      <div className="analytics-page-wrapper">
        {/* Header */}
        <div className="insights-header">
          <div className="insights-header-left">
            <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
              <h1 className="app-header-title">Category Management & Rules</h1>
              <span className="badge badge-neutral" style={{ fontSize: 11 }}>
                {totalParentCategories} Categories · {totalSubcategories} Subcategories
              </span>
            </div>
            <p className="app-header-subtitle">
              Configure custom category hierarchies, essential vs discretionary tags, and automatic categorization rules
            </p>
          </div>

          <div className="insights-header-right">
            <button
              type="button"
              className="btn btn-secondary btn-sm"
              onClick={() => setIsRulesDrawerOpen(true)}
            >
              <Zap size={14} color="#F59E0B" /> Auto-Rules ({rules.length})
            </button>

            <button
              type="button"
              className="btn btn-primary btn-sm"
              onClick={handleAddCategory}
            >
              <Plus size={14} /> New Category
            </button>
          </div>
        </div>

        {/* Analytics Card */}
        <CategoryAnalyticsCard analytics={analytics} isLoading={isLoading} />

        {/* Category List Section */}
        <div className="card" style={{ padding: 24 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20 }}>
            {/* Filter Tabs */}
            <div className="period-selector" role="group" aria-label="Category Type Filter">
              <button
                type="button"
                className={`period-btn ${activeTab === 'ALL' ? 'period-btn-active' : ''}`}
                onClick={() => setActiveTab('ALL')}
              >
                All Categories ({categories.length})
              </button>
              <button
                type="button"
                className={`period-btn ${activeTab === 'EXPENSE' ? 'period-btn-active' : ''}`}
                onClick={() => setActiveTab('EXPENSE')}
              >
                Expenses ({categories.filter((c) => c.type === 'EXPENSE').length})
              </button>
              <button
                type="button"
                className={`period-btn ${activeTab === 'INCOME' ? 'period-btn-active' : ''}`}
                onClick={() => setActiveTab('INCOME')}
              >
                Income ({categories.filter((c) => c.type === 'INCOME').length})
              </button>
            </div>

            <button
              type="button"
              className="btn btn-ghost btn-sm"
              onClick={fetchData}
              disabled={isLoading}
              title="Refresh categories"
            >
              <RefreshCw size={14} className={isLoading ? 'animate-spin' : ''} />
            </button>
          </div>

          {/* Hierarchy Tree */}
          <CategoryTreeList
            categories={filteredCategories}
            onEdit={handleEditCategory}
            onDelete={handleDeleteCategory}
            onAddSubcategory={handleAddSubcategory}
          />
        </div>

        {/* Category Modal */}
        <CategoryModal
          isOpen={isCategoryModalOpen}
          onClose={() => setIsCategoryModalOpen(false)}
          onSuccess={fetchData}
          parentCategories={categories}
          editingCategory={
            editingCategory
              ? {
                  _id: editingCategory._id.toString(),
                  name: editingCategory.name,
                  type: editingCategory.type,
                  classification: editingCategory.classification,
                  color: editingCategory.color,
                  icon: editingCategory.icon,
                  parentId: editingCategory.parentId ? editingCategory.parentId.toString() : undefined,
                }
              : null
          }
          defaultParentId={defaultParentId}
          defaultType={activeTab === 'INCOME' ? 'INCOME' : 'EXPENSE'}
        />

        {/* Rules Drawer */}
        <CategoryRulesDrawer
          isOpen={isRulesDrawerOpen}
          onClose={() => setIsRulesDrawerOpen(false)}
          rules={rules}
          onAddRule={handleAddRule}
          onEditRule={handleEditRule}
          onDeleteRule={handleDeleteRule}
        />

        {/* Rule Modal */}
        <CategoryRuleModal
          isOpen={isRuleModalOpen}
          onClose={() => setIsRuleModalOpen(false)}
          onSuccess={fetchData}
          categories={categories}
          editingRule={editingRule}
        />
      </div>
    </AppLayout>
  );
}
