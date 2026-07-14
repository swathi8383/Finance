import { useEffect } from 'react';
import { useForm, type SubmitHandler } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Input, Select } from '@/components/ui/Input';
import { Button } from '@/components/ui/Button';
import type { Goal } from '@/hooks/useGoals';

const schema = z.object({
  name: z.string().min(1, 'Goal name is required'),
  description: z.string().optional(),
  targetAmount: z.string().regex(/^\d+(\.\d{1,2})?$/, 'Enter a valid amount'),
  currentAmount: z.string().regex(/^\d+(\.\d{1,2})?$/, 'Enter a valid amount'),
  targetDate: z.string().min(1, 'Target date is required'),
  category: z.enum(['SAVINGS', 'DEBT_PAYOFF', 'INVESTMENT', 'PURCHASE', 'EMERGENCY_FUND', 'OTHER']),
});

export type GoalFormValues = z.infer<typeof schema>;

interface GoalFormProps {
  defaultValues?: Partial<Goal>;
  onSubmit: (data: GoalFormValues) => Promise<void>;
  onCancel: () => void;
  isLoading?: boolean;
}

export function GoalForm({ defaultValues, onSubmit, onCancel, isLoading }: GoalFormProps) {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const { register, handleSubmit, formState: { errors }, reset } = (useForm as any)({
    resolver: zodResolver(schema),
    defaultValues: {
      name: defaultValues?.name ?? '',
      description: defaultValues?.description ?? '',
      targetAmount: defaultValues?.targetAmount ?? '',
      currentAmount: defaultValues?.currentAmount ?? '0',
      targetDate: defaultValues?.targetDate ? new Date(defaultValues.targetDate).toISOString().split('T')[0] : '',
      category: (defaultValues?.category as GoalFormValues['category']) ?? 'SAVINGS',
    },
  });

  useEffect(() => {
    if (defaultValues) reset({
      name: defaultValues.name ?? '',
      description: defaultValues.description ?? '',
      targetAmount: defaultValues.targetAmount ?? '',
      currentAmount: defaultValues.currentAmount ?? '0',
      targetDate: defaultValues.targetDate ? new Date(defaultValues.targetDate).toISOString().split('T')[0] : '',
      category: (defaultValues.category as GoalFormValues['category']) ?? 'SAVINGS',
    });
  }, [defaultValues, reset]);

  const submitHandler: SubmitHandler<GoalFormValues> = async (data) => {
    await onSubmit(data);
  };

  return (
    <form onSubmit={handleSubmit(submitHandler)} noValidate className="flex flex-col gap-4">
      <Input label="Goal name" placeholder="e.g. Emergency Fund"
        error={errors.name?.message} {...register('name')} />
      <Input label="Description (optional)" placeholder="What is this goal for?"
        {...register('description')} />
      <Select label="Category" error={errors.category?.message} {...register('category')}>
        <option value="SAVINGS">Savings</option>
        <option value="EMERGENCY_FUND">Emergency Fund</option>
        <option value="DEBT_PAYOFF">Debt Payoff</option>
        <option value="INVESTMENT">Investment</option>
        <option value="PURCHASE">Purchase</option>
        <option value="OTHER">Other</option>
      </Select>
      <div className="grid grid-cols-2 gap-3">
        <Input label="Target amount (₹)" type="text" inputMode="decimal" placeholder="10000.00"
          error={errors.targetAmount?.message} {...register('targetAmount')} className="tabular" />
        <Input label="Current amount (₹)" type="text" inputMode="decimal" placeholder="0.00"
          error={errors.currentAmount?.message} {...register('currentAmount')} className="tabular" />
      </div>
      <Input label="Target date" type="date"
        error={errors.targetDate?.message} {...register('targetDate')} />
      <div className="flex justify-end gap-2 pt-2 border-t border-[var(--color-border)]">
        <Button type="button" variant="secondary" onClick={onCancel}>Cancel</Button>
        <Button type="submit" isLoading={isLoading}>
          {defaultValues?._id ? 'Save changes' : 'Create goal'}
        </Button>
      </div>
    </form>
  );
}
