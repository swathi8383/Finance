import { useState } from 'react';
import { Plus, PiggyBank, Trash2 } from 'lucide-react';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer, Cell } from 'recharts';
import { Card, ChartCard } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { Modal } from '@/components/ui/Modal';
import { EmptyState } from '@/components/ui/EmptyState';
import { ChartSkeleton } from '@/components/ui/Skeleton';
import { BudgetForm, type BudgetFormValues } from '@/components/forms/BudgetForm';
import { useBudgetStatus } from '@/hooks/useAnalytics';
import { useCreateBudget, useDeleteBudget } from '@/hooks/useBudgets';
import { useToast } from '@/contexts/ToastContext';
import { getApiError } from '@/lib/api';
import { cn } from '@/lib/cn';
import { useCurrency } from '@/hooks/useCurrency';

const now = new Date();
const ttStyle = { background: 'var(--color-surface-raised)', border: '1px solid var(--color-border)', borderRadius: '8px' };

interface BudgetProgressBarProps {
  percentage: number;
  status: 'OK' | 'WARNING' | 'OVER';
}

function BudgetProgressBar({ percentage, status }: BudgetProgressBarProps) {
  const color = status === 'OVER' ? 'bg-rust' : status === 'WARNING' ? 'bg-gold' : 'bg-emerald';
  const capped = Math.min(percentage, 100);
  return (
    <div
      className="h-2 w-full rounded-full bg-[var(--color-border)] overflow-hidden"
      role="progressbar"
      aria-valuenow={capped}
      aria-valuemin={0}
      aria-valuemax={100}
      aria-label={`Budget usage: ${percentage.toFixed(0)}%`}
    >
      <div className={cn('h-full rounded-full transition-all duration-500', color)} style={{ width: `${capped}%` }} />
    </div>
  );
}

