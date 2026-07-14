import { useEffect } from 'react';
import { useForm, type SubmitHandler } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Input, Select } from '@/components/ui/Input';
import { Button } from '@/components/ui/Button';
import type { Account } from '@/hooks/useAccounts';

const schema = z.object({
  name: z.string().min(1, 'Account name is required'),
  type: z.enum(['CHECKING', 'SAVINGS', 'CREDIT', 'INVESTMENT']),
  currency: z.string().length(3, 'Must be a 3-letter currency code'),
  openingBalance: z.string().regex(/^-?\d+(\.\d{1,2})?$/, 'Enter a valid amount'),
});

export type AccountFormValues = z.infer<typeof schema>;

interface AccountFormProps {
  defaultValues?: Partial<Account>;
  onSubmit: (data: AccountFormValues) => Promise<void>;
  onCancel: () => void;
  isLoading?: boolean;
}

export function AccountForm({ defaultValues, onSubmit, onCancel, isLoading }: AccountFormProps) {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const { register, handleSubmit, formState: { errors }, reset } = (useForm as any)({
    resolver: zodResolver(schema),
    defaultValues: {
      name: defaultValues?.name ?? '',
      type: defaultValues?.type ?? 'CHECKING',
      currency: defaultValues?.currency ?? 'INR',
      openingBalance: defaultValues?.openingBalance ?? '0',
    },
  });

  useEffect(() => {
    if (defaultValues) reset({
      name: defaultValues.name ?? '',
      type: defaultValues.type ?? 'CHECKING',
      currency: defaultValues.currency ?? 'USD',
      openingBalance: defaultValues.openingBalance ?? '0',
    });
  }, [defaultValues, reset]);

  const submitHandler: SubmitHandler<AccountFormValues> = async (data) => {
    await onSubmit(data);
  };

  return (
    <form onSubmit={handleSubmit(submitHandler)} noValidate className="flex flex-col gap-4">
      <Input label="Account name" placeholder="e.g. Main Checking"
        error={errors.name?.message} {...register('name')} />
      <div className="grid grid-cols-2 gap-3">
        <Select label="Type" error={errors.type?.message} {...register('type')}>
          <option value="CHECKING">Checking</option>
          <option value="SAVINGS">Savings</option>
          <option value="CREDIT">Credit Card</option>
          <option value="INVESTMENT">Investment</option>
        </Select>
        <Input label="Currency" placeholder="INR" maxLength={3}
          error={errors.currency?.message} {...register('currency')} className="uppercase" />
      </div>
      <Input label="Opening balance (₹)" type="text" inputMode="decimal" placeholder="0.00"
        error={errors.openingBalance?.message} {...register('openingBalance')} className="tabular" />
      <div className="flex justify-end gap-2 pt-2 border-t border-[var(--color-border)]">
        <Button type="button" variant="secondary" onClick={onCancel}>Cancel</Button>
        <Button type="submit" isLoading={isLoading}>
          {defaultValues?._id ? 'Save changes' : 'Add account'}
        </Button>
      </div>
    </form>
  );
}
