import { useState } from 'react';
import type { Supplier } from '../../../types/supplier';
import type { SupplierUpsertPayload } from '../../../types/supplier';
import {
  useAdminSupplierMutations,
  useAdminSuppliersQuery,
} from '../../../hooks/useAdminSuppliers';
import { SupplierList } from '../../../components/admin/suppliers/SupplierList';
import { SupplierForm } from '../../../components/admin/suppliers/SupplierForm';
import { SupplierDetailsView } from '../../../components/admin/suppliers/SupplierDetailsView';
import { DeleteSupplierModal } from '../../../components/admin/suppliers/DeleteSupplierModal';

export function AdminSuppliersPage() {
  const { data: suppliers = [], isLoading } = useAdminSuppliersQuery();
  const {
    createSupplier,
    updateSupplier,
    toggleStatus,
    updateRating,
    addNote,
    removeNote,
    deleteSupplier,
    isSaving,
  } = useAdminSupplierMutations();

  const [mode, setMode] = useState<'list' | 'create' | 'edit' | 'details'>('list');
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [deletingSupplier, setDeletingSupplier] = useState<Supplier | null>(null);

  const selectedSupplier =
    suppliers.find((s) => s.id === selectedId) ?? null;

  async function handleFormSubmit(payload: SupplierUpsertPayload) {
    if (mode === 'edit' && selectedSupplier) {
      await updateSupplier({ id: selectedSupplier.id, payload });
      setMode('details');
    } else {
      const created = await createSupplier(payload);
      setSelectedId(created.id);
      setMode('list');
    }
  }

  if (mode === 'create' || (mode === 'edit' && selectedSupplier)) {
    return (
      <SupplierForm
        key={mode === 'edit' ? selectedSupplier?.id : 'new-supplier'}
        initialSupplier={mode === 'edit' ? selectedSupplier : null}
        isSaving={isSaving}
        onCancel={() =>
          setMode(mode === 'edit' && selectedSupplier ? 'details' : 'list')
        }
        onSubmit={handleFormSubmit}
      />
    );
  }

  if (mode === 'details' && selectedSupplier) {
    return (
      <SupplierDetailsView
        key={selectedSupplier.id}
        supplier={selectedSupplier}
        onBack={() => setMode('list')}
        onEdit={(sup) => {
          setSelectedId(sup.id);
          setMode('edit');
        }}
        onToggleStatus={(sup) => toggleStatus(sup.id)}
        onSaveRating={async (id, rating) => {
          await updateRating({ id, rating });
        }}
        onAddNote={async (id, input) => {
          await addNote({ id, input });
        }}
        onRemoveNote={async (id, noteId) => {
          await removeNote({ id, noteId });
        }}
      />
    );
  }

  return (
    <>
      <SupplierList
        suppliers={suppliers}
        isLoading={isLoading}
        onCreateNew={() => {
          setSelectedId(null);
          setMode('create');
        }}
        onViewDetails={(sup) => {
          setSelectedId(sup.id);
          setMode('details');
        }}
        onEdit={(sup) => {
          setSelectedId(sup.id);
          setMode('edit');
        }}
        onToggleStatus={(sup) => toggleStatus(sup.id)}
        onDeleteRequest={(sup) => setDeletingSupplier(sup)}
      />

      <DeleteSupplierModal
        supplier={deletingSupplier}
        onCancel={() => setDeletingSupplier(null)}
        onConfirmDelete={async () => {
          if (!deletingSupplier) return;
          await deleteSupplier(deletingSupplier.id);
          setDeletingSupplier(null);
        }}
        onDeactivateInstead={async () => {
          if (!deletingSupplier) return;
          if (deletingSupplier.status === 'active') {
            await toggleStatus(deletingSupplier.id);
          }
          setDeletingSupplier(null);
        }}
      />
    </>
  );
}
