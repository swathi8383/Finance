import { describe, it, expect } from 'vitest';

// Mirror the backend's Sankey data transform logic for unit testing
interface RawRow { name: string; color?: string; value: number }

function buildSankeyData(incomeRows: RawRow[], expenseRows: RawRow[]) {
  const totalIncome = incomeRows.reduce((s, r) => s + r.value, 0);
  const totalExpense = expenseRows.reduce((s, r) => s + r.value, 0);
  const savings = Math.max(0, totalIncome - totalExpense);

  const nodes: { id: string; color?: string }[] = [{ id: 'Total Income', color: '#1F6F54' }];
  const links: { source: string; target: string; value: number }[] = [];

  for (const row of incomeRows) {
    nodes.push({ id: row.name, color: row.color });
    links.push({ source: row.name, target: 'Total Income', value: row.value });
  }
  for (const row of expenseRows) {
    nodes.push({ id: row.name, color: row.color });
    links.push({ source: 'Total Income', target: row.name, value: row.value });
  }
  if (savings > 0) {
    nodes.push({ id: 'Savings', color: '#C9A24B' });
    links.push({ source: 'Total Income', target: 'Savings', value: savings });
  }

  return { nodes, links, totalIncome, totalExpense, savings };
}

describe('Sankey data transform', () => {
  const income = [{ name: 'Salary', value: 5000 }, { name: 'Freelance', value: 1000 }];
  const expense = [{ name: 'Housing', value: 1800 }, { name: 'Food', value: 400 }];

  it('includes Total Income node', () => {
    const { nodes } = buildSankeyData(income, expense);
    expect(nodes.some((n) => n.id === 'Total Income')).toBe(true);
  });

  it('calculates totalIncome correctly', () => {
    const { totalIncome } = buildSankeyData(income, expense);
    expect(totalIncome).toBe(6000);
  });

  it('calculates totalExpense correctly', () => {
    const { totalExpense } = buildSankeyData(income, expense);
    expect(totalExpense).toBe(2200);
  });

  it('calculates savings as income minus expense', () => {
    const { savings } = buildSankeyData(income, expense);
    expect(savings).toBe(3800);
  });

  it('adds Savings node when there is surplus', () => {
    const { nodes, links } = buildSankeyData(income, expense);
    expect(nodes.some((n) => n.id === 'Savings')).toBe(true);
    expect(links.some((l) => l.target === 'Savings')).toBe(true);
  });

  it('does NOT add Savings node when expenses exceed income', () => {
    const highExpense = [{ name: 'Housing', value: 7000 }];
    const { nodes, savings } = buildSankeyData(income, highExpense);
    expect(savings).toBe(0);
    expect(nodes.some((n) => n.id === 'Savings')).toBe(false);
  });

  it('creates income → Total Income links', () => {
    const { links } = buildSankeyData(income, expense);
    expect(links.filter((l) => l.target === 'Total Income')).toHaveLength(2);
  });

  it('creates Total Income → expense links', () => {
    const { links } = buildSankeyData(income, expense);
    expect(links.filter((l) => l.source === 'Total Income' && l.target !== 'Savings')).toHaveLength(2);
  });
});
