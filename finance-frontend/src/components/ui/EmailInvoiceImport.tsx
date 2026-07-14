import { useState, useEffect } from 'react';
import { Mail, Eye, EyeOff, Loader2, AlertCircle, Link2, ChevronDown, ChevronUp, ExternalLink, CheckCircle2, RefreshCw, Trash2 } from 'lucide-react';
import { api, getApiError } from '@/lib/api';
import { Button } from './Button';
import { Input, Select } from './Input';

export interface ParsedInvoiceEmail {
  emailMessageId: string;
  fromAddress: string;
  fromName?: string;
  subject: string;
  receivedAt: string;
  merchantName?: string;
  invoiceNumber?: string;
  invoiceDate?: string;
  invoiceAmount?: string;
  currency?: string;
  lineItems?: { description: string; amount: string }[];
  rawTextSnippet?: string;
}

interface SavedConfig {
  configured: boolean;
  imapHost?: string;
  imapPort?: number;
  autoSync?: boolean;
  lastFetchedAt?: string;
}

interface EmailInvoiceImportProps {
  onSelect: (invoice: ParsedInvoiceEmail) => void;
  onCancel: () => void;
}

const IMAP_PRESETS = [
  { label: 'Gmail', host: 'imap.gmail.com', port: 993, secure: true },
  { label: 'Outlook / Hotmail', host: 'outlook.office365.com', port: 993, secure: true },
  { label: 'Yahoo Mail', host: 'imap.mail.yahoo.com', port: 993, secure: true },
  { label: 'Zoho Mail', host: 'imappro.zoho.in', port: 993, secure: true },
  { label: 'Custom…', host: '', port: 993, secure: true },
];

type Step = 'loading' | 'credentials' | 'fetching' | 'results' | 'error';

