import { useState } from 'react';
import { Plus, Target, Pencil, Trash2, CheckCircle2 } from 'lucide-react';
import { Card } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { Modal } from '@/components/ui/Modal';
import { EmptyState } from '@/components/ui/EmptyState';
import { Skeleton } from '@/components/ui/Skeleton';
import { GoalForm, type GoalFormValues } from '@/components/forms/GoalForm';
import { useGoals, useCreateGoal, useUpdateGoal, useDeleteGoal, type Goal } from '@/hooks/useGoals';
import { useToast } from '@/contexts/ToastContext';
import { getApiError } from '@/lib/api';
import { cn } from '@/lib/cn';
import { useCurrency } from '@/hooks/useCurrency';

const CATEGORY_LABELS: Record<string, string> = {
  SAVINGS: '💰 Savings',
  EMERGENCY_FUND: '🛡️ Emergency Fund',
  DEBT_PAYOFF: '💳 Debt Payoff',
  INVESTMENT: '📈 Investment',
  PURCHASE: '🛍️ Purchase',
  OTHER: '🎯 Other',
};

function GoalCard({ goal, onEdit, onDelete }: { goal: Goal; onEdit: () => void; onDelete: () => void }) {
  const { format } = useCurrency();
  const target = parseFloat(goal.targetAmount);
  const current = parseFloat(goal.currentAmount);
  const pct = target > 0 ? Math.min((current / target) * 100, 100) : 0;
  const daysLeft = Math.ceil((new Date(goal.targetDate).getTime() - Date.now()) / 86400000);

  return (
    <Card className="flex flex-col gap-4">
      <div className="flex items-start justify-between gap-3">
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2">
            <h3 className="text-sm font-semibold text-[var(--color-text-primary)] truncate">{goal.name}</h3>
            {goal.isCompleted && (
              <CheckCircle2 className="h-4 w-4 text-emerald shrink-0" aria-label="Completed" />
            )}
          </div>
          {goal.description && (
            <p className="text-xs text-[var(--color-text-secondary)] mt-0.5 truncate">{goal.description}</p>
          )}
          <span className="inline-block text-xs text-[var(--color-text-secondary)] mt-1">
            {CATEGORY_LABELS[goal.category] ?? goal.category}
          </span>
        </div>
        <div className="flex gap-1 shrink-0">
          <button onClick={onEdit} className="p-1.5 rounded text-[var(--color-text-secondary)] hover:text-[var(--color-text-primary)] hover:bg-[var(--color-border)] transition-colors" aria-label={`Edit ${goal.name}`}>
            <Pencil className="h-3.5 w-3.5" />
          </button>
          <button onClick={onDelete} className="p-1.5 rounded text-[var(--color-text-secondary)] hover:text-rust hover:bg-rust/10 transition-colors" aria-label={`Delete ${goal.name}`}>
            <Trash2 className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>

      {/* Progress */}
      <div>
        <div className="flex items-end justify-between mb-1.5 gap-2">
          <span className="text-2xl font-display font-bold tabular text-[var(--color-text-primary)]">
            {format(current)}
          </span>
          <span className="text-xs text-[var(--color-text-secondary)] tabular">
            of {format(target)}
          </span>
        </div>
        <div
          className="h-2.5 w-full rounded-full bg-[var(--color-border)] overflow-hidden"
          role="progressbar"
          aria-valuenow={pct}
          aria-valuemin={0}
          aria-valuemax={100}
          aria-label={`${goal.name} progress: ${pct.toFixed(0)}%`}
        >
          <div
            className={cn('h-full rounded-full transition-all duration-700', goal.isCompleted ? 'bg-emerald' : 'bg-gold')}
            style={{ width: `${pct}%` }}
          />
        </div>
        <div className="flex items-center justify-between mt-1.5">
          <span className={cn('text-xs font-semibold', goal.isCompleted ? 'text-emerald' : 'text-gold')}>
            {pct.toFixed(0)}% complete
          </span>
          <span className="text-xs text-[var(--color-text-secondary)]">
            {goal.isCompleted
              ? '🎉 Goal reached!'
              : daysLeft > 0
              ? `${daysLeft} days left`
              : 'Past due'}
          </span>
        </div>
      </div>
    </Card>
  );
}

