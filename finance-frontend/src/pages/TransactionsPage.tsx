import { useState, useCallback } from 'react';
import { Plus, Search, Filter, X, Camera, Mail } from 'lucide-react';
import { useQueryClient } from '@tanstack/react-query';
import { Card } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { Input, Select } from '@/components/ui/Input';
import { Modal } from '@/components/ui/Modal';
import { LedgerTable, Pagination } from '@/components/ui/LedgerTable';
import { EmptyState } from '@/components/ui/EmptyState';
import { TableSkeleton } from '@/components/ui/Skeleton';
import { TransactionForm } from '@/components/forms/TransactionForm';
import type { FormValues as TxFormValues } from '@/components/forms/TransactionForm';
import { ScreenshotUpload, type OcrResult } from '@/components/ui/ScreenshotUpload';
import { EmailInvoiceImport, type ParsedInvoiceEmail } from '@/components/ui/EmailInvoiceImport';
import { InvoicePanel } from '@/components/ui/InvoicePanel';
import {
  useTransactions, useCreateTransaction, useUpdateTransaction,
  useDeleteTransaction, type Transaction,
} from '@/hooks/useTransactions';
import { useCategories } from '@/hooks/useCategories';
import { useToast } from '@/contexts/ToastContext';
import { api, getApiError } from '@/lib/api';

