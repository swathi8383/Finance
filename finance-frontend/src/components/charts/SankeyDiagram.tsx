import { useEffect, useRef } from 'react';
import * as d3 from 'd3';
import {
  sankey as d3Sankey,
  sankeyLinkHorizontal,
  type SankeyGraph,
  type SankeyNode,
  type SankeyLink,
} from 'd3-sankey';
import type { SankeyData } from '@/hooks/useAnalytics';
import { useReducedMotion } from '@/hooks/useReducedMotion';
import { EmptyState } from '@/components/ui/EmptyState';
import { TrendingUp } from 'lucide-react';

interface SankeyDiagramProps {
  data: SankeyData;
  height?: number;
  currencySymbol?: string;
}

type N = SankeyNode<{ id: string; color?: string }, Record<string, never>>;
type L = SankeyLink<{ id: string; color?: string }, Record<string, never>>;

export function SankeyDiagram({ data, height = 340, currencySymbol = '₹' }: SankeyDiagramProps) {
  const svgRef = useRef<SVGSVGElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const prefersReduced = useReducedMotion();

  useEffect(() => {
    if (!svgRef.current || !containerRef.current || !data.nodes.length) return;

    const width = containerRef.current.clientWidth || 600;
    const margin = { top: 10, right: 130, bottom: 10, left: 10 };
    const innerW = width - margin.left - margin.right;
    const innerH = height - margin.top - margin.bottom;

    const svg = d3.select(svgRef.current);
    svg.selectAll('*').remove();
    svg.attr('width', width).attr('height', height).attr('aria-hidden', 'true');

    const g = svg.append('g').attr('transform', `translate(${margin.left},${margin.top})`);

    const sankeyGen = d3Sankey<{ id: string; color?: string }, Record<string, never>>()
      .nodeId((d) => d.id)
      .nodeWidth(16)
      .nodePadding(12)
      .extent([[0, 0], [innerW, innerH]]);

    const graph: SankeyGraph<{ id: string; color?: string }, Record<string, never>> = sankeyGen({
      nodes: data.nodes.map(n => ({ ...n })),
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      links: data.links.map(l => ({ source: l.source, target: l.target, value: l.value })) as any,
    });

    // ── Links ────────────────────────────────────────────────────────────────
    const links = g.append('g').attr('fill', 'none')
      .selectAll('path')
      .data(graph.links)
      .join('path')
      .attr('d', sankeyLinkHorizontal())
      .attr('stroke', (d: L) => (d.source as N).color || '#5B6472')
      .attr('stroke-opacity', 0.25)
      .attr('stroke-width', (d: L) => Math.max(1, d.width ?? 1));

    if (!prefersReduced) {
      links
        .attr('stroke-opacity', 0)
        .transition()
        .duration(800)
        .delay((_: L, i: number) => i * 40)
        .attr('stroke-opacity', 0.3);
    }

    // ── Nodes ────────────────────────────────────────────────────────────────
    const nodes = g.append('g')
      .selectAll('rect')
      .data(graph.nodes)
      .join('rect')
      .attr('x', (d: N) => d.x0 ?? 0)
      .attr('y', (d: N) => d.y0 ?? 0)
      .attr('height', (d: N) => Math.max(1, (d.y1 ?? 0) - (d.y0 ?? 0)))
      .attr('width', (d: N) => (d.x1 ?? 0) - (d.x0 ?? 0))
      .attr('fill', (d: N) => d.color || '#5B6472')
      .attr('rx', 3)
      .attr('role', 'img');

    nodes.append('title').text((d: N) => d.id);

    if (!prefersReduced) {
      nodes.attr('opacity', 0).transition().duration(600).attr('opacity', 1);
    }

    // ── Labels (with currency symbol instead of hardcoded $) ─────────────────
    g.append('g')
      .selectAll('text')
      .data(graph.nodes)
      .join('text')
      .attr('x', (d: N) => ((d.x0 ?? 0) < innerW / 2) ? (d.x1 ?? 0) + 8 : (d.x0 ?? 0) - 8)
      .attr('y', (d: N) => ((d.y0 ?? 0) + (d.y1 ?? 0)) / 2)
      .attr('dy', '0.35em')
      .attr('text-anchor', (d: N) => (d.x0 ?? 0) < innerW / 2 ? 'start' : 'end')
      .attr('font-size', '11px')
      .attr('font-family', 'Inter, system-ui, sans-serif')
      .attr('fill', 'currentColor')
      .text((d: N) => {
        const name = d.id.length > 16 ? d.id.slice(0, 14) + '…' : d.id;
        const val = d.value != null
          ? ` ${currencySymbol}${d.value.toLocaleString('en-IN', { maximumFractionDigits: 0 })}`
          : '';
        return `${name}${val}`;
      });

  }, [data, height, prefersReduced, currencySymbol]);

  if (!data.nodes.length || data.totalIncome === 0) {
    return (
      <EmptyState
        icon={<TrendingUp className="h-6 w-6" />}
        title="No cash flow data yet"
        description="Add transactions or generate sample data to see your income flow visualized here."
      />
    );
  }

  return (
    <div ref={containerRef} className="w-full overflow-hidden">
      <svg ref={svgRef} className="w-full text-[var(--color-text-secondary)]" style={{ height }} />
    </div>
  );
}
