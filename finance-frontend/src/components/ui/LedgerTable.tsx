import { ChevronUp, ChevronDown, ChevronsUpDown, Pencil, Trash2, Eye, Mail } from 'lucide-react';
import { cn } from '@/lib/cn';
import type { Transaction } from '@/hooks/useTransactions';
import { useCurrency } from '@/hooks/useCurrency';

interface LedgerTableProps {
  transactions: Transaction[];
  onEdit?: (tx: Transaction) => void;
  onDelete?: (tx: Transaction) => void;
  onView?: (tx: Transaction) => void;
  sortBy?: string;
  sortOrder?: 'asc' | 'desc';
  onSort?: (key: string) => void;
  isLoading?: boolean;
}

function formatDate(dateStr: string) {
  return new Date(dateStr).toLocaleDateString('en-IN', { month: 'short', day: 'numeric', year: 'numeric' });
}

export function LedgerTable({ transactions, onEdit, onDelete, onView, sortBy, sortOrder, onSort }: LedgerTableProps) {
  const { format } = useCurrency();
  const SortIcon = ({ col }: { col: string }) => {
    if (sortBy !== col) return <ChevronsUpDown className="h-3.5 w-3.5 opacity-40" />;
    return sortOrder === 'asc'
      ? <ChevronUp className="h-3.5 w-3.5 text-emerald" />
      : <ChevronDown className="h-3.5 w-3.5 text-emerald" />;
  };

  const thClass = 'px-4 py-3 text-left text-xs font-semibold uppercase tracking-wider text-[var(--color-text-secondary)]';

  return (
    <div className="overflow-x-auto" role="region" aria-label="Transaction ledger">
      <table className="w-full border-collapse text-sm" aria-label="Transactions">
        <thead>
          <tr className="border-b border-[var(--color-border)]">
            <th className={thClass} scope="col">
              {onSort ? (
                <button
                  onClick={() => onSort('date')}
                  className="inline-flex items-center gap-1 hover:text-[var(--color-text-primary)] transition-colors"
                  aria-label="Sort by date"
                >
                  Date <SortIcon col="date" />
                </button>
              ) : 'Date'}
            </th>
            <th className={thClass} scope="col">Description</th>
            <th className={thClass} scope="col">Category</th>
            <th className={cn(thClass, 'text-right')} scope="col">
              {onSort ? (
                <button
                  onClick={() => onSort('amount')}
                  className="inline-flex items-center gap-1 hover:text-[var(--color-text-primary)] transition-colors ml-auto"
                  aria-label="Sort by amount"
                >
                  Amount <SortIcon col="amount" />
                </button>
              ) : 'Amount'}
            </th>
            {(onEdit || onDelete || onView) && (
              <th className={cn(thClass, 'text-right')} scope="col">Actions</th>
            )}          </tr>
        </thead>
        <tbody>
          {transactions.map((tx, i) => {
            const num = parseFloat(tx.amount);
            const isIncome = tx.category.type === 'INCOME';
            return (
              <tr
                key={tx._id}
                className={cn(
                  'border-b border-[var(--color-border)] transition-colors',
                  'hover:bg-[var(--color-border)]/30',
                  i % 2 === 0 ? '' : 'bg-[var(--color-surface-raised)]/40'
                )}
              >
                <td className="px-4 py-3 text-[var(--color-text-secondary)] tabular whitespace-nowrap text-xs">
                  {formatDate(tx.date)}
                </td>
                <td className="px-4 py-3 text-[var(--color-text-primary)] max-w-xs">
                  <span className="block truncate" title={tx.description}>{tx.description}</span>
                  {tx.recurring && (
                    <span className="text-xs text-gold">↻ recurring</span>
                  )}
                  {tx.isAnomaly && (
                    <span className="text-xs text-rust ml-1" aria-label="Anomalous transaction">⚠ anomaly</span>
                  )}
                </td>
                <td className="px-4 py-3">
                  <span
                    className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-medium"
                    style={{
                      backgroundColor: (tx.category.color || '#5B6472') + '20',
                      color: tx.category.color || '#5B6472',
                    }}
                  >
                    {tx.category.icon && <span aria-hidden>{tx.category.icon}</span>}
                    {tx.category.name}
                  </span>
                </td>
                <td className="px-4 py-3 text-right tabular font-medium whitespace-nowrap">
                  <span className={isIncome ? 'text-emerald' : 'text-rust'}>
                    {isIncome ? '+' : '−'}{format(num)}
                  </span>
                </td>
                {(onEdit || onDelete || onView) && (
                  <td className="px-4 py-3 text-right">
                    <div className="inline-flex items-center gap-1">
                      {/* Invoice indicator */}
                      {(tx as Transaction & { invoice?: unknown }).invoice && (
                        <span title="Invoice linked" className="text-emerald">
                          <Mail className="h-3.5 w-3.5" aria-label="Invoice linked" />
                        </span>
                      )}
                      {onView && (
                        <button
                          onClick={() => onView(tx)}
                          className="p-1.5 rounded text-[var(--color-text-secondary)] hover:text-[var(--color-text-primary)] hover:bg-[var(--color-border)] transition-colors"
                          aria-label={`View details for ${tx.description}`}
                        >
                          <Eye className="h-3.5 w-3.5" />
                        </button>
                      )}
                      {onEdit && (
                        <button
                          onClick={() => onEdit(tx)}
                          className="p-1.5 rounded text-[var(--color-text-secondary)] hover:text-[var(--color-text-primary)] hover:bg-[var(--color-border)] transition-colors"
                          aria-label={`Edit ${tx.description}`}
                        >
                          <Pencil className="h-3.5 w-3.5" />
                        </button>
                      )}
                      {onDelete && (
                        <button
                          onClick={() => onDelete(tx)}
                          className="p-1.5 rounded text-[var(--color-text-secondary)] hover:text-rust hover:bg-rust/10 transition-colors"
                          aria-label={`Delete ${tx.description}`}
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      )}
                    </div>
                  </td>
                )}
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}

interface PaginationProps {
  page: number;
  pages: number;
  total: number;
  limit: number;
  onPage: (p: number) => void;
}

export function Pagination({ page, pages, total, limit, onPage }: PaginationProps) {
  const from = (page - 1) * limit + 1;
  const to = Math.min(page * limit, total);

  return (
    <div className="flex items-center justify-between px-4 py-3 border-t border-[var(--color-border)]">
      <p className="text-xs text-[var(--color-text-secondary)] tabular">
        Showing {from}–{to} of {total}
      </p>
      <div className="flex items-center gap-1" role="navigation" aria-label="Pagination">
        <button
          onClick={() => onPage(page - 1)}
          disabled={page <= 1}
          className="px-2.5 py-1 text-xs rounded border border-[var(--color-border)] disabled:opacity-40 hover:bg-[var(--color-border)] transition-colors"
          aria-label="Previous page"
        >
          ←
        </button>
        {Array.from({ length: Math.min(pages, 7) }, (_, i) => {
          const p = i + 1;
          return (
            <button
              key={p}
              onClick={() => onPage(p)}
              className={cn(
                'px-2.5 py-1 text-xs rounded border transition-colors',
                p === page
                  ? 'bg-emerald text-white border-emerald'
                  : 'border-[var(--color-border)] hover:bg-[var(--color-border)]'
              )}
              aria-current={p === page ? 'page' : undefined}
              aria-label={`Page ${p}`}
            >
              {p}
            </button>
          );
        })}
        <button
          onClick={() => onPage(page + 1)}
          disabled={page >= pages}
          className="px-2.5 py-1 text-xs rounded border border-[var(--color-border)] disabled:opacity-40 hover:bg-[var(--color-border)] transition-colors"
          aria-label="Next page"
        >
          →
        </button>
      </div>
    </div>
  );
}
