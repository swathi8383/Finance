import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { api } from '@/lib/api';

export interface Transaction {
  _id: string;
  accountId: string;
  userId: string;
  date: string;
  description: string;
  amount: string;
  category: { categoryId: string; name: string; type: 'INCOME' | 'EXPENSE'; color?: string; icon?: string };
  recurring: boolean;
  recurringPattern?: string;
  notes?: string;
  tags?: string[];
  isAnomaly?: boolean;
  createdAt: string;
  invoice?: {
    emailMessageId: string;
    fromAddress: string;
    fromName?: string;
    subject: string;
    receivedAt: string;
    merchantName?: string;
    invoiceNumber?: string;
    invoiceDate?: string;
    invoiceAmount?: string;
    currency?: string;
    lineItems?: { description: string; amount: string }[];
    rawTextSnippet?: string;
    linkedAt?: string;
  };
}

export interface TransactionFilters {
  from?: string;
  to?: string;
  accountId?: string;
  categoryId?: string;
  type?: 'INCOME' | 'EXPENSE';
  search?: string;
  page?: number;
  limit?: number;
  sortBy?: string;
  sortOrder?: 'asc' | 'desc';
}

interface TransactionPage {
  transactions: Transaction[];
  pagination: { page: number; limit: number; total: number; pages: number };
}

export function useTransactions(filters: TransactionFilters = {}) {
  return useQuery<TransactionPage>({
    queryKey: ['transactions', filters],
    queryFn: async () => {
      const res = await api.get('/api/transactions', { params: filters });
      return res.data.data;
    },
  });
}

export function useCreateTransaction() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (data: Omit<Transaction, '_id' | 'userId' | 'createdAt' | 'category'> & { categoryId?: string }) =>
      api.post('/api/transactions', data).then((r) => r.data.data),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['transactions'] });
      qc.invalidateQueries({ queryKey: ['analytics'] });
    },
  });
}

export function useUpdateTransaction() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, ...data }: { id: string } & Record<string, unknown>) =>
      api.put(`/api/transactions/${id}`, data).then((r) => r.data.data),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['transactions'] });
      qc.invalidateQueries({ queryKey: ['analytics'] });
    },
  });
}

export function useDeleteTransaction() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => api.delete(`/api/transactions/${id}`),
    onMutate: async (id) => {
      // Optimistic update
      await qc.cancelQueries({ queryKey: ['transactions'] });
      const previous = qc.getQueriesData({ queryKey: ['transactions'] });
      qc.setQueriesData({ queryKey: ['transactions'] }, (old: TransactionPage | undefined) => {
        if (!old) return old;
        return {
          ...old,
          transactions: old.transactions.filter((t) => t._id !== id),
          pagination: { ...old.pagination, total: old.pagination.total - 1 },
        };
      });
      return { previous };
    },
    onError: (_err, _id, ctx) => {
      if (ctx?.previous) {
        ctx.previous.forEach(([key, val]) => qc.setQueryData(key, val));
      }
    },
    onSettled: () => {
      qc.invalidateQueries({ queryKey: ['transactions'] });
      qc.invalidateQueries({ queryKey: ['analytics'] });
    },
  });
}
