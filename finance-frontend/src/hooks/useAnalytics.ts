import { useQuery } from '@tanstack/react-query';
import { api } from '@/lib/api';

export interface MonthlySummary {
  year: number;
  month: number;
  income: number;
  expense: number;
  net: number;
}

export interface CategoryBreakdown {
  categoryId: string;
  name: string;
  color: string;
  icon: string;
  total: number;
  count: number;
  percentage: number;
}

export interface NetWorthPoint {
  year: number;
  month: number;
  netWorth: number;
}

export interface BudgetStatus {
  budgetId: string;
  categoryId: string;
  categoryName: string;
  monthlyLimit: number;
  actual: number;
  remaining: number;
  percentage: number;
  status: 'OK' | 'WARNING' | 'OVER';
}

export interface SankeyData {
  nodes: { id: string; color?: string }[];
  links: { source: string; target: string; value: number }[];
  totalIncome: number;
  totalExpense: number;
  savings: number;
}

export interface ForecastData {
  historical: { period: string; income: number; expense: number }[];
  forecasts: { year: number; month: number; projectedIncome: number; projectedExpense: number; projectedNet: number }[];
}

export function useAnalyticsSummary(from?: string, to?: string) {
  return useQuery<MonthlySummary[]>({
    queryKey: ['analytics', 'summary', from, to],
    queryFn: async () => {
      const res = await api.get('/api/analytics/summary', { params: { from, to } });
      return res.data.data;
    },
  });
}

export function useCategoryBreakdown(from?: string, to?: string, type = 'EXPENSE') {
  return useQuery<{ data: CategoryBreakdown[]; grandTotal: number }>({
    queryKey: ['analytics', 'category-breakdown', from, to, type],
    queryFn: async () => {
      const res = await api.get('/api/analytics/category-breakdown', { params: { from, to, type } });
      return res.data.data;
    },
  });
}

export function useNetWorth(months = 12) {
  return useQuery<NetWorthPoint[]>({
    queryKey: ['analytics', 'net-worth', months],
    queryFn: async () => {
      const res = await api.get('/api/analytics/net-worth', { params: { months } });
      return res.data.data;
    },
  });
}

export function useBudgetStatus(month?: number, year?: number) {
  return useQuery<{ month: number; year: number; budgets: BudgetStatus[] }>({
    queryKey: ['analytics', 'budget-status', month, year],
    queryFn: async () => {
      const res = await api.get('/api/analytics/budget-status', { params: { month, year } });
      return res.data.data;
    },
  });
}

export function useCashFlowSankey(from?: string, to?: string) {
  return useQuery<SankeyData>({
    queryKey: ['analytics', 'sankey', from, to],
    queryFn: async () => {
      const res = await api.get('/api/analytics/cash-flow-sankey', { params: { from, to } });
      return res.data.data;
    },
  });
}

export function useForecast(months = 3) {
  return useQuery<ForecastData>({
    queryKey: ['analytics', 'forecast', months],
    queryFn: async () => {
      const res = await api.get('/api/analytics/forecast', { params: { months } });
      return res.data.data;
    },
  });
}

export function useSpendingTrend(months = 6) {
  return useQuery({
    queryKey: ['analytics', 'spending-trend', months],
    queryFn: async () => {
      const res = await api.get('/api/analytics/spending-trend', { params: { months } });
      return res.data.data;
    },
  });
}
