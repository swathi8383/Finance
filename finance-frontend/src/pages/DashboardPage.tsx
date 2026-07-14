import { useMemo } from 'react';
import {
  AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip,
  ResponsiveContainer, PieChart, Pie, Cell, Legend,
} from 'recharts';
import { TrendingUp, Wallet } from 'lucide-react';
import { Link } from 'react-router-dom';
import { HeroStat } from '@/components/ui/HeroStat';
import { ChartCard, Card } from '@/components/ui/Card';
import { LedgerTable } from '@/components/ui/LedgerTable';
import { EmptyState } from '@/components/ui/EmptyState';
import { HeroStatSkeleton, ChartSkeleton, TableSkeleton } from '@/components/ui/Skeleton';
import { SankeyDiagram } from '@/components/charts/SankeyDiagram';
import { Button } from '@/components/ui/Button';
import { useAnalyticsSummary, useCategoryBreakdown, useNetWorth, useCashFlowSankey } from '@/hooks/useAnalytics';
import { useTransactions } from '@/hooks/useTransactions';
import { useAuth } from '@/contexts/AuthContext';
import { useCurrency } from '@/hooks/useCurrency';
import { useEmailAutoSync } from '@/hooks/useEmailAutoSync';

const MONTHS = ['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];
const ttStyle = { background: 'var(--color-surface-raised)', border: '1px solid var(--color-border)', borderRadius: '8px' };

function getGreeting() {
  const h = new Date().getHours();
  if (h < 12) return 'morning';
  if (h < 17) return 'afternoon';
  return 'evening';
}

export function DashboardPage() {
  const { user } = useAuth();
  const { format, symbol } = useCurrency();
  const fmt = (v: unknown) => [`${format(Number(v))}`, ''] as [string, string];

  // Silent background email invoice sync
  useEmailAutoSync();
  const now = new Date();
  const monthStart = new Date(now.getFullYear(), now.getMonth(), 1).toISOString().split('T')[0];
  const monthEnd = new Date(now.getFullYear(), now.getMonth() + 1, 0).toISOString().split('T')[0];

  const { data: summary, isLoading: summaryLoading } = useAnalyticsSummary();
  const { data: breakdown, isLoading: breakdownLoading } = useCategoryBreakdown(monthStart, monthEnd);
  const { data: netWorthData, isLoading: nwLoading } = useNetWorth(12);
  const { data: sankeyData, isLoading: sankeyLoading } = useCashFlowSankey(monthStart, monthEnd);
  const { data: recentTx, isLoading: txLoading } = useTransactions({ limit: 8, sortOrder: 'desc' });

  const currentMonth = summary?.find(m => m.year === now.getFullYear() && m.month === now.getMonth() + 1);
  const prevMonth = summary?.find(m => m.year === now.getFullYear() && m.month === now.getMonth());

  const netWorth = useMemo(() => {
    if (!netWorthData?.length) return 0;
    return netWorthData[netWorthData.length - 1].netWorth;
  }, [netWorthData]);

  const savingsRate = useMemo(() => {
    if (!currentMonth?.income) return 0;
    return Math.max(0, ((currentMonth.income - currentMonth.expense) / currentMonth.income) * 100);
  }, [currentMonth]);

  const incomeTrend = useMemo(() => {
    if (!currentMonth || !prevMonth?.income) return undefined;
    return ((currentMonth.income - prevMonth.income) / prevMonth.income) * 100;
  }, [currentMonth, prevMonth]);

  const summaryChartData = useMemo(() =>
    (summary ?? []).slice(-6).map(m => ({ name: MONTHS[m.month - 1], Income: m.income, Expenses: m.expense })),
    [summary]
  );

  const nwChartData = useMemo(() =>
    (netWorthData ?? []).slice(-6).map(p => ({ name: MONTHS[p.month - 1], 'Net Worth': p.netWorth })),
    [netWorthData]
  );

  return (
    <div className="p-6 max-w-7xl mx-auto">
      <div className="mb-6">
        <h1 className="text-2xl font-display font-bold text-[var(--color-text-primary)]">
          Good {getGreeting()}, {user?.name?.split(' ')[0]}
        </h1>
        <p className="text-sm text-[var(--color-text-secondary)] mt-0.5">
          {now.toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric' })}
        </p>
      </div>

      {/* Hero strip */}
      <Card className="mb-6">
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-6 divide-y sm:divide-y-0 sm:divide-x divide-[var(--color-border)]">
          <div className="sm:pr-6">
            {nwLoading ? <HeroStatSkeleton /> : <HeroStat label="Net Worth" value={netWorth} />}
          </div>
          <div className="pt-4 sm:pt-0 sm:px-6">
            {summaryLoading ? <HeroStatSkeleton /> : (
              <HeroStat label="This Month's Cash Flow" value={currentMonth?.net ?? 0} trend={incomeTrend} trendLabel="vs last month" />
            )}
          </div>
          <div className="pt-4 sm:pt-0 sm:pl-6">
            {summaryLoading ? <HeroStatSkeleton /> : (
              <HeroStat label="Savings Rate" value={savingsRate} suffix="%" isMonetary={false} />
            )}
          </div>
        </div>
      </Card>

      {/* Sankey + Pie */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5 mb-5">
        <ChartCard
          title="Cash Flow"
          subtitle={`${now.toLocaleString('default', { month: 'long' })} ${now.getFullYear()} — income → spending`}
          className="lg:col-span-2"
        >
          {sankeyLoading ? <ChartSkeleton height={340} /> : sankeyData ? (
            <SankeyDiagram data={sankeyData} height={340} currencySymbol={symbol} />
          ) : (
            <EmptyState
              icon={<TrendingUp className="h-5 w-5" />}
              title="No cash flow data"
              description="Add transactions or generate sample data to see your Sankey diagram."
              action={<Link to="/import"><Button size="sm">Generate sample data</Button></Link>}
            />
          )}
        </ChartCard>

        <ChartCard title="Spending Breakdown" subtitle="Current month by category">
          {breakdownLoading ? <ChartSkeleton height={280} /> :
            breakdown?.data && breakdown.data.length > 0 ? (
              <ResponsiveContainer width="100%" height={280}>
                <PieChart>
                  <Pie data={breakdown.data} cx="50%" cy="45%" innerRadius={60} outerRadius={95} dataKey="total" nameKey="name">
                    {breakdown.data.map((entry, i) => (
                      <Cell key={i} fill={entry.color} aria-label={`${entry.name}: ${format(entry.total)}`} />
                    ))}
                  </Pie>
                  <Tooltip formatter={fmt} contentStyle={ttStyle} />
                  <Legend iconType="circle" iconSize={8} formatter={(v) => <span className="text-xs text-[var(--color-text-secondary)]">{v}</span>} />
                </PieChart>
              </ResponsiveContainer>
            ) : <EmptyState title="No spending data" description="Transactions this month will appear here." />
          }
        </ChartCard>
      </div>

      {/* Area + Net Worth */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5 mb-5">
        <ChartCard title="Income vs Expenses" subtitle="Last 6 months">
          {summaryLoading ? <ChartSkeleton /> : summaryChartData.length > 0 ? (
            <ResponsiveContainer width="100%" height={220}>
              <AreaChart data={summaryChartData} margin={{ top: 5, right: 5, bottom: 0, left: 0 }}>
                <defs>
                  <linearGradient id="incomeGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#1F6F54" stopOpacity={0.3} /><stop offset="95%" stopColor="#1F6F54" stopOpacity={0} />
                  </linearGradient>
                  <linearGradient id="expenseGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#B0413E" stopOpacity={0.3} /><stop offset="95%" stopColor="#B0413E" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="var(--color-border)" />
                <XAxis dataKey="name" tick={{ fontSize: 11, fontFamily: 'IBM Plex Mono', fill: 'var(--color-text-secondary)' }} />
                <YAxis tick={{ fontSize: 11, fontFamily: 'IBM Plex Mono', fill: 'var(--color-text-secondary)' }} tickFormatter={v => `${symbol}${(Number(v)/1000).toFixed(0)}k`} />
                <Tooltip formatter={fmt} contentStyle={ttStyle} />
                <Area type="monotone" dataKey="Income" stroke="#1F6F54" strokeWidth={2} fill="url(#incomeGrad)" />
                <Area type="monotone" dataKey="Expenses" stroke="#B0413E" strokeWidth={2} fill="url(#expenseGrad)" />
              </AreaChart>
            </ResponsiveContainer>
          ) : <EmptyState title="No monthly data yet" description="Transactions will populate this chart." />}
        </ChartCard>

        <ChartCard title="Net Worth Trend" subtitle="Last 6 months">
          {nwLoading ? <ChartSkeleton /> : nwChartData.length > 0 ? (
            <ResponsiveContainer width="100%" height={220}>
              <AreaChart data={nwChartData} margin={{ top: 5, right: 5, bottom: 0, left: 0 }}>
                <defs>
                  <linearGradient id="nwGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#C9A24B" stopOpacity={0.3} /><stop offset="95%" stopColor="#C9A24B" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="var(--color-border)" />
                <XAxis dataKey="name" tick={{ fontSize: 11, fontFamily: 'IBM Plex Mono', fill: 'var(--color-text-secondary)' }} />
                <YAxis tick={{ fontSize: 11, fontFamily: 'IBM Plex Mono', fill: 'var(--color-text-secondary)' }} tickFormatter={v => `${symbol}${(Number(v)/1000).toFixed(0)}k`} />
                <Tooltip formatter={(v: unknown) => [`${format(Number(v))}`, 'Net Worth'] as [string, string]} contentStyle={ttStyle} />
                <Area type="monotone" dataKey="Net Worth" stroke="#C9A24B" strokeWidth={2} fill="url(#nwGrad)" />
              </AreaChart>
            </ResponsiveContainer>
          ) : <EmptyState title="No net worth data yet" description="Your net worth trend will appear here." />}
        </ChartCard>
      </div>

      {/* Recent transactions */}
      <Card>
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-sm font-semibold text-[var(--color-text-primary)]">Recent Transactions</h3>
          <Link to="/transactions" className="text-xs text-emerald hover:underline font-medium">View all →</Link>
        </div>
        {txLoading ? <TableSkeleton rows={6} /> :
          recentTx?.transactions && recentTx.transactions.length > 0 ? (
            <LedgerTable transactions={recentTx.transactions} />
          ) : (
            <EmptyState
              icon={<Wallet className="h-5 w-5" />}
              title="No transactions yet"
              description="Upload a CSV, enter manually, or generate sample data to get started."
              action={
                <div className="flex gap-2">
                  <Link to="/import"><Button size="sm">Generate sample data</Button></Link>
                  <Link to="/transactions"><Button size="sm" variant="secondary">Add manually</Button></Link>
                </div>
              }
            />
          )
        }
      </Card>
    </div>
  );
}

