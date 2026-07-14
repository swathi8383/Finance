import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { api } from '@/lib/api';

export interface Category {
  _id: string;
  name: string;
  type: 'INCOME' | 'EXPENSE';
  icon: string;
  color: string;
  isDefault: boolean;
}

const QUERY_KEY = ['categories'];

export function useCategories() {
  return useQuery<Category[]>({
    queryKey: QUERY_KEY,
    queryFn: async () => {
      const res = await api.get('/api/categories');
      return res.data.data;
    },
  });
}

export function useCreateCategory() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (data: Omit<Category, '_id' | 'isDefault'>) =>
      api.post('/api/categories', data).then((r) => r.data.data),
    onSuccess: () => qc.invalidateQueries({ queryKey: QUERY_KEY }),
  });
}