export function GoalsPage() {
  const { success, error: toastError } = useToast();
  const { data: goals = [], isLoading } = useGoals();
  const createMutation = useCreateGoal();
  const updateMutation = useUpdateGoal();
  const deleteMutation = useDeleteGoal();

  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<Goal | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<Goal | null>(null);

  const handleCreate = async (values: GoalFormValues) => {
    try {
      await createMutation.mutateAsync(values);
      setModalOpen(false);
      success('Goal created');
    } catch (err) {
      toastError('Failed to create goal', getApiError(err).message);
    }
  };

  const handleUpdate = async (values: GoalFormValues) => {
    if (!editing) return;
    try {
      await updateMutation.mutateAsync({ id: editing._id, ...values });
      setEditing(null);
      success('Goal updated');
    } catch (err) {
      toastError('Failed to update goal', getApiError(err).message);
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    try {
      await deleteMutation.mutateAsync(deleteTarget._id);
      setDeleteTarget(null);
      success('Goal deleted');
    } catch (err) {
      toastError('Failed to delete goal', getApiError(err).message);
    }
  };

  const active = goals.filter((g) => !g.isCompleted);
  const completed = goals.filter((g) => g.isCompleted);

  return (
    <div className="p-6 max-w-7xl mx-auto">
      <div className="flex items-center justify-between mb-6 flex-wrap gap-4">
        <div>
          <h1 className="text-2xl font-display font-bold text-[var(--color-text-primary)]">Goals</h1>
          <p className="text-sm text-[var(--color-text-secondary)] mt-0.5">Track progress toward your financial milestones</p>
        </div>
        <Button leftIcon={<Plus className="h-4 w-4" />} onClick={() => { setEditing(null); setModalOpen(true); }}>
          New goal
        </Button>
      </div>

      {isLoading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {Array.from({ length: 3 }).map((_, i) => (
            <div key={i} className="rounded-[var(--radius-card)] bg-[var(--color-surface-raised)] border border-[var(--color-border)] p-5">
              <Skeleton className="h-4 w-32 mb-3" />
              <Skeleton className="h-8 w-48 mb-3" />
              <Skeleton className="h-2.5 w-full rounded-full" />
            </div>
          ))}
        </div>
      ) : goals.length === 0 ? (
        <EmptyState
          icon={<Target className="h-6 w-6" />}
          title="No goals yet"
          description="Create your first financial goal — emergency fund, vacation, debt payoff, or anything else worth working toward."
          action={
            <Button size="sm" leftIcon={<Plus className="h-4 w-4" />} onClick={() => setModalOpen(true)}>
              Create first goal
            </Button>
          }
        />
      ) : (
        <div className="flex flex-col gap-6">
          {active.length > 0 && (
            <div>
              <h2 className="text-xs font-semibold uppercase tracking-wider text-[var(--color-text-secondary)] mb-3">
                In Progress — {active.length}
              </h2>
              <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
                {active.map((g) => (
                  <GoalCard key={g._id} goal={g}
                    onEdit={() => { setEditing(g); setModalOpen(true); }}
                    onDelete={() => setDeleteTarget(g)} />
                ))}
              </div>
            </div>
          )}

          {completed.length > 0 && (
            <div>
              <h2 className="text-xs font-semibold uppercase tracking-wider text-[var(--color-text-secondary)] mb-3">
                Completed — {completed.length}
              </h2>
              <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4 opacity-75">
                {completed.map((g) => (
                  <GoalCard key={g._id} goal={g}
                    onEdit={() => { setEditing(g); setModalOpen(true); }}
                    onDelete={() => setDeleteTarget(g)} />
                ))}
              </div>
            </div>
          )}
        </div>
      )}

      <Modal isOpen={modalOpen} onClose={() => { setModalOpen(false); setEditing(null); }}
        title={editing ? 'Edit goal' : 'New goal'}>
        <GoalForm
          defaultValues={editing ?? undefined}
          onSubmit={editing ? handleUpdate : handleCreate}
          onCancel={() => { setModalOpen(false); setEditing(null); }}
          isLoading={createMutation.isPending || updateMutation.isPending}
        />
      </Modal>

      <Modal isOpen={!!deleteTarget} onClose={() => setDeleteTarget(null)} title="Delete goal" size="sm">
        <p className="text-sm text-[var(--color-text-secondary)] mb-5">
          Delete <strong className="text-[var(--color-text-primary)]">"{deleteTarget?.name}"</strong>? This cannot be undone.
        </p>
        <div className="flex justify-end gap-2">
          <Button variant="secondary" onClick={() => setDeleteTarget(null)}>Cancel</Button>
          <Button variant="danger" onClick={handleDelete} isLoading={deleteMutation.isPending}>Delete</Button>
        </div>
      </Modal>
    </div>
  );
}
