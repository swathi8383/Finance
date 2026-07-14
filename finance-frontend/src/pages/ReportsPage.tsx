import { useState } from 'react';
import { FileDown, BarChart2, TrendingUp, TrendingDown } from 'lucide-react';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer, LineChart, Line } from 'recharts';
import { Card, ChartCard } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { EmptyState } from '@/components/ui/EmptyState';
import { ChartSkeleton } from '@/components/ui/Skeleton';
import { useAnalyticsSummary, useForecast } from '@/hooks/useAnalytics';
import { api } from '@/lib/api';
import { useToast } from '@/contexts/ToastContext';
import { useCurrency } from '@/hooks/useCurrency';

const MONTHS = ['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];
const ttStyle = { background: 'var(--color-surface-raised)', border: '1px solid var(--color-border)', borderRadius: '8px' };

export function ReportsPage() {
  const now = new Date();
  const [from, setFrom] = useState(new Date(now.getFullYear(), now.getMonth() - 2, 1).toISOString().split('T')[0]);
  const [to, setTo] = useState(new Date(now.getFullYear(), now.getMonth() + 1, 0).toISOString().split('T')[0]);
  const [isDownloading, setIsDownloading] = useState<'pdf' | 'excel' | null>(null);
  const { error: toastError, success } = useToast();
  const { format, symbol } = useCurrency();

  const { data: summary, isLoading: summaryLoading } = useAnalyticsSummary(from, to);
  const { data: forecast, isLoading: forecastLoading } = useForecast(3);

  const fmt = (v: unknown) => [format(Number(v)), ''] as [string, string];

  const chartData = (summary ?? []).map(m => ({
    name: `${MONTHS[m.month - 1]} '${String(m.year).slice(2)}`,
    Income: m.income,
    Expenses: m.expense,
  }));

  const forecastChartData = [
    ...(summary ?? []).slice(-3).map(m => ({
      name: `${MONTHS[m.month - 1]} '${String(m.year).slice(2)}`,
      Actual: m.income - m.expense,
      Projected: null as number | null,
    })),
    ...(forecast?.forecasts ?? []).map(f => ({
      name: `${MONTHS[f.month - 1]} '${String(f.year).slice(2)}`,
      Actual: null as number | null,
      Projected: f.projectedNet,
    })),
  ];

  const download = async (dlFormat: 'pdf' | 'excel') => {
    setIsDownloading(dlFormat);
    try {
      const res = await api.get(`/api/reports/${dlFormat}`, { params: { from, to }, responseType: 'blob' });
      const url = URL.createObjectURL(res.data as Blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `finance-report-${from}.${dlFormat === 'pdf' ? 'pdf' : 'xlsx'}`;
      a.click();
      URL.revokeObjectURL(url);
      success(`${dlFormat.toUpperCase()} downloaded`);
    } catch {
      toastError('Download failed', 'Could not generate the report. Try again.');
    } finally {
      setIsDownloading(null);
    }
  };

  const totals = (summary ?? []).reduce(
    (acc, m) => ({ income: acc.income + m.income, expense: acc.expense + m.expense }),
    { income: 0, expense: 0 }
  );

  return (
    <div className="p-6 max-w-7xl mx-auto">
      <div className="flex items-center justify-between mb-6 flex-wrap gap-4">
        <div>
          <h1 className="text-2xl font-display font-bold text-[var(--color-text-primary)]">Reports</h1>
          <p className="text-sm text-[var(--color-text-secondary)] mt-0.5">Export and analyse your financial data</p>
        </div>
      </div>

      <Card className="mb-5">
        <div className="flex flex-wrap items-end gap-4">
          <Input label="From" type="date" value={from} onChange={e => setFrom(e.target.value)} />
          <Input label="To" type="date" value={to} onChange={e => setTo(e.target.value)} />
          <div className="flex gap-2 pb-0.5">
            <Button variant="secondary" leftIcon={<FileDown className="h-4 w-4" />}
              isLoading={isDownloading === 'excel'} onClick={() => download('excel')}>Excel</Button>
            <Button leftIcon={<FileDown className="h-4 w-4" />}
              isLoading={isDownloading === 'pdf'} onClick={() => download('pdf')}>PDF</Button>
          </div>
        </div>
      </Card>

      {!summaryLoading && summary && summary.length > 0 && (
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-5">
          {[
            { label: 'Total Income', value: totals.income, color: 'text-emerald', icon: <TrendingUp className="h-4 w-4" /> },
            { label: 'Total Expenses', value: totals.expense, color: 'text-rust', icon: <TrendingDown className="h-4 w-4" /> },
            { label: 'Net Cash Flow', value: totals.income - totals.expense, color: totals.income - totals.expense >= 0 ? 'text-emerald' : 'text-rust', icon: <BarChart2 className="h-4 w-4" /> },
          ].map(({ label, value, color, icon }) => (
            <Card key={label}>
              <div className="flex items-center gap-2 mb-1">
                <span className={color}>{icon}</span>
                <span className="text-xs font-medium text-[var(--color-text-secondary)] uppercase tracking-wide">{label}</span>
              </div>
              <p className={`text-2xl font-display font-bold tabular ${color}`}>
                {value < 0 ? '-' : ''}{format(Math.abs(value))}
              </p>
            </Card>
          ))}
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        <ChartCard title="Income vs Expenses" subtitle={`${from} to ${to}`}>
          {summaryLoading ? <ChartSkeleton /> : chartData.length > 0 ? (
            <ResponsiveContainer width="100%" height={260}>
              <BarChart data={chartData} margin={{ top: 5, right: 5, bottom: 5, left: 0 }} barCategoryGap="30%">
                <CartesianGrid strokeDasharray="3 3" stroke="var(--color-border)" />
                <XAxis dataKey="name" tick={{ fontSize: 11, fontFamily: 'IBM Plex Mono', fill: 'var(--color-text-secondary)' }} />
                <YAxis tick={{ fontSize: 11, fontFamily: 'IBM Plex Mono', fill: 'var(--color-text-secondary)' }} tickFormatter={v => `${symbol}${(Number(v)/1000).toFixed(0)}k`} />
                <Tooltip formatter={fmt} contentStyle={ttStyle} />
                <Legend />
                <Bar dataKey="Income" fill="#1F6F54" radius={[3, 3, 0, 0]} />
                <Bar dataKey="Expenses" fill="#B0413E" radius={[3, 3, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          ) : <EmptyState title="No data for this range" description="Adjust the date range to see your data." />}
        </ChartCard>

        <ChartCard title="3-Month Forecast" subtitle="Based on 12-month moving average">
          {forecastLoading ? <ChartSkeleton /> : forecastChartData.length > 0 ? (
            <ResponsiveContainer width="100%" height={260}>
              <LineChart data={forecastChartData} margin={{ top: 5, right: 5, bottom: 5, left: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="var(--color-border)" />
                <XAxis dataKey="name" tick={{ fontSize: 11, fontFamily: 'IBM Plex Mono', fill: 'var(--color-text-secondary)' }} />
                <YAxis tick={{ fontSize: 11, fontFamily: 'IBM Plex Mono', fill: 'var(--color-text-secondary)' }} tickFormatter={v => `${symbol}${(Number(v)/1000).toFixed(0)}k`} />
                <Tooltip formatter={(v: unknown) => v != null ? [format(Number(v)), ''] as [string,string] : ['—', ''] as [string,string]} contentStyle={ttStyle} />
                <Legend />
                <Line type="monotone" dataKey="Actual" stroke="#1F6F54" strokeWidth={2} dot={{ r: 3 }} connectNulls />
                <Line type="monotone" dataKey="Projected" stroke="#C9A24B" strokeWidth={2} strokeDasharray="5 5" dot={{ r: 3 }} connectNulls />
              </LineChart>
            </ResponsiveContainer>
          ) : <EmptyState title="Not enough data to forecast" description="Add at least a few months of transactions to see projections." />}
        </ChartCard>
      </div>
    </div>
  );
}
