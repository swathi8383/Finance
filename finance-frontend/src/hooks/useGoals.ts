import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { api } from '@/lib/api';

export interface Goal {
  _id: string;
  userId: string;
  name: string;
  description?: string;
  targetAmount: string;
  currentAmount: string;
  targetDate: string;
  category: string;
  isCompleted: boolean;
}

const QUERY_KEY = ['goals'];

export function useGoals() {
  return useQuery<Goal[]>({
    queryKey: QUERY_KEY,
    queryFn: async () => {
      const res = await api.get('/api/goals');
      return res.data.data;
    },
  });
}

export function useCreateGoal() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (data: Omit<Goal, '_id' | 'userId' | 'isCompleted'>) =>
      api.post('/api/goals', data).then((r) => r.data.data),
    onSuccess: () => qc.invalidateQueries({ queryKey: QUERY_KEY }),
  });
}

export function useUpdateGoal() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, ...data }: { id: string } & Partial<Goal>) =>
      api.put(`/api/goals/${id}`, data).then((r) => r.data.data),
    onSuccess: () => qc.invalidateQueries({ queryKey: QUERY_KEY }),
  });
}

export function useDeleteGoal() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => api.delete(`/api/goals/${id}`),
    onSuccess: () => qc.invalidateQueries({ queryKey: QUERY_KEY }),
  });
}