export function BudgetsPage() {
  const { success, error: toastError } = useToast();
  const { format, symbol } = useCurrency();
  const [month, setMonth] = useState(now.getMonth() + 1);
  const [year, setYear] = useState(now.getFullYear());
  const [modalOpen, setModalOpen] = useState(false);

  const { data: statusData, isLoading } = useBudgetStatus(month, year);
  const createMutation = useCreateBudget();
  const deleteMutation = useDeleteBudget();

  const handleCreate = async (values: BudgetFormValues) => {
    try {
      await createMutation.mutateAsync(values);
      setModalOpen(false);
      success('Budget set');
    } catch (err) {
      toastError('Failed to set budget', getApiError(err).message);
    }
  };

  const handleDelete = async (id: string) => {
    try {
      await deleteMutation.mutateAsync(id);
      success('Budget removed');
    } catch (err) {
      toastError('Failed to remove budget', getApiError(err).message);
    }
  };

  const budgets = statusData?.budgets ?? [];
  const fmt = (v: unknown) => [format(Number(v)), ''] as [string, string];

  const chartData = budgets.map(b => ({
    name: b.categoryName,
    Budget: b.monthlyLimit,
    Spent: b.actual,
    status: b.status,
  }));

  return (
    <div className="p-6 max-w-7xl mx-auto">
      <div className="flex items-center justify-between mb-6 flex-wrap gap-4">
        <div>
          <h1 className="text-2xl font-display font-bold text-[var(--color-text-primary)]">Budgets</h1>
          <p className="text-sm text-[var(--color-text-secondary)] mt-0.5">Budget vs actual spending by category</p>
        </div>
        <div className="flex items-center gap-3">
          <select value={month} onChange={e => setMonth(Number(e.target.value))}
            className="h-9 rounded-md border border-[var(--color-border)] bg-[var(--color-surface)] px-3 text-sm text-[var(--color-text-primary)] focus:outline-none focus:border-emerald"
            aria-label="Select month">
            {Array.from({ length: 12 }, (_, i) => (
              <option key={i + 1} value={i + 1}>{new Date(2000, i).toLocaleString('default', { month: 'long' })}</option>
            ))}
          </select>
          <input type="number" value={year} onChange={e => setYear(Number(e.target.value))}
            className="h-9 w-20 rounded-md border border-[var(--color-border)] bg-[var(--color-surface)] px-3 text-sm text-[var(--color-text-primary)] focus:outline-none focus:border-emerald tabular"
            aria-label="Year" />
          <Button leftIcon={<Plus className="h-4 w-4" />} onClick={() => setModalOpen(true)}>Set budget</Button>
        </div>
      </div>

      {isLoading ? <ChartSkeleton height={320} /> : budgets.length === 0 ? (
        <EmptyState
          icon={<PiggyBank className="h-6 w-6" />}
          title="No budgets set for this period"
          description="Set monthly spending limits by category to track where your money goes."
          action={<Button size="sm" leftIcon={<Plus className="h-4 w-4" />} onClick={() => setModalOpen(true)}>Set your first budget</Button>}
        />
      ) : (
        <div className="flex flex-col gap-5">
          <ChartCard title="Budget vs Actual" subtitle={`${new Date(year, month - 1).toLocaleString('default', { month: 'long' })} ${year}`}>
            <ResponsiveContainer width="100%" height={260}>
              <BarChart data={chartData} margin={{ top: 5, right: 5, bottom: 5, left: 0 }} barCategoryGap="30%">
                <CartesianGrid strokeDasharray="3 3" stroke="var(--color-border)" />
                <XAxis dataKey="name" tick={{ fontSize: 11, fontFamily: 'IBM Plex Mono', fill: 'var(--color-text-secondary)' }} />
                <YAxis tick={{ fontSize: 11, fontFamily: 'IBM Plex Mono', fill: 'var(--color-text-secondary)' }} tickFormatter={v => `${symbol}${v}`} />
                <Tooltip formatter={fmt} contentStyle={ttStyle} />
                <Legend />
                <Bar dataKey="Budget" fill="#1F6F5440" stroke="#1F6F54" strokeWidth={1} radius={[3, 3, 0, 0]} />
                <Bar dataKey="Spent" radius={[3, 3, 0, 0]}>
                  {chartData.map((entry, i) => (
                    <Cell key={i} fill={entry.status === 'OVER' ? '#B0413E' : entry.status === 'WARNING' ? '#C9A24B' : '#1F6F54'} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </ChartCard>

          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
            {budgets.map(b => (
              <Card key={b.budgetId} className="flex flex-col gap-3">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <p className="text-sm font-semibold text-[var(--color-text-primary)]">{b.categoryName}</p>
                    <p className="text-xs text-[var(--color-text-secondary)] tabular mt-0.5">
                      {format(b.actual)} / {format(b.monthlyLimit)}
                    </p>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <span className={cn('text-xs font-semibold px-2 py-0.5 rounded-full',
                      b.status === 'OVER' ? 'bg-rust/10 text-rust' : b.status === 'WARNING' ? 'bg-gold/10 text-gold' : 'bg-emerald/10 text-emerald')}>
                      {b.percentage.toFixed(0)}%
                    </span>
                    <button onClick={() => handleDelete(b.budgetId)}
                      className="p-1 rounded text-[var(--color-text-secondary)] hover:text-rust transition-colors"
                      aria-label={`Remove ${b.categoryName} budget`}>
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
                <BudgetProgressBar percentage={b.percentage} status={b.status} />
                <p className="text-xs text-[var(--color-text-secondary)]">
                  {b.status === 'OVER'
                    ? `Over budget by ${format(b.actual - b.monthlyLimit)}`
                    : `${format(b.remaining)} remaining`}
                </p>
              </Card>
            ))}
          </div>
        </div>
      )}

      <Modal isOpen={modalOpen} onClose={() => setModalOpen(false)} title="Set budget" size="sm">
        <BudgetForm
          defaultMonth={month}
          defaultYear={year}
          onSubmit={handleCreate}
          onCancel={() => setModalOpen(false)}
          isLoading={createMutation.isPending}
        />
      </Modal>
    </div>
  );
}
