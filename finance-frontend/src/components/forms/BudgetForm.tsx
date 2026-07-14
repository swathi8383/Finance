import { useForm, type SubmitHandler } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Input, Select } from '@/components/ui/Input';
import { Button } from '@/components/ui/Button';
import { useCategories } from '@/hooks/useCategories';

const schema = z.object({
  categoryId: z.string().min(1, 'Category is required'),
  categoryName: z.string().optional(),
  monthlyLimit: z.string().regex(/^\d+(\.\d{1,2})?$/, 'Enter a valid amount'),
  month: z.number().int().min(1).max(12),
  year: z.number().int().min(2000),
});

export type BudgetFormValues = {
  categoryId: string;
  categoryName: string;
  monthlyLimit: string;
  month: number;
  year: number;
};

interface BudgetFormProps {
  defaultMonth: number;
  defaultYear: number;
  onSubmit: (data: BudgetFormValues) => Promise<void>;
  onCancel: () => void;
  isLoading?: boolean;
}

export function BudgetForm({ defaultMonth, defaultYear, onSubmit, onCancel, isLoading }: BudgetFormProps) {
  const { data: categories = [] } = useCategories();
  const expenseCategories = categories.filter(c => c.type === 'EXPENSE');

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const { register, handleSubmit, formState: { errors }, watch } = (useForm as any)({
    resolver: zodResolver(schema),
    defaultValues: { categoryId: '', categoryName: '', monthlyLimit: '', month: defaultMonth, year: defaultYear },
  });

  const selectedCatId = watch('categoryId');
  const selectedCat = categories.find(c => c._id === selectedCatId);

  const submitHandler: SubmitHandler<BudgetFormValues> = async (data) => {
    await onSubmit({ ...data, categoryName: selectedCat?.name ?? data.categoryId });
  };

  return (
    <form onSubmit={handleSubmit(submitHandler)} noValidate className="flex flex-col gap-4">
      <Select label="Category" error={errors.categoryId?.message} {...register('categoryId')}>
        <option value="">Select expense category…</option>
        {expenseCategories.map(c => (
          <option key={c._id} value={c._id}>{c.icon} {c.name}</option>
        ))}
      </Select>
      <Input label="Monthly limit (₹)" type="text" inputMode="decimal" placeholder="500.00"
        error={errors.monthlyLimit?.message} {...register('monthlyLimit')} className="tabular" />
      <div className="grid grid-cols-2 gap-3">
        <Select label="Month" error={errors.month?.message}
          {...register('month', { valueAsNumber: true })}>
          {Array.from({ length: 12 }, (_, i) => (
            <option key={i + 1} value={i + 1}>
              {new Date(2000, i).toLocaleString('default', { month: 'long' })}
            </option>
          ))}
        </Select>
        <Input label="Year" type="number" error={errors.year?.message}
          {...register('year', { valueAsNumber: true })} />
      </div>
      <div className="flex justify-end gap-2 pt-2 border-t border-[var(--color-border)]">
        <Button type="button" variant="secondary" onClick={onCancel}>Cancel</Button>
        <Button type="submit" isLoading={isLoading}>Set budget</Button>
      </div>
    </form>
  );
}