export function TransactionsPage() {
  const { success, error: toastError } = useToast();
  const { data: categories = [] } = useCategories();
  const qc = useQueryClient();

  // ── Filter / pagination state ────────────────────────────────────────────
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState('');
  const [filterFrom, setFilterFrom] = useState('');
  const [filterTo, setFilterTo] = useState('');
  const [filterCategory, setFilterCategory] = useState('');
  const [filterType, setFilterType] = useState<'INCOME' | 'EXPENSE' | ''>('');
  const [sortBy, setSortBy] = useState('date');
  const [sortOrder, setSortOrder] = useState<'asc' | 'desc'>('desc');
  const [showFilters, setShowFilters] = useState(false);

  // ── Modal state ──────────────────────────────────────────────────────────
  const [txModalOpen, setTxModalOpen] = useState(false);
  const [screenshotModalOpen, setScreenshotModalOpen] = useState(false);
  const [emailModalOpen, setEmailModalOpen] = useState(false);
  const [detailModalOpen, setDetailModalOpen] = useState(false);

  const [editing, setEditing] = useState<Transaction | null>(null);
  const [viewing, setViewing] = useState<Transaction | null>(null);   // for detail/invoice panel
  const [deleteTarget, setDeleteTarget] = useState<Transaction | null>(null);
  const [ocrDefaults, setOcrDefaults] = useState<Partial<TxFormValues> | null>(null);

  // Invoice attach state
  const [attachingInvoice, setAttachingInvoice] = useState(false);
  const [detachingInvoice, setDetachingInvoice] = useState(false);

  // ── Queries / mutations ──────────────────────────────────────────────────
  const filters = {
    page, limit: 20,
    search: search || undefined,
    from: filterFrom || undefined,
    to: filterTo || undefined,
    categoryId: filterCategory || undefined,
    type: (filterType || undefined) as 'INCOME' | 'EXPENSE' | undefined,
    sortBy, sortOrder,
  };

  const { data, isLoading } = useTransactions(filters);
  const createMutation = useCreateTransaction();
  const updateMutation = useUpdateTransaction();
  const deleteMutation = useDeleteTransaction();

  // ── Helpers ──────────────────────────────────────────────────────────────
  const handleSort = useCallback((key: string) => {
    if (sortBy === key) setSortOrder(o => o === 'asc' ? 'desc' : 'asc');
    else { setSortBy(key); setSortOrder('desc'); }
    setPage(1);
  }, [sortBy]);

  const clearFilters = () => {
    setFilterFrom(''); setFilterTo(''); setFilterCategory('');
    setFilterType(''); setSearch(''); setPage(1);
  };

  const hasActiveFilters = filterFrom || filterTo || filterCategory || filterType;

  // ── Transaction CRUD ─────────────────────────────────────────────────────
  const handleCreate = async (values: TxFormValues) => {
    try {
      await createMutation.mutateAsync(values as Parameters<typeof createMutation.mutateAsync>[0]);
      setTxModalOpen(false);
      setOcrDefaults(null);
      success('Transaction added');
    } catch (err) {
      toastError('Failed to add transaction', getApiError(err).message);
    }
  };

  const handleUpdate = async (values: TxFormValues) => {
    if (!editing) return;
    try {
      await updateMutation.mutateAsync({ id: editing._id, ...values });
      setEditing(null);
      setTxModalOpen(false);
      success('Transaction updated');
    } catch (err) {
      toastError('Failed to update transaction', getApiError(err).message);
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    try {
      await deleteMutation.mutateAsync(deleteTarget._id);
      setDeleteTarget(null);
      success('Transaction deleted');
    } catch (err) {
      toastError('Failed to delete transaction', getApiError(err).message);
    }
  };

  // ── Screenshot OCR → pre-fill ────────────────────────────────────────────
  const handleOcrResult = (result: OcrResult) => {
    const defaults: Partial<TxFormValues> = {};
    if (result.date) defaults.date = result.date;
    if (result.description) defaults.description = result.description;
    if (result.amount) defaults.amount = result.amount;
    if (result.confidence < 70)
      defaults.notes = `OCR (${result.confidence}% confidence) — please verify all fields`;
    setOcrDefaults(defaults);
    setEditing(null);
    setScreenshotModalOpen(false);
    setTxModalOpen(true);
  };

  // ── Email invoice attach ─────────────────────────────────────────────────
  // Stores a pending invoice while user picks a transaction to attach it to
  const [pendingInvoice, setPendingInvoice] = useState<ParsedInvoiceEmail | null>(null);
  const [pickTxModalOpen, setPickTxModalOpen] = useState(false);

  const handleInvoiceSelect = async (invoice: ParsedInvoiceEmail) => {
    if (!viewing) {
      // No transaction open — store invoice and let user pick one from the list
      setPendingInvoice(invoice);
      setEmailModalOpen(false);
      setPickTxModalOpen(true);
      return;
    }
    await attachInvoiceToTransaction(viewing._id, invoice);
  };

  const attachInvoiceToTransaction = async (txId: string, invoice: ParsedInvoiceEmail) => {
    setAttachingInvoice(true);
    try {
      await api.post(`/api/email-invoice/attach/${txId}`, invoice);
      qc.invalidateQueries({ queryKey: ['transactions'] });
      setViewing(prev => prev ? { ...prev, invoice } as Transaction : prev);
      setEmailModalOpen(false);
      setPendingInvoice(null);
      setPickTxModalOpen(false);
      success('Invoice linked to transaction');
    } catch (err) {
      toastError('Failed to link invoice', getApiError(err).message);
    } finally {
      setAttachingInvoice(false);
    }
  };

  const handleDetachInvoice = async () => {
    if (!viewing) return;
    setDetachingInvoice(true);
    try {
      await api.delete(`/api/email-invoice/detach/${viewing._id}`);
      qc.invalidateQueries({ queryKey: ['transactions'] });
      setViewing(prev => prev ? { ...prev, invoice: undefined } as Transaction : prev);
      success('Invoice removed');
    } catch (err) {
      toastError('Failed to remove invoice', getApiError(err).message);
    } finally {
      setDetachingInvoice(false);
    }
  };

  // Open transaction detail panel
  const openDetail = (tx: Transaction) => {
    setViewing(tx);
    setDetailModalOpen(true);
  };

  return (
    <div className="p-6 max-w-7xl mx-auto">

      {/* ── Page header ────────────────────────────────────────────────────── */}
      <div className="flex items-center justify-between mb-6 gap-4 flex-wrap">
        <div>
          <h1 className="text-2xl font-display font-bold text-[var(--color-text-primary)]">Transactions</h1>
          <p className="text-sm text-[var(--color-text-secondary)] mt-0.5">Your complete financial ledger</p>
        </div>
        <div className="flex items-center gap-2 flex-wrap">
          <Button variant="secondary" leftIcon={<Camera className="h-4 w-4" />}
            onClick={() => setScreenshotModalOpen(true)}>
            <span className="hidden sm:inline">Scan screenshot</span>
            <span className="sm:hidden">Scan</span>
          </Button>
          <Button variant="secondary" leftIcon={<Mail className="h-4 w-4" />}
            onClick={() => { setViewing(null); setEmailModalOpen(true); }}>
            <span className="hidden sm:inline">Import from email</span>
            <span className="sm:hidden">Email</span>
          </Button>
          <Button leftIcon={<Plus className="h-4 w-4" />}
            onClick={() => { setEditing(null); setOcrDefaults(null); setTxModalOpen(true); }}>
            Add transaction
          </Button>
        </div>
      </div>

      <Card>
        {/* ── Search + filter bar ─────────────────────────────────────────── */}
        <div className="flex gap-3 mb-4 flex-wrap">
          <div className="relative flex-1 min-w-[200px]">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-[var(--color-text-secondary)]" aria-hidden />
            <input
              type="search"
              placeholder="Search transactions…"
              value={search}
              onChange={e => { setSearch(e.target.value); setPage(1); }}
              className="h-9 w-full rounded-md border border-[var(--color-border)] bg-[var(--color-surface)] pl-9 pr-3 text-sm text-[var(--color-text-primary)] placeholder:text-[var(--color-text-secondary)] focus:border-emerald focus:outline-none"
              aria-label="Search transactions"
            />
          </div>
          <Button variant={showFilters ? 'primary' : 'secondary'} size="sm"
            leftIcon={<Filter className="h-3.5 w-3.5" />}
            onClick={() => setShowFilters(v => !v)}>
            Filters {hasActiveFilters ? '•' : ''}
          </Button>
          {hasActiveFilters && (
            <Button variant="ghost" size="sm" leftIcon={<X className="h-3.5 w-3.5" />} onClick={clearFilters}>
              Clear
            </Button>
          )}
        </div>

        {/* ── Expanded filters ────────────────────────────────────────────── */}
        {showFilters && (
          <div className="grid grid-cols-2 md:grid-cols-4 gap-3 mb-4 p-4 rounded-md bg-[var(--color-surface)] border border-[var(--color-border)]">
            <Input label="From" type="date" value={filterFrom}
              onChange={e => { setFilterFrom(e.target.value); setPage(1); }} />
            <Input label="To" type="date" value={filterTo}
              onChange={e => { setFilterTo(e.target.value); setPage(1); }} />
            <Select label="Category" value={filterCategory}
              onChange={e => { setFilterCategory(e.target.value); setPage(1); }}>
              <option value="">All categories</option>
              {categories.map(c => <option key={c._id} value={c._id}>{c.icon} {c.name}</option>)}
            </Select>
            <Select label="Type" value={filterType}
              onChange={e => { setFilterType(e.target.value as 'INCOME' | 'EXPENSE' | ''); setPage(1); }}>
              <option value="">All types</option>
              <option value="INCOME">Income</option>
              <option value="EXPENSE">Expense</option>
            </Select>
          </div>
        )}

        {/* ── Table ───────────────────────────────────────────────────────── */}
        {isLoading ? <TableSkeleton rows={8} /> :
          data?.transactions && data.transactions.length > 0 ? (
            <>
              <LedgerTable
                transactions={data.transactions}
                sortBy={sortBy}
                sortOrder={sortOrder}
                onSort={handleSort}
                onEdit={tx => { setEditing(tx); setOcrDefaults(null); setTxModalOpen(true); }}
                onDelete={setDeleteTarget}
                onView={openDetail}
              />
              <Pagination
                page={data.pagination.page}
                pages={data.pagination.pages}
                total={data.pagination.total}
                limit={data.pagination.limit}
                onPage={setPage}
              />
            </>
          ) : (
            <EmptyState
              title="No transactions found"
              description={hasActiveFilters || search
                ? 'No transactions match your filters. Try adjusting or clearing them.'
                : 'No transactions yet. Add one manually, scan a screenshot, or import from email.'}
              action={!hasActiveFilters && !search ? (
                <div className="flex gap-2 flex-wrap justify-center">
                  <Button size="sm" variant="secondary" leftIcon={<Camera className="h-3.5 w-3.5" />}
                    onClick={() => setScreenshotModalOpen(true)}>Scan screenshot</Button>
                  <Button size="sm" variant="secondary" leftIcon={<Mail className="h-3.5 w-3.5" />}
                    onClick={() => { setViewing(null); setEmailModalOpen(true); }}>Import from email</Button>
                  <Button size="sm" leftIcon={<Plus className="h-3.5 w-3.5" />}
                    onClick={() => { setEditing(null); setOcrDefaults(null); setTxModalOpen(true); }}>
                    Add manually
                  </Button>
                </div>
              ) : undefined}
            />
          )
        }
      </Card>

      {/* ══ MODALS ══════════════════════════════════════════════════════════ */}

      {/* Screenshot OCR */}
      <Modal isOpen={screenshotModalOpen} onClose={() => setScreenshotModalOpen(false)}
        title="Add transaction from screenshot"
        description="Upload or paste a payment screenshot — we'll read the details for you." size="md">
        <ScreenshotUpload onResult={handleOcrResult} onCancel={() => setScreenshotModalOpen(false)} />
      </Modal>

      {/* Email invoice import */}
      <Modal isOpen={emailModalOpen} onClose={() => setEmailModalOpen(false)}
        title={viewing ? `Link invoice to: ${viewing.description}` : 'Import invoice from email'}
        description={viewing
          ? 'Select an email invoice below to attach it to this transaction.'
          : 'Connect to your inbox, find invoice emails, and link them to a transaction.'}
        size="lg">
        <EmailInvoiceImport onSelect={handleInvoiceSelect} onCancel={() => setEmailModalOpen(false)} />
      </Modal>

      {/* Transaction detail + invoice panel */}
      <Modal isOpen={detailModalOpen} onClose={() => { setDetailModalOpen(false); setViewing(null); }}
        title="Transaction detail" size="md">
        {viewing && (
          <div className="flex flex-col gap-4">
            {/* Basic info */}
            <div className="grid grid-cols-2 gap-3 text-sm">
              <div>
                <p className="text-xs text-[var(--color-text-secondary)] uppercase tracking-wide mb-0.5">Date</p>
                <p className="tabular">{new Date(viewing.date).toLocaleDateString('en-IN', { day: 'numeric', month: 'long', year: 'numeric' })}</p>
              </div>
              <div>
                <p className="text-xs text-[var(--color-text-secondary)] uppercase tracking-wide mb-0.5">Amount</p>
                <p className={`tabular font-semibold ${viewing.category.type === 'INCOME' ? 'text-emerald' : 'text-rust'}`}>
                  {viewing.category.type === 'INCOME' ? '+' : '−'}₹{parseFloat(viewing.amount).toLocaleString('en-IN', { minimumFractionDigits: 2 })}
                </p>
              </div>
              <div className="col-span-2">
                <p className="text-xs text-[var(--color-text-secondary)] uppercase tracking-wide mb-0.5">Description</p>
                <p>{viewing.description}</p>
              </div>
              <div>
                <p className="text-xs text-[var(--color-text-secondary)] uppercase tracking-wide mb-0.5">Category</p>
                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-medium"
                  style={{ backgroundColor: (viewing.category.color || '#5B6472') + '20', color: viewing.category.color || '#5B6472' }}>
                  {viewing.category.icon} {viewing.category.name}
                </span>
              </div>
              {viewing.notes && (
                <div className="col-span-2">
                  <p className="text-xs text-[var(--color-text-secondary)] uppercase tracking-wide mb-0.5">Notes</p>
                  <p className="text-sm text-[var(--color-text-secondary)]">{viewing.notes}</p>
                </div>
              )}
            </div>

            {/* Invoice section */}
            <div className="border-t border-[var(--color-border)] pt-4">
              <div className="flex items-center justify-between mb-3">
                <p className="text-xs font-semibold uppercase tracking-wide text-[var(--color-text-secondary)]">
                  Linked Invoice
                </p>
                {!(viewing as Transaction & { invoice?: unknown }).invoice && (
                  <Button size="sm" variant="secondary"
                    leftIcon={<Mail className="h-3.5 w-3.5" />}
                    isLoading={attachingInvoice}
                    onClick={() => { setEmailModalOpen(true); }}>
                    Link invoice
                  </Button>
                )}
              </div>

              {(viewing as Transaction & { invoice?: ParsedInvoiceEmail & { linkedAt?: string } }).invoice ? (
                <InvoicePanel
                  invoice={(viewing as Transaction & { invoice: ParsedInvoiceEmail & { linkedAt?: string } }).invoice}
                  onDetach={handleDetachInvoice}
                  isDetaching={detachingInvoice}
                />
              ) : (
                <div className="rounded-lg border border-dashed border-[var(--color-border)] p-5 text-center">
                  <Mail className="h-6 w-6 mx-auto mb-2 text-[var(--color-text-secondary)]" />
                  <p className="text-xs text-[var(--color-text-secondary)]">
                    No invoice linked. Click "Link invoice" to attach an email receipt.
                  </p>
                </div>
              )}
            </div>

            <div className="flex justify-between gap-2 pt-2 border-t border-[var(--color-border)]">
              <Button variant="ghost" size="sm" onClick={() => { setDetailModalOpen(false); setViewing(null); }}>
                Close
              </Button>
              <Button variant="secondary" size="sm"
                onClick={() => { setEditing(viewing); setDetailModalOpen(false); setTxModalOpen(true); }}>
                Edit transaction
              </Button>
            </div>
          </div>
        )}
      </Modal>

      {/* Add / Edit transaction */}
      <Modal isOpen={txModalOpen}
        onClose={() => { setTxModalOpen(false); setEditing(null); setOcrDefaults(null); }}
        title={editing ? 'Edit transaction' : ocrDefaults ? 'Confirm scanned transaction' : 'Add transaction'}
        description={ocrDefaults ? 'Details extracted from your screenshot — review and adjust before saving.' : undefined}>
        <TransactionForm
          defaultValues={editing ?? ocrDefaults ?? undefined}
          onSubmit={editing ? handleUpdate : handleCreate}
          onCancel={() => { setTxModalOpen(false); setEditing(null); setOcrDefaults(null); }}
          isLoading={createMutation.isPending || updateMutation.isPending}
        />
      </Modal>

      {/* Delete confirmation */}
      <Modal isOpen={!!deleteTarget} onClose={() => setDeleteTarget(null)} title="Delete transaction" size="sm">
        <p className="text-sm text-[var(--color-text-secondary)] mb-5">
          Are you sure you want to delete{' '}
          <strong className="text-[var(--color-text-primary)]">"{deleteTarget?.description}"</strong>?{' '}
          This cannot be undone.
        </p>
        <div className="flex justify-end gap-2">
          <Button variant="secondary" onClick={() => setDeleteTarget(null)}>Cancel</Button>
          <Button variant="danger" onClick={handleDelete} isLoading={deleteMutation.isPending}>Delete</Button>
        </div>
      </Modal>

      {/* Pick transaction to attach pending invoice */}
      <Modal
        isOpen={pickTxModalOpen && !!pendingInvoice}
        onClose={() => { setPickTxModalOpen(false); setPendingInvoice(null); }}
        title="Attach invoice to a transaction"
        description={pendingInvoice ? `"${pendingInvoice.subject}" — pick the matching transaction below.` : undefined}
        size="lg"
      >
        {pendingInvoice && (
          <div className="flex flex-col gap-3">
            {/* Invoice summary */}
            <div className="rounded-lg bg-emerald/5 border border-emerald/20 px-4 py-3 text-sm">
              <p className="font-semibold text-[var(--color-text-primary)] truncate">{pendingInvoice.subject}</p>
              <p className="text-[var(--color-text-secondary)] text-xs mt-0.5">
                {pendingInvoice.fromAddress}
                {pendingInvoice.invoiceAmount && (
                  <span className="ml-2 font-semibold text-emerald">
                    ₹{parseFloat(pendingInvoice.invoiceAmount).toLocaleString('en-IN', { minimumFractionDigits: 2 })}
                  </span>
                )}
              </p>
            </div>

            <p className="text-xs text-[var(--color-text-secondary)]">
              Select which transaction this invoice belongs to:
            </p>

            {/* Transaction list to pick from */}
            <ul className="flex flex-col gap-1.5 max-h-80 overflow-y-auto pr-1">
              {data?.transactions?.map(tx => (
                <li key={tx._id}>
                  <button
                    onClick={() => attachInvoiceToTransaction(tx._id, pendingInvoice)}
                    disabled={attachingInvoice}
                    className="w-full text-left flex items-center justify-between gap-3 px-3 py-2.5 rounded-lg border border-[var(--color-border)] bg-[var(--color-surface)] hover:border-emerald hover:bg-emerald/5 transition-colors disabled:opacity-50"
                  >
                    <div className="min-w-0">
                      <p className="text-sm font-medium text-[var(--color-text-primary)] truncate">{tx.description}</p>
                      <p className="text-xs text-[var(--color-text-secondary)] mt-0.5 tabular">
                        {new Date(tx.date).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })}
                        {' · '}
                        <span className={tx.category.type === 'INCOME' ? 'text-emerald' : 'text-rust'}>
                          {tx.category.type === 'INCOME' ? '+' : '−'}₹{parseFloat(tx.amount).toLocaleString('en-IN', { minimumFractionDigits: 2 })}
                        </span>
                      </p>
                    </div>
                    <span className="text-xs px-2 py-0.5 rounded-full shrink-0"
                      style={{ backgroundColor: (tx.category.color || '#5B6472') + '20', color: tx.category.color || '#5B6472' }}>
                      {tx.category.icon} {tx.category.name}
                    </span>
                  </button>
                </li>
              ))}
            </ul>

            <div className="flex justify-between gap-2 pt-2 border-t border-[var(--color-border)]">
              <Button variant="ghost" size="sm"
                onClick={() => { setPickTxModalOpen(false); setPendingInvoice(null); }}>
                Cancel
              </Button>
              <p className="text-xs text-[var(--color-text-secondary)] self-center">
                Click a transaction to attach the invoice
              </p>
            </div>
          </div>
        )}
      </Modal>

    </div>
  );
}
