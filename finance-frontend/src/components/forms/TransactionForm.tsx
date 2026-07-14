import { useEffect } from 'react';
import { useForm, type SubmitHandler } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Input, Select } from '@/components/ui/Input';
import { Button } from '@/components/ui/Button';
import { useAccounts } from '@/hooks/useAccounts';
import { useCategories } from '@/hooks/useCategories';
import type { Transaction } from '@/hooks/useTransactions';

const schema = z.object({
  accountId: z.string().min(1, 'Account is required'),
  date: z.string().min(1, 'Date is required'),
  description: z.string().min(1, 'Description is required'),
  amount: z.string().regex(/^\d+(\.\d{1,2})?$/, 'Enter a positive amount (e.g. 42.50)'),
  categoryId: z.string().min(1, 'Category is required'),
  recurring: z.boolean(),
  notes: z.string().optional(),
});

export type FormValues = z.infer<typeof schema>;
export type { FormValues as TxFormValues };

/** Values that come from OCR — a subset of FormValues (no Transaction shape) */
export type OcrDefaults = Partial<FormValues>;

interface TransactionFormProps {
  /** Full Transaction (edit mode) OR partial FormValues (OCR pre-fill) */
  defaultValues?: Partial<Transaction> | OcrDefaults;
  onSubmit: (data: FormValues) => Promise<void>;
  onCancel: () => void;
  isLoading?: boolean;
}

/** Narrows the union to a full Transaction object */
function isFullTransaction(v: Partial<Transaction> | OcrDefaults): v is Partial<Transaction> {
  return v != null && ('category' in v || '_id' in v);
}

function buildDefaults(dv?: Partial<Transaction> | OcrDefaults): FormValues {
  if (!dv) {
    return {
      accountId: '',
      date: new Date().toISOString().split('T')[0],
      description: '',
      amount: '',
      categoryId: '',
      recurring: false,
      notes: '',
    };
  }

  if (isFullTransaction(dv)) {
    // Editing an existing Transaction
    return {
      accountId: dv.accountId ?? '',
      date: dv.date ? new Date(dv.date).toISOString().split('T')[0] : new Date().toISOString().split('T')[0],
      description: dv.description ?? '',
      amount: dv.amount ?? '',
      categoryId: dv.category?.categoryId ?? '',
      recurring: dv.recurring ?? false,
      notes: dv.notes ?? '',
    };
  }

  // OCR pre-fill — dv is Partial<FormValues>
  return {
    accountId: dv.accountId ?? '',
    date: dv.date ?? new Date().toISOString().split('T')[0],
    description: dv.description ?? '',
    amount: dv.amount ?? '',
    categoryId: dv.categoryId ?? '',
    recurring: dv.recurring ?? false,
    notes: dv.notes ?? '',
  };
}

export function TransactionForm({ defaultValues, onSubmit, onCancel, isLoading }: TransactionFormProps) {
  const { data: accounts = [] } = useAccounts();
  const { data: categories = [] } = useCategories();

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const { register, handleSubmit, formState: { errors }, reset } = (useForm as any)({
    resolver: zodResolver(schema),
    defaultValues: buildDefaults(defaultValues),
  });

  useEffect(() => {
    reset(buildDefaults(defaultValues));
  }, [defaultValues, reset]);

  const incomeCategories = categories.filter((c: { type: string }) => c.type === 'INCOME');
  const expenseCategories = categories.filter((c: { type: string }) => c.type === 'EXPENSE');

  const submitHandler: SubmitHandler<FormValues> = async (data) => {
    await onSubmit(data);
  };

  const isEditing = defaultValues != null && isFullTransaction(defaultValues) && !!defaultValues._id;

  return (
    <form onSubmit={handleSubmit(submitHandler)} noValidate className="flex flex-col gap-4">
      <Select label="Account" error={errors.accountId?.message} {...register('accountId')}>
        <option value="">Select account…</option>
        {accounts.map((a: { _id: string; name: string; type: string }) => (
          <option key={a._id} value={a._id}>{a.name} ({a.type})</option>
        ))}
      </Select>

      <div className="grid grid-cols-2 gap-3">
        <Input label="Date" type="date" error={errors.date?.message} {...register('date')} />
        <Input
          label="Amount (₹)"
          type="text"
          inputMode="decimal"
          placeholder="0.00"
          error={errors.amount?.message}
          {...register('amount')}
          className="tabular"
        />
      </div>

      <Input
        label="Description"
        placeholder="e.g. Grocery Store"
        error={errors.description?.message}
        {...register('description')}
      />

      <Select label="Category" error={errors.categoryId?.message} {...register('categoryId')}>
        <option value="">Select category…</option>
        {incomeCategories.length > 0 && (
          <optgroup label="Income">
            {incomeCategories.map((c: { _id: string; icon: string; name: string }) => (
              <option key={c._id} value={c._id}>{c.icon} {c.name}</option>
            ))}
          </optgroup>
        )}
        {expenseCategories.length > 0 && (
          <optgroup label="Expense">
            {expenseCategories.map((c: { _id: string; icon: string; name: string }) => (
              <option key={c._id} value={c._id}>{c.icon} {c.name}</option>
            ))}
          </optgroup>
        )}
      </Select>

      <Input
        label="Notes (optional)"
        placeholder="Any additional context…"
        {...register('notes')}
      />

      <label className="flex items-center gap-2 text-sm text-[var(--color-text-primary)] cursor-pointer">
        <input
          type="checkbox"
          {...register('recurring')}
          className="rounded border-[var(--color-border)] text-emerald focus:ring-emerald"
        />
        Mark as recurring
      </label>

      <div className="flex justify-end gap-2 pt-2 border-t border-[var(--color-border)]">
        <Button type="button" variant="secondary" onClick={onCancel}>Cancel</Button>
        <Button type="submit" isLoading={isLoading}>
          {isEditing ? 'Save changes' : 'Add transaction'}
        </Button>
      </div>
    </form>
  );
}
