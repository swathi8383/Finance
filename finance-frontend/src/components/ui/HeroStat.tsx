import { TrendingUp, TrendingDown, Minus } from 'lucide-react';
import { cn } from '@/lib/cn';
import { useCountUp } from '@/hooks/useCountUp';
import { useCurrency } from '@/hooks/useCurrency';

interface HeroStatProps {
  label: string;
  value: number;
  prefix?: string;
  suffix?: string;
  trend?: number;
  trendLabel?: string;
  isMonetary?: boolean;
  className?: string;
}

export function HeroStat({
  label,
  value,
  prefix,
  suffix,
  trend,
  trendLabel,
  isMonetary = true,
  className,
}: HeroStatProps) {
  const displayValue = useCountUp(value);
  const { symbol } = useCurrency();

  // Use currency symbol if monetary and no explicit prefix given
  const displayPrefix = isMonetary ? (prefix ?? symbol) : (prefix ?? '');

  const formatted = isMonetary
    ? new Intl.NumberFormat('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 }).format(
        Math.abs(displayValue)
      )
    : new Intl.NumberFormat('en-IN', { maximumFractionDigits: 1 }).format(displayValue);

  const isNegative = isMonetary && value < 0;
  const TrendIcon =
    trend === undefined ? null : trend > 0 ? TrendingUp : trend < 0 ? TrendingDown : Minus;
  const trendIsPositive = trend !== undefined && trend >= 0;

  return (
    <div className={cn('flex flex-col gap-1', className)}>
      <p className="text-xs font-medium uppercase tracking-widest text-[var(--color-text-secondary)]">
        {label}
      </p>
      <p
        className="font-display text-3xl font-bold text-[var(--color-text-primary)] tabular leading-none"
        aria-label={`${label}: ${displayPrefix}${formatted}${suffix ?? ''}`}
      >
        {isNegative && <span>-</span>}
        {displayPrefix}
        <span>{formatted}</span>
        {suffix && <span className="text-xl">{suffix}</span>}
      </p>
      {TrendIcon && trend !== undefined && (
        <div
          className={cn(
            'flex items-center gap-1 text-xs font-medium',
            trendIsPositive ? 'text-emerald' : 'text-rust'
          )}
        >
          <TrendIcon className="h-3.5 w-3.5" aria-hidden />
          <span>
            {Math.abs(trend).toFixed(1)}%{trendLabel ? ` ${trendLabel}` : ''}
          </span>
        </div>
      )}
    </div>
  );
}