export function EmailInvoiceImport({ onSelect, onCancel }: EmailInvoiceImportProps) {
  const [step, setStep] = useState<Step>('loading');
  const [userEmail, setUserEmail] = useState('');
  const [savedConfig, setSavedConfig] = useState<SavedConfig | null>(null);
  const [preset, setPreset] = useState(0);
  const [imapHost, setImapHost] = useState(IMAP_PRESETS[0].host);
  const [imapPort, setImapPort] = useState(IMAP_PRESETS[0].port);
  const [imapSecure, setImapSecure] = useState(true);
  const [emailPassword, setEmailPassword] = useState('');
  const [showPass, setShowPass] = useState(false);
  const [saveCredentials, setSaveCredentials] = useState(true);
  const [days, setDays] = useState(14);
  const [emails, setEmails] = useState<ParsedInvoiceEmail[]>([]);
  const [error, setError] = useState('');
  const [expandedId, setExpandedId] = useState<string | null>(null);

  // Load saved config on mount
  useEffect(() => {
    Promise.all([
      api.get('/api/email-config'),
      api.get('/api/email-invoice/validate-email'),
    ]).then(([cfgRes, emailRes]) => {
      const cfg: SavedConfig = cfgRes.data.data;
      setSavedConfig(cfg);
      setUserEmail(emailRes.data.data.email);

      if (cfg.configured && cfg.imapHost) {
        // Pre-fill host fields from saved config
        setImapHost(cfg.imapHost);
        setImapPort(cfg.imapPort ?? 993);
        // Match preset
        const idx = IMAP_PRESETS.findIndex(p => p.host === cfg.imapHost);
        if (idx >= 0) setPreset(idx);
      }
      setStep('credentials');
    }).catch(() => {
      setStep('credentials');
    });
  }, []);

  const handlePresetChange = (idx: number) => {
    setPreset(idx);
    const p = IMAP_PRESETS[idx];
    setImapHost(p.host);
    setImapPort(p.port);
    setImapSecure(p.secure);
  };

  const handleFetch = async () => {
    if (!savedConfig?.configured && !emailPassword) {
      setError('Enter your email app password.');
      return;
    }
    setError('');
    setStep('fetching');

    try {
      // If credentials are saved, use the sync endpoint (no password needed)
      if (savedConfig?.configured) {
        // Save updated settings if provider changed
        if (emailPassword) {
          await api.post('/api/email-config', {
            imapHost, imapPort, imapSecure, emailPassword, autoSync: true,
          });
          setSavedConfig({ configured: true, imapHost, imapPort, autoSync: true });
        }

        // Trigger sync — backend uses stored encrypted password
        const syncRes = await api.post('/api/email-config/sync');
        const { matched, newCategories, lastFetchedAt } = syncRes.data.data;

        setSavedConfig(prev => prev ? { ...prev, lastFetchedAt } : prev);

        // After sync, do a fresh fetch to show what's available for manual attach
        try {
          const fetchRes = await api.get('/api/email-config/fetch-saved', {
            params: { days, maxEmails: 20 },
          });
          setEmails(fetchRes.data.data.emails ?? []);
        } catch {
          setEmails([]);
        }

        if (matched === 0 && (newCategories?.length ?? 0) === 0) {
          // Nothing auto-matched, just show whatever fetch found
        }
        setStep('results');
        return;
      }

      // First time — use provided password
      if (saveCredentials && emailPassword) {
        await api.post('/api/email-config', {
          imapHost, imapPort, imapSecure, emailPassword, autoSync: true,
        });
        setSavedConfig({ configured: true, imapHost, imapPort, autoSync: true });
      }

      const res = await api.post('/api/email-invoice/fetch', {
        imapHost, imapPort, imapSecure, emailPassword, days, maxEmails: 20,
      });
      setEmails(res.data.data.emails ?? []);
      setStep('results');
    } catch (err) {
      setError(getApiError(err).message);
      setStep('error');
    }
  };

  const handleRemoveConfig = async () => {
    await api.delete('/api/email-config').catch(() => {});
    setSavedConfig({ configured: false });
    setEmailPassword('');
    setStep('credentials');
  };

  const isSaved = savedConfig?.configured === true;

  // ── Loading ─────────────────────────────────────────────────────────────────
  if (step === 'loading') {
    return (
      <div className="flex items-center justify-center py-12 gap-3">
        <Loader2 className="h-5 w-5 text-emerald animate-spin" />
        <span className="text-sm text-[var(--color-text-secondary)]">Loading…</span>
      </div>
    );
  }

  // ── Fetching ─────────────────────────────────────────────────────────────────
  if (step === 'fetching') {
    return (
      <div className="flex flex-col items-center justify-center gap-4 py-12">
        <Loader2 className="h-8 w-8 text-emerald animate-spin" />
        <p className="text-sm font-medium text-[var(--color-text-primary)]">
          {isSaved ? 'Syncing your inbox…' : `Connecting to ${imapHost}…`}
        </p>
        <p className="text-xs text-[var(--color-text-secondary)]">
          Searching for invoice & receipt emails
        </p>
      </div>
    );
  }

  // ── Results ───────────────────────────────────────────────────────────────────
  if (step === 'results') {
    return (
      <div className="flex flex-col gap-3">
        <div className="flex items-center justify-between">
          <p className="text-sm font-semibold text-[var(--color-text-primary)]">
            Found {emails.length} invoice email{emails.length !== 1 ? 's' : ''}
          </p>
          <Button variant="ghost" size="sm" leftIcon={<RefreshCw className="h-3.5 w-3.5" />}
            onClick={() => { setStep('credentials'); setEmails([]); }}>
            Search again
          </Button>
        </div>

        {emails.length === 0 ? (
          <div className="flex flex-col items-center gap-2 py-10 text-center">
            <CheckCircle2 className="h-8 w-8 text-emerald" />
            <p className="text-sm font-medium text-[var(--color-text-primary)]">All invoices already matched</p>
            <p className="text-xs text-[var(--color-text-secondary)]">
              No new invoice emails found. Try increasing the search range.
            </p>
          </div>
        ) : (
          <ul className="flex flex-col gap-2 max-h-96 overflow-y-auto pr-1">
            {emails.map(email => (
              <li key={email.emailMessageId}
                className="rounded-lg border border-[var(--color-border)] bg-[var(--color-surface)] overflow-hidden">
                <div className="flex items-start gap-3 p-3">
                  <div className="flex-1 min-w-0">
                    <p className="text-xs font-semibold text-[var(--color-text-primary)] truncate">{email.subject}</p>
                    <p className="text-xs text-[var(--color-text-secondary)] truncate mt-0.5">
                      {email.fromName || email.fromAddress} ·{' '}
                      {new Date(email.receivedAt).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })}
                    </p>
                    {email.invoiceAmount && (
                      <p className="text-xs font-semibold text-emerald mt-1 tabular">
                        ₹{parseFloat(email.invoiceAmount).toLocaleString('en-IN', { minimumFractionDigits: 2 })}
                        {email.invoiceNumber && <span className="text-[var(--color-text-secondary)] font-normal ml-2">#{email.invoiceNumber}</span>}
                      </p>
                    )}
                  </div>
                  <div className="flex items-center gap-1 shrink-0">
                    <button onClick={() => setExpandedId(expandedId === email.emailMessageId ? null : email.emailMessageId)}
                      className="p-1.5 rounded text-[var(--color-text-secondary)] hover:bg-[var(--color-border)] transition-colors"
                      aria-label="Toggle details">
                      {expandedId === email.emailMessageId ? <ChevronUp className="h-3.5 w-3.5" /> : <ChevronDown className="h-3.5 w-3.5" />}
                    </button>
                    <Button size="sm" variant="secondary" leftIcon={<Link2 className="h-3.5 w-3.5" />}
                      onClick={() => onSelect(email)}>
                      Attach
                    </Button>
                  </div>
                </div>
                {expandedId === email.emailMessageId && (
                  <div className="border-t border-[var(--color-border)] px-3 pb-3 pt-2">
                    <div className="grid grid-cols-2 gap-x-4 gap-y-1 text-xs mb-2">
                      {email.merchantName && <><span className="text-[var(--color-text-secondary)]">Merchant</span><span>{email.merchantName}</span></>}
                      {email.invoiceDate && <><span className="text-[var(--color-text-secondary)]">Date</span><span className="tabular">{email.invoiceDate}</span></>}
                      {email.invoiceAmount && <><span className="text-[var(--color-text-secondary)]">Amount</span><span className="text-emerald font-semibold tabular">₹{parseFloat(email.invoiceAmount).toLocaleString('en-IN', { minimumFractionDigits: 2 })}</span></>}
                    </div>
                    {email.lineItems && email.lineItems.length > 0 && (
                      <ul className="divide-y divide-[var(--color-border)]">
                        {email.lineItems.map((item, i) => (
                          <li key={i} className="flex justify-between py-1 text-xs">
                            <span className="text-[var(--color-text-secondary)] truncate flex-1 mr-2">{item.description}</span>
                            <span className="tabular shrink-0">₹{item.amount}</span>
                          </li>
                        ))}
                      </ul>
                    )}
                  </div>
                )}
              </li>
            ))}
          </ul>
        )}
        <div className="pt-2 border-t border-[var(--color-border)]">
          <Button variant="ghost" size="sm" onClick={onCancel}>Close</Button>
        </div>
      </div>
    );
  }

  // ── Credentials ───────────────────────────────────────────────────────────────
  return (
    <div className="flex flex-col gap-4">
      {/* Connected account banner */}
      <div className="rounded-lg bg-emerald/5 border border-emerald/20 px-4 py-3 flex items-start gap-3">
        <Mail className="h-4 w-4 text-emerald shrink-0 mt-0.5" />
        <div className="flex-1">
          <p className="text-xs font-semibold text-[var(--color-text-primary)]">
            Connecting as: <span className="text-emerald">{userEmail || '…'}</span>
          </p>
          <p className="text-xs text-[var(--color-text-secondary)] mt-0.5">
            Your registered account email is used automatically.
          </p>
        </div>
      </div>

      {/* Saved config indicator */}
      {isSaved && (
        <div className="rounded-lg bg-[var(--color-surface)] border border-[var(--color-border)] px-4 py-3 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <CheckCircle2 className="h-4 w-4 text-emerald shrink-0" />
            <div>
              <p className="text-xs font-semibold text-[var(--color-text-primary)]">Inbox connected</p>
              <p className="text-xs text-[var(--color-text-secondary)]">
                {savedConfig?.imapHost}
                {savedConfig?.lastFetchedAt && (
                  <> · Last synced {new Date(savedConfig.lastFetchedAt).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' })}</>
                )}
              </p>
            </div>
          </div>
          <button onClick={handleRemoveConfig}
            className="p-1.5 rounded text-[var(--color-text-secondary)] hover:text-rust hover:bg-rust/10 transition-colors"
            aria-label="Remove saved credentials">
            <Trash2 className="h-3.5 w-3.5" />
          </button>
        </div>
      )}

      {/* Provider selector — only show if not saved or user wants to change */}
      {!isSaved && (
        <Select label="Email provider" value={preset}
          onChange={e => handlePresetChange(Number(e.target.value))}>
          {IMAP_PRESETS.map((p, i) => <option key={p.label} value={i}>{p.label}</option>)}
        </Select>
      )}

      {(!isSaved || IMAP_PRESETS[preset].label === 'Custom…') && IMAP_PRESETS[preset].label === 'Custom…' && (
        <div className="grid grid-cols-2 gap-3">
          <Input label="IMAP host" placeholder="imap.example.com" value={imapHost}
            onChange={e => setImapHost(e.target.value)} />
          <Input label="Port" type="number" value={imapPort}
            onChange={e => setImapPort(Number(e.target.value))} />
        </div>
      )}

      {/* Password — only required if not saved */}
      {!isSaved && (
        <div className="flex flex-col gap-1">
          <label className="text-xs font-medium text-[var(--color-text-secondary)] uppercase tracking-wide">
            App password
          </label>
          <div className="relative">
            <input
              type={showPass ? 'text' : 'password'}
              value={emailPassword}
              onChange={e => setEmailPassword(e.target.value)}
              placeholder="Gmail / Outlook app password"
              className="h-9 w-full rounded-md border border-[var(--color-border)] bg-[var(--color-surface)] px-3 pr-10 text-sm text-[var(--color-text-primary)] focus:border-emerald focus:outline-none"
            />
            <button type="button" onClick={() => setShowPass(v => !v)}
              className="absolute right-2 top-1/2 -translate-y-1/2 text-[var(--color-text-secondary)] hover:text-[var(--color-text-primary)]"
              aria-label={showPass ? 'Hide password' : 'Show password'}>
              {showPass ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
            </button>
          </div>
          <p className="text-xs text-[var(--color-text-secondary)]">
            Use an app password, not your regular password.{' '}
            {IMAP_PRESETS[preset].label === 'Gmail' && (
              <a href="https://myaccount.google.com/apppasswords" target="_blank" rel="noreferrer"
                className="text-emerald underline underline-offset-2 inline-flex items-center gap-0.5">
                Generate one <ExternalLink className="h-3 w-3" />
              </a>
            )}
          </p>
          <label className="flex items-center gap-2 text-xs text-[var(--color-text-secondary)] cursor-pointer mt-1">
            <input type="checkbox" checked={saveCredentials} onChange={e => setSaveCredentials(e.target.checked)}
              className="rounded border-[var(--color-border)] text-emerald" />
            Remember credentials — auto-sync future invoices without asking
          </label>
        </div>
      )}

      <Select label="Search last…" value={days} onChange={e => setDays(Number(e.target.value))}>
        <option value={7}>7 days</option>
        <option value={14}>14 days</option>
        <option value={30}>30 days</option>
        <option value={60}>60 days</option>
        <option value={90}>90 days</option>
      </Select>

      {(step === 'error' || error) && error && (
        <div className="flex items-start gap-2 rounded-lg border border-rust/30 bg-rust/5 p-3">
          <AlertCircle className="h-4 w-4 text-rust shrink-0 mt-0.5" />
          <p className="text-xs text-rust">{error}</p>
        </div>
      )}

      <div className="flex justify-between gap-2 pt-2 border-t border-[var(--color-border)]">
        <Button variant="ghost" size="sm" onClick={onCancel}>Cancel</Button>
        <Button size="sm" leftIcon={isSaved ? <RefreshCw className="h-3.5 w-3.5" /> : <Mail className="h-3.5 w-3.5" />}
          onClick={handleFetch}>
          {isSaved ? 'Sync invoice emails' : 'Fetch invoice emails'}
        </Button>
      </div>
    </div>
  );
}
