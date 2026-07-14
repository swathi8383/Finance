import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { api } from '@/lib/api';

export interface Budget {
  _id: string;
  userId: string;
  categoryId: string;
  categoryName: string;
  monthlyLimit: string;
  month: number;
  year: number;
}

export function useBudgets(month?: number, year?: number) {
  return useQuery<Budget[]>({
    queryKey: ['budgets', month, year],
    queryFn: async () => {
      const res = await api.get('/api/budgets', { params: { month, year } });
      return res.data.data;
    },
  });
}

export function useCreateBudget() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (data: Omit<Budget, '_id' | 'userId'>) =>
      api.post('/api/budgets', data).then((r) => r.data.data),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['budgets'] });
      qc.invalidateQueries({ queryKey: ['analytics', 'budget-status'] });
    },
  });
}

export function useDeleteBudget() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => api.delete(`/api/budgets/${id}`),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['budgets'] });
      qc.invalidateQueries({ queryKey: ['analytics', 'budget-status'] });
    },
  });
}
