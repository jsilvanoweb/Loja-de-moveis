import { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import type { Customer, CustomerUpsertPayload } from '../../../types/customer';
import {
  useAdminCustomerMutations,
  useAdminCustomersQuery,
} from '../../../hooks/useAdminCustomers';
import { downloadCsvFile, exportCustomersToCsv } from '../../../utils/customerCsv';
import { useToast } from '../../../contexts/ToastContext';
import { CustomerDashboardCards } from '../../../components/admin/customers/CustomerDashboardCards';
import { CustomerList } from '../../../components/admin/customers/CustomerList';
import { CustomerForm } from '../../../components/admin/customers/CustomerForm';
import { CustomerProfileView } from '../../../components/admin/customers/CustomerProfileView';
import { CustomerTagsModal } from '../../../components/admin/customers/CustomerTagsModal';
import { CustomerCsvImportModal } from '../../../components/admin/customers/CustomerCsvImportModal';
import { WhatsAppMessageModal } from '../../../components/admin/customers/WhatsAppMessageModal';
import { DeleteCustomerModal } from '../../../components/admin/customers/DeleteCustomerModal';

export function AdminCustomersPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const { showToast } = useToast();
  const { data, isLoading } = useAdminCustomersQuery();
  const {
    createCustomer,
    updateCustomer,
    importBatch,
    toggleStatus,
    deleteCustomer,
    saveAddresses,
    createTag,
    updateTag,
    deleteTag,
    toggleCustomerTag,
    addSupportLog,
    updateInternalNotes,
    updatePrivacy,
    requestPrivacyAction,
    isSaving,
  } = useAdminCustomerMutations();

  const [mode, setMode] = useState<'list' | 'create' | 'edit' | 'profile'>(() =>
    searchParams.get('acao') === 'novo' ? 'create' : 'list'
  );
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [tagsModalOpen, setTagsModalOpen] = useState(false);
  const [importModalOpen, setImportModalOpen] = useState(false);
  const [whatsAppTarget, setWhatsAppTarget] = useState<Customer | null>(null);
  const [deletingCustomer, setDeletingCustomer] = useState<Customer | null>(null);

  useEffect(() => {
    const clienteId = searchParams.get('cliente');
    if (searchParams.get('acao') === 'novo') {
      setSelectedId(null);
      setMode('create');
    } else if (clienteId) {
      setSelectedId(clienteId);
      setMode('profile');
    }
  }, [searchParams]);

  const customers = data?.customers ?? [];
  const tags = data?.tags ?? [];
  const metrics = data?.metrics ?? {
    totalCustomers: 0,
    newThisMonth: 0,
    activeCustomers: 0,
    inactiveCustomers: 0,
    recurringCustomers: 0,
    withoutPurchases: 0,
    averageTicket: 0,
    totalSales: 0,
  };

  const selectedCustomer = customers.find((c) => c.id === selectedId) ?? null;

  function clearActionParam() {
    if (searchParams.get('acao')) {
      const next = new URLSearchParams(searchParams);
      next.delete('acao');
      setSearchParams(next, { replace: true });
    }
  }

  async function handleFormSubmit(payload: CustomerUpsertPayload) {
    if (mode === 'edit' && selectedCustomer) {
      await updateCustomer({ id: selectedCustomer.id, payload });
      setMode('profile');
    } else {
      const created = await createCustomer(payload);
      setSelectedId(created.id);
      setMode('list');
    }
    clearActionParam();
  }

  function handleExportCsv(filtered: Customer[]) {
    const csv = exportCustomersToCsv(filtered);
    downloadCsvFile('clientes-meular-demo.csv', csv);
    showToast(`${filtered.length} cliente(s) exportado(s) para CSV.`, 'success');
  }

  if (mode === 'create' || (mode === 'edit' && selectedCustomer)) {
    return (
      <CustomerForm
        key={mode === 'edit' ? selectedCustomer?.id : 'new-customer'}
        initialCustomer={mode === 'edit' ? selectedCustomer : null}
        tags={tags}
        isSaving={isSaving}
        onCancel={() => {
          clearActionParam();
          setMode(mode === 'edit' && selectedCustomer ? 'profile' : 'list');
        }}
        onSubmit={handleFormSubmit}
      />
    );
  }

  if (mode === 'profile' && selectedCustomer) {
    return (
      <>
        <CustomerProfileView
          key={selectedCustomer.id}
          customer={selectedCustomer}
          tags={tags}
          onBack={() => setMode('list')}
          onEdit={(c) => {
            setSelectedId(c.id);
            setMode('edit');
          }}
          onToggleStatus={(c) => toggleStatus(c.id)}
          onToggleTag={async (customerId, tagId) => {
            await toggleCustomerTag({ customerId, tagId });
          }}
          onOpenWhatsApp={(c) => setWhatsAppTarget(c)}
          onSaveAddresses={async (customerId, addresses) => {
            await saveAddresses({ customerId, addresses });
          }}
          onAddSupportLog={async (customerId, input) => {
            await addSupportLog({ customerId, input });
          }}
          onSaveInternalNotes={async (customerId, notes) => {
            await updateInternalNotes({ customerId, notes });
          }}
          onUpdatePrivacy={async (customerId, input) => {
            await updatePrivacy({ customerId, input });
          }}
          onRequestPrivacyAction={async (customerId, kind) => {
            await requestPrivacyAction({ customerId, kind });
          }}
        />

        <WhatsAppMessageModal
          customer={whatsAppTarget}
          onClose={() => setWhatsAppTarget(null)}
        />
      </>
    );
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl sm:text-3xl font-extrabold text-brand-950 tracking-tight">
          Gestão de Clientes
        </h1>
        <p className="text-xs sm:text-sm text-stone-500 mt-0.5">
          Painel completo de relacionamento, etiquetas personalizáveis, endereços e privacidade (dados demonstrativos).
        </p>
      </div>

      <CustomerDashboardCards metrics={metrics} />

      <CustomerList
        customers={customers}
        tags={tags}
        isLoading={isLoading}
        onCreateNew={() => {
          setSelectedId(null);
          setMode('create');
        }}
        onViewProfile={(c) => {
          setSelectedId(c.id);
          setMode('profile');
        }}
        onEdit={(c) => {
          setSelectedId(c.id);
          setMode('edit');
        }}
        onToggleStatus={(c) => toggleStatus(c.id)}
        onDeleteRequest={(c) => setDeletingCustomer(c)}
        onOpenWhatsApp={(c) => setWhatsAppTarget(c)}
        onOpenTagsManager={() => setTagsModalOpen(true)}
        onOpenImportCsv={() => setImportModalOpen(true)}
        onExportCsv={handleExportCsv}
      />

      <CustomerTagsModal
        isOpen={tagsModalOpen}
        tags={tags}
        onClose={() => setTagsModalOpen(false)}
        onCreate={async (input) => {
          await createTag(input);
        }}
        onUpdate={async (id, input) => {
          await updateTag({ id, input });
        }}
        onDelete={async (id) => {
          await deleteTag(id);
        }}
      />

      <CustomerCsvImportModal
        isOpen={importModalOpen}
        existingCustomers={customers}
        isImporting={isSaving}
        onClose={() => setImportModalOpen(false)}
        onConfirmImport={async (payloads) => {
          await importBatch(payloads);
        }}
      />

      <WhatsAppMessageModal
        customer={whatsAppTarget}
        onClose={() => setWhatsAppTarget(null)}
      />

      <DeleteCustomerModal
        customer={deletingCustomer}
        onCancel={() => setDeletingCustomer(null)}
        onConfirmDelete={async () => {
          if (!deletingCustomer) return;
          await deleteCustomer(deletingCustomer.id);
          setDeletingCustomer(null);
        }}
        onDeactivateInstead={async () => {
          if (!deletingCustomer) return;
          if (deletingCustomer.status === 'active') {
            await toggleStatus(deletingCustomer.id);
          }
          setDeletingCustomer(null);
        }}
      />
    </div>
  );
}
