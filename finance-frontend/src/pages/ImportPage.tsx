import { useState, useRef } from 'react';
import { Upload, Sparkles, FileText, AlertCircle, CheckCircle2 } from 'lucide-react';
import { Card } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { useAccounts } from '@/hooks/useAccounts';
import { Select } from '@/components/ui/Input';
import { useToast } from '@/contexts/ToastContext';
import { api, getApiError } from '@/lib/api';
import { useQueryClient } from '@tanstack/react-query';
import { cn } from '@/lib/cn';

interface ImportResult {
  imported: number;
  total: number;
  message: string;
  errors: { row: number; message: string; fieldErrors?: Record<string, string[]> }[];
}

export function ImportPage() {
  const { success, error: toastError } = useToast();
  const qc = useQueryClient();
  const { data: accounts = [] } = useAccounts();

  const [isDragging, setIsDragging] = useState(false);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [accountId, setAccountId] = useState('');
  const [isUploading, setIsUploading] = useState(false);
  const [isGenerating, setIsGenerating] = useState(false);
  const [result, setResult] = useState<ImportResult | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
    const file = e.dataTransfer.files[0];
    if (file && /\.(csv|xlsx|xls)$/i.test(file.name)) {
      setSelectedFile(file);
      setResult(null);
    } else {
      toastError('Invalid file type', 'Please upload a CSV or Excel file (.csv, .xlsx, .xls)');
    }
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) { setSelectedFile(file); setResult(null); }
  };

  const handleUpload = async () => {
    if (!selectedFile) return;
    const isCSV = selectedFile.name.endsWith('.csv');
    const endpoint = isCSV ? '/api/imports/csv' : '/api/imports/excel';

    const formData = new FormData();
    formData.append('file', selectedFile);
    if (accountId) formData.append('accountId', accountId);

    setIsUploading(true);
    try {
      const res = await api.post(endpoint, formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });
      setResult(res.data.data);
      qc.invalidateQueries({ queryKey: ['transactions'] });
      qc.invalidateQueries({ queryKey: ['analytics'] });
      if (res.data.data.errors.length === 0) {
        success('Import complete', res.data.data.message);
      }
    } catch (err) {
      toastError('Import failed', getApiError(err).message);
    } finally {
      setIsUploading(false);
    }
  };

  const handleGenerateSample = async () => {
    setIsGenerating(true);
    try {
      const res = await api.post('/api/mock-data/generate');
      qc.invalidateQueries();
      success('Sample data generated', `Created ${res.data.data.summary.transactions} transactions across ${res.data.data.summary.accounts} accounts.`);
    } catch (err) {
      toastError('Failed to generate data', getApiError(err).message);
    } finally {
      setIsGenerating(false);
    }
  };

  return (
    <div className="p-6 max-w-3xl mx-auto">
      <div className="mb-6">
        <h1 className="text-2xl font-display font-bold text-[var(--color-text-primary)]">Import Data</h1>
        <p className="text-sm text-[var(--color-text-secondary)] mt-0.5">
          Upload a CSV or Excel file, or generate realistic sample data for a demo.
        </p>
      </div>

      {/* Sample data generator */}
      <Card className="mb-5 border-dashed border-gold/40 bg-gold/5">
        <div className="flex items-start gap-4">
          <div className="p-2.5 rounded-lg bg-gold/10 shrink-0">
            <Sparkles className="h-5 w-5 text-gold" aria-hidden />
          </div>
          <div className="flex-1">
            <h2 className="text-sm font-semibold text-[var(--color-text-primary)]">Generate sample data</h2>
            <p className="text-sm text-[var(--color-text-secondary)] mt-1">
              Instantly populate your dashboard with 12 months of realistic transactions, budgets, and goals — perfect for exploring the app.
              <span className="text-rust font-medium"> Warning: this replaces all your current data.</span>
            </p>
          </div>
          <Button
            variant="secondary"
            size="sm"
            leftIcon={<Sparkles className="h-3.5 w-3.5" />}
            isLoading={isGenerating}
            onClick={handleGenerateSample}
          >
            Generate
          </Button>
        </div>
      </Card>

      {/* File upload */}
      <Card className="mb-5">
        <h2 className="text-sm font-semibold text-[var(--color-text-primary)] mb-4">Upload CSV or Excel</h2>

        {/* Dropzone */}
        <div
          className={cn(
            'relative rounded-lg border-2 border-dashed p-10 text-center transition-colors cursor-pointer',
            isDragging ? 'border-emerald bg-emerald/5' : 'border-[var(--color-border)] hover:border-emerald/50'
          )}
          onDragOver={(e) => { e.preventDefault(); setIsDragging(true); }}
          onDragLeave={() => setIsDragging(false)}
          onDrop={handleDrop}
          onClick={() => fileInputRef.current?.click()}
          role="button"
          aria-label="Drop CSV or Excel file here, or click to browse"
          tabIndex={0}
          onKeyDown={(e) => e.key === 'Enter' && fileInputRef.current?.click()}
        >
          <input
            ref={fileInputRef}
            type="file"
            accept=".csv,.xlsx,.xls"
            onChange={handleFileChange}
            className="sr-only"
            aria-label="File input"
          />
          <Upload className="h-8 w-8 mx-auto mb-3 text-[var(--color-text-secondary)]" aria-hidden />
          {selectedFile ? (
            <div>
              <p className="font-medium text-[var(--color-text-primary)]">{selectedFile.name}</p>
              <p className="text-xs text-[var(--color-text-secondary)] mt-1">
                {(selectedFile.size / 1024).toFixed(1)} KB — click to change
              </p>
            </div>
          ) : (
            <>
              <p className="text-sm font-medium text-[var(--color-text-primary)]">Drop your file here</p>
              <p className="text-xs text-[var(--color-text-secondary)] mt-1">CSV, XLSX, or XLS — max 10 MB</p>
            </>
          )}
        </div>

        {/* Account selector */}
        <div className="mt-4 grid grid-cols-1 sm:grid-cols-2 gap-4 items-end">
          <Select
            label="Target account (optional)"
            value={accountId}
            onChange={(e) => setAccountId(e.target.value)}
          >
            <option value="">Auto-select first account</option>
            {accounts.map((a) => (
              <option key={a._id} value={a._id}>{a.name}</option>
            ))}
          </Select>
          <Button
            leftIcon={<Upload className="h-4 w-4" />}
            isLoading={isUploading}
            disabled={!selectedFile}
            onClick={handleUpload}
          >
            Import file
          </Button>
        </div>
      </Card>

      {/* Import result */}
      {result && (
        <Card className={cn(result.errors.length === 0 ? 'border-emerald/30' : 'border-gold/30')}>
          <div className="flex items-center gap-3 mb-4">
            {result.errors.length === 0 ? (
              <CheckCircle2 className="h-5 w-5 text-emerald shrink-0" aria-hidden />
            ) : (
              <AlertCircle className="h-5 w-5 text-gold shrink-0" aria-hidden />
            )}
            <div>
              <p className="text-sm font-semibold text-[var(--color-text-primary)]">{result.message}</p>
              <p className="text-xs text-[var(--color-text-secondary)]">
                {result.imported} imported, {result.errors.length} error{result.errors.length !== 1 ? 's' : ''}
              </p>
            </div>
          </div>

          {result.errors.length > 0 && (
            <div className="rounded-md bg-[var(--color-surface)] border border-[var(--color-border)] overflow-hidden">
              <div className="px-4 py-2 border-b border-[var(--color-border)] text-xs font-semibold text-[var(--color-text-secondary)] uppercase tracking-wide">
                Row errors
              </div>
              <ul className="divide-y divide-[var(--color-border)] max-h-48 overflow-y-auto">
                {result.errors.map((e, i) => (
                  <li key={i} className="px-4 py-2.5 text-xs">
                    <span className="font-medium text-rust">Row {e.row}:</span>{' '}
                    <span className="text-[var(--color-text-secondary)]">{e.message}</span>
                    {e.fieldErrors && (
                      <ul className="mt-1 pl-3 space-y-0.5">
                        {Object.entries(e.fieldErrors).map(([field, msgs]) => (
                          <li key={field} className="text-[var(--color-text-secondary)]">
                            <span className="font-medium">{field}:</span> {msgs.join(', ')}
                          </li>
                        ))}
                      </ul>
                    )}
                  </li>
                ))}
              </ul>
            </div>
          )}
        </Card>
      )}

      {/* CSV template download hint */}
      <div className="mt-5 flex items-start gap-2 text-xs text-[var(--color-text-secondary)]">
        <FileText className="h-4 w-4 shrink-0 mt-0.5" aria-hidden />
        <p>
          Your CSV should have columns: <code className="bg-[var(--color-border)] px-1 py-0.5 rounded">date</code>,{' '}
          <code className="bg-[var(--color-border)] px-1 py-0.5 rounded">description</code>,{' '}
          <code className="bg-[var(--color-border)] px-1 py-0.5 rounded">amount</code>,{' '}
          and optionally <code className="bg-[var(--color-border)] px-1 py-0.5 rounded">category</code>,{' '}
          <code className="bg-[var(--color-border)] px-1 py-0.5 rounded">type</code> (INCOME/EXPENSE),{' '}
          <code className="bg-[var(--color-border)] px-1 py-0.5 rounded">notes</code>.
          Categories are auto-detected from description keywords if omitted.
        </p>
      </div>
    </div>
  );
}
