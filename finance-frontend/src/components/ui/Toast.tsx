import { X, CheckCircle, AlertCircle, AlertTriangle, Info } from 'lucide-react';
import { useToast, type Toast } from '@/contexts/ToastContext';
import { cn } from '@/lib/cn';

const icons = {
  success: CheckCircle,
  error: AlertCircle,
  warning: AlertTriangle,
  info: Info,
};

const styles = {
  success: 'border-l-4 border-emerald bg-[var(--color-surface-raised)]',
  error: 'border-l-4 border-rust bg-[var(--color-surface-raised)]',
  warning: 'border-l-4 border-gold bg-[var(--color-surface-raised)]',
  info: 'border-l-4 border-slate bg-[var(--color-surface-raised)]',
};

const iconStyles = {
  success: 'text-emerald',
  error: 'text-rust',
  warning: 'text-gold',
  info: 'text-slate',
};

function ToastItem({ toast }: { toast: Toast }) {
  const { removeToast } = useToast();
  const Icon = icons[toast.type];

  return (
    <div
      role="alert"
      aria-live="assertive"
      className={cn(
        'flex items-start gap-3 rounded-lg p-4 shadow-lg min-w-[320px] max-w-[420px]',
        styles[toast.type]
      )}
    >
      <Icon className={cn('h-5 w-5 mt-0.5 shrink-0', iconStyles[toast.type])} aria-hidden />
      <div className="flex-1 min-w-0">
        <p className="text-sm font-semibold text-[var(--color-text-primary)]">{toast.title}</p>
        {toast.message && (
          <p className="text-xs text-[var(--color-text-secondary)] mt-0.5">{toast.message}</p>
        )}
      </div>
      <button
        onClick={() => removeToast(toast.id)}
        className="shrink-0 text-[var(--color-text-secondary)] hover:text-[var(--color-text-primary)] transition-colors"
        aria-label="Dismiss notification"
      >
        <X className="h-4 w-4" />
      </button>
    </div>
  );
}

export function ToastContainer() {
  const { toasts } = useToast();
  return (
    <div
      className="fixed bottom-4 right-4 z-50 flex flex-col gap-2"
      aria-label="Notifications"
    >
      {toasts.map((t) => (
        <ToastItem key={t.id} toast={t} />
      ))}
    </div>
  );
}
