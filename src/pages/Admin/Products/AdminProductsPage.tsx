import { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import type { Product } from '../../../types';
import {
  useAdminProductMutations,
  useAdminProductsQuery,
} from '../../../hooks/useAdminProducts';
import type { ProductUpsertPayload } from '../../../services/productRepository';
import { ProductList } from '../../../components/admin/products/ProductList';
import { ProductForm } from '../../../components/admin/products/ProductForm';
import { ProductDetailModal } from '../../../components/admin/products/ProductDetailModal';
import { DeleteProductModal } from '../../../components/admin/products/DeleteProductModal';

export function AdminProductsPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const { data: products = [], isLoading } = useAdminProductsQuery();
  const {
    createProduct,
    updateProduct,
    duplicateProduct,
    deleteProduct,
    toggleStatus,
    toggleFlag,
    isSaving,
  } = useAdminProductMutations();

  const [mode, setMode] = useState<'list' | 'create' | 'edit'>(() =>
    searchParams.get('acao') === 'novo' ? 'create' : 'list'
  );
  const [editingProduct, setEditingProduct] = useState<Product | null>(null);
  const [viewingProduct, setViewingProduct] = useState<Product | null>(null);
  const [deletingProduct, setDeletingProduct] = useState<Product | null>(null);

  useEffect(() => {
    if (searchParams.get('acao') === 'novo') {
      setEditingProduct(null);
      setMode('create');
    }
  }, [searchParams]);

  function openCreate() {
    setEditingProduct(null);
    setMode('create');
  }

  function openEdit(product: Product) {
    setEditingProduct(product);
    setMode('edit');
  }

  function returnToList() {
    setMode('list');
    setEditingProduct(null);
    if (searchParams.get('acao')) {
      const next = new URLSearchParams(searchParams);
      next.delete('acao');
      setSearchParams(next, { replace: true });
    }
  }

  async function handleFormSubmit(payload: ProductUpsertPayload) {
    if (mode === 'edit' && editingProduct) {
      await updateProduct({ id: editingProduct.id, payload });
    } else {
      await createProduct(payload);
    }
    returnToList();
  }

  async function handleConfirmDelete() {
    if (!deletingProduct) return;
    await deleteProduct(deletingProduct.id);
    setDeletingProduct(null);
  }

  if (mode === 'create' || mode === 'edit') {
    return (
      <ProductForm
        key={editingProduct?.id ?? 'new-product'}
        initialProduct={editingProduct}
        isSaving={isSaving}
        onCancel={returnToList}
        onSubmit={handleFormSubmit}
      />
    );
  }

  return (
    <>
      <ProductList
        products={products}
        isLoading={isLoading}
        onCreateNew={openCreate}
        onView={(p) => setViewingProduct(p)}
        onEdit={openEdit}
        onDuplicate={(p) => duplicateProduct(p.id)}
        onDeleteRequest={(p) => setDeletingProduct(p)}
        onToggleStatus={(p) => toggleStatus(p.id)}
        onToggleFlag={(p, flag) => toggleFlag({ id: p.id, flag })}
      />

      <ProductDetailModal
        product={viewingProduct}
        onClose={() => setViewingProduct(null)}
        onEdit={openEdit}
      />

      <DeleteProductModal
        product={deletingProduct}
        onCancel={() => setDeletingProduct(null)}
        onConfirm={handleConfirmDelete}
      />
    </>
  );
}
