import { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import type { Category } from '../../../types';
import {
  useAdminCategoriesQuery,
  useAdminCategoryMutations,
} from '../../../hooks/useAdminCategories';
import type { CategoryUpsertPayload } from '../../../services/categoryRepository';
import { CategoryList } from '../../../components/admin/categories/CategoryList';
import { CategoryFormModal } from '../../../components/admin/categories/CategoryFormModal';
import { SubcategoriesModal } from '../../../components/admin/categories/SubcategoriesModal';
import { CategoryDetailModal } from '../../../components/admin/categories/CategoryDetailModal';
import { DeleteCategoryModal } from '../../../components/admin/categories/DeleteCategoryModal';

export function AdminCategoriesPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const { data: categories = [], isLoading } = useAdminCategoriesQuery();
  const {
    createCategory,
    updateCategory,
    toggleActive,
    toggleFeatured,
    moveOrder,
    deleteCategory,
    addSubcategory,
    updateSubcategory,
    toggleSubcategoryActive,
    deleteSubcategory,
    isSaving,
  } = useAdminCategoryMutations();

  const [formOpen, setFormOpen] = useState(() => searchParams.get('acao') === 'nova');
  const [editingCategory, setEditingCategory] = useState<Category | null>(null);
  const [viewingCategory, setViewingCategory] = useState<Category | null>(null);
  const [subCategoryTargetId, setSubCategoryTargetId] = useState<string | null>(null);
  const [deletingCategory, setDeletingCategory] = useState<Category | null>(null);

  useEffect(() => {
    if (searchParams.get('acao') === 'nova') {
      setEditingCategory(null);
      setFormOpen(true);
    }
  }, [searchParams]);

  function openCreate() {
    setEditingCategory(null);
    setFormOpen(true);
  }

  function openEdit(category: Category) {
    setEditingCategory(category);
    setFormOpen(true);
  }

  function closeForm() {
    setFormOpen(false);
    setEditingCategory(null);
    if (searchParams.get('acao')) {
      const next = new URLSearchParams(searchParams);
      next.delete('acao');
      setSearchParams(next, { replace: true });
    }
  }

  async function handleFormSubmit(payload: CategoryUpsertPayload) {
    if (editingCategory) {
      await updateCategory({ id: editingCategory.id, payload });
    } else {
      await createCategory(payload);
    }
    closeForm();
  }

  const activeSubcategoryParent =
    categories.find((c) => c.id === subCategoryTargetId) ?? null;

  return (
    <>
      <CategoryList
        categories={categories}
        isLoading={isLoading}
        onCreateNew={openCreate}
        onView={(cat) => setViewingCategory(cat)}
        onEdit={openEdit}
        onManageSubcategories={(cat) => setSubCategoryTargetId(cat.id)}
        onDeleteRequest={(cat) => setDeletingCategory(cat)}
        onToggleActive={(cat) => toggleActive(cat.id)}
        onToggleFeatured={(cat) => toggleFeatured(cat.id)}
        onMoveOrder={(cat, direction) => moveOrder({ id: cat.id, direction })}
      />

      {formOpen && (
        <CategoryFormModal
          key={editingCategory?.id ?? 'new-category'}
          initialCategory={editingCategory}
          totalCategories={categories.length}
          isSaving={isSaving}
          onClose={closeForm}
          onSubmit={handleFormSubmit}
        />
      )}

      <SubcategoriesModal
        category={activeSubcategoryParent}
        onClose={() => setSubCategoryTargetId(null)}
        onAdd={async (categoryId, payload) => {
          await addSubcategory({ categoryId, payload });
        }}
        onUpdate={async (categoryId, subId, payload) => {
          await updateSubcategory({ categoryId, subId, payload });
        }}
        onToggleActive={async (categoryId, subId) => {
          await toggleSubcategoryActive({ categoryId, subId });
        }}
        onDelete={async (categoryId, subId) => {
          await deleteSubcategory({ categoryId, subId });
        }}
      />

      <CategoryDetailModal
        category={viewingCategory}
        onClose={() => setViewingCategory(null)}
        onEdit={openEdit}
      />

      <DeleteCategoryModal
        category={deletingCategory}
        allCategories={categories}
        onCancel={() => setDeletingCategory(null)}
        onConfirm={async (transferToCategoryId) => {
          if (!deletingCategory) return;
          await deleteCategory({
            id: deletingCategory.id,
            transferToCategoryId,
          });
          setDeletingCategory(null);
        }}
      />
    </>
  );
}
