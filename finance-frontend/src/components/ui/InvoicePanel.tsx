import { useState } from 'react';
import { Mail, Trash2, ChevronDown, ChevronUp, CheckCircle2 } from 'lucide-react';
import type { ParsedInvoiceEmail } from './EmailInvoiceImport';

interface Invoice extends ParsedInvoiceEmail {
  linkedAt?: string;
}

interface InvoicePanelProps {
  invoice: Invoice;
  onDetach: () => void;
  isDetaching?: boolean;
}

export function InvoicePanel({ invoice, onDetach, isDetaching }: InvoicePanelProps) {
  const [expanded, setExpanded] = useState(false);

  return (
    <div className="rounded-lg border border-emerald/30 bg-emerald/5 overflow-hidden">
      {/* Header */}
      <div className="flex items-start gap-3 p-3">
        <div className="p-1.5 rounded-md bg-emerald/10 shrink-0 mt-0.5">
          <Mail className="h-3.5 w-3.5 text-emerald" />
        </div>
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-1.5 mb-0.5">
            <CheckCircle2 className="h-3.5 w-3.5 text-emerald shrink-0" />
            <p className="text-xs font-semibold text-emerald">Invoice linked</p>
          </div>
          <p className="text-xs text-[var(--color-text-primary)] truncate font-medium">
            {invoice.subject}
          </p>
          <p className="text-xs text-[var(--color-text-secondary)] truncate mt-0.5">
            {invoice.fromName || invoice.fromAddress} ·{' '}
            {new Date(invoice.receivedAt).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })}
          </p>
          {invoice.invoiceAmount && (
            <p className="text-xs font-semibold text-emerald mt-1 tabular">
              ₹{parseFloat(invoice.invoiceAmount).toLocaleString('en-IN', { minimumFractionDigits: 2 })}
              {invoice.invoiceNumber && (
                <span className="text-[var(--color-text-secondary)] font-normal ml-2">
                  #{invoice.invoiceNumber}
                </span>
              )}
            </p>
          )}
        </div>
        <div className="flex gap-1 shrink-0">
          <button
            onClick={() => setExpanded(v => !v)}
            className="p-1.5 rounded text-[var(--color-text-secondary)] hover:bg-[var(--color-border)] transition-colors"
            aria-label="Toggle invoice details"
          >
            {expanded ? <ChevronUp className="h-3.5 w-3.5" /> : <ChevronDown className="h-3.5 w-3.5" />}
          </button>
          <button
            onClick={onDetach}
            disabled={isDetaching}
            className="p-1.5 rounded text-[var(--color-text-secondary)] hover:text-rust hover:bg-rust/10 transition-colors disabled:opacity-40"
            aria-label="Remove linked invoice"
          >
            <Trash2 className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>

      {/* Expanded detail */}
      {expanded && (
        <div className="border-t border-emerald/20 px-3 pb-3 pt-2">
          <div className="grid grid-cols-2 gap-x-4 gap-y-1.5 text-xs">
            {invoice.merchantName && (
              <><span className="text-[var(--color-text-secondary)]">Merchant</span>
              <span className="text-[var(--color-text-primary)]">{invoice.merchantName}</span></>
            )}
            {invoice.invoiceDate && (
              <><span className="text-[var(--color-text-secondary)]">Invoice date</span>
              <span className="text-[var(--color-text-primary)] tabular">{invoice.invoiceDate}</span></>
            )}
            {invoice.invoiceAmount && (
              <><span className="text-[var(--color-text-secondary)]">Amount</span>
              <span className="text-emerald font-semibold tabular">
                ₹{parseFloat(invoice.invoiceAmount).toLocaleString('en-IN', { minimumFractionDigits: 2 })}
              </span></>
            )}
            {invoice.invoiceNumber && (
              <><span className="text-[var(--color-text-secondary)]">Invoice #</span>
              <span className="text-[var(--color-text-primary)] tabular">{invoice.invoiceNumber}</span></>
            )}
            <span className="text-[var(--color-text-secondary)]">From</span>
            <span className="text-[var(--color-text-primary)] truncate">{invoice.fromAddress}</span>
            {invoice.linkedAt && (
              <><span className="text-[var(--color-text-secondary)]">Linked at</span>
              <span className="text-[var(--color-text-secondary)] tabular">
                {new Date(invoice.linkedAt).toLocaleString('en-IN', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })}
              </span></>
            )}
          </div>

          {invoice.lineItems && invoice.lineItems.length > 0 && (
            <div className="mt-3">
              <p className="text-xs font-semibold text-[var(--color-text-secondary)] mb-1.5">Line items</p>
              <ul className="divide-y divide-emerald/10">
                {invoice.lineItems.map((item, i) => (
                  <li key={i} className="flex justify-between py-1.5 text-xs">
                    <span className="text-[var(--color-text-secondary)] truncate flex-1 mr-2">{item.description}</span>
                    <span className="text-[var(--color-text-primary)] tabular shrink-0 font-medium">₹{item.amount}</span>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
