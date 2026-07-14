import { useState, useRef, useCallback } from 'react';
import { Camera, Upload, X, Loader2, AlertCircle, CheckCircle2, ImageIcon } from 'lucide-react';
import { cn } from '@/lib/cn';
import { api, getApiError } from '@/lib/api';
import { Button } from './Button';

export interface OcrResult {
  date?: string;
  description?: string;
  amount?: string;
  type?: 'INCOME' | 'EXPENSE';
  rawText: string;
  confidence: number;
}

interface ScreenshotUploadProps {
  onResult: (result: OcrResult) => void;
  onCancel: () => void;
}

type UploadState = 'idle' | 'processing' | 'done' | 'error';

export function ScreenshotUpload({ onResult, onCancel }: ScreenshotUploadProps) {
  const [state, setState] = useState<UploadState>('idle');
  const [preview, setPreview] = useState<string | null>(null);
  const [file, setFile] = useState<File | null>(null);
  const [isDragging, setIsDragging] = useState(false);
  const [result, setResult] = useState<OcrResult | null>(null);
  const [error, setError] = useState('');
  const [showRaw, setShowRaw] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleFile = useCallback((f: File) => {
    if (!f.type.startsWith('image/')) {
      setError('Please upload an image file (JPEG, PNG, WebP, or BMP).');
      return;
    }
    if (f.size > 15 * 1024 * 1024) {
      setError('Image is too large. Max size is 15 MB.');
      return;
    }
    setError('');
    setFile(f);
    setResult(null);
    setState('idle');
    const reader = new FileReader();
    reader.onload = (e) => setPreview(e.target?.result as string);
    reader.readAsDataURL(f);
  }, []);

  const handleDrop = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
    const dropped = e.dataTransfer.files[0];
    if (dropped) handleFile(dropped);
  }, [handleFile]);

  const handlePaste = useCallback((e: React.ClipboardEvent) => {
    const item = Array.from(e.clipboardData.items).find(i => i.type.startsWith('image/'));
    if (item) {
      const pasted = item.getAsFile();
      if (pasted) handleFile(pasted);
    }
  }, [handleFile]);

  const runOcr = async () => {
    if (!file) return;
    setState('processing');
    setError('');
    const formData = new FormData();
    formData.append('file', file);
    try {
      const res = await api.post('/api/imports/screenshot', formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });
      const data = res.data.data as OcrResult;
      setResult(data);
      setState('done');
    } catch (err) {
      setError(getApiError(err).message);
      setState('error');
    }
  };

  const useResult = () => {
    if (result) onResult(result);
  };

  const reset = () => {
    setFile(null);
    setPreview(null);
    setResult(null);
    setState('idle');
    setError('');
    setShowRaw(false);
  };

  return (
    <div className="flex flex-col gap-4" onPaste={handlePaste}>
      {/* Header */}
      <div className="flex items-center gap-2 pb-3 border-b border-[var(--color-border)]">
        <Camera className="h-4 w-4 text-emerald" aria-hidden />
        <p className="text-sm font-semibold text-[var(--color-text-primary)]">
          Scan transaction screenshot
        </p>
      </div>

      <p className="text-xs text-[var(--color-text-secondary)]">
        Upload a screenshot of a bank SMS, UPI receipt, e-commerce order, or any payment confirmation.
        The app will extract the transaction details automatically.
      </p>

      {/* Drop zone */}
      {!preview ? (
        <div
          className={cn(
            'relative rounded-lg border-2 border-dashed p-8 text-center transition-colors cursor-pointer',
            isDragging
              ? 'border-emerald bg-emerald/5'
              : 'border-[var(--color-border)] hover:border-emerald/50'
          )}
          onDragOver={e => { e.preventDefault(); setIsDragging(true); }}
          onDragLeave={() => setIsDragging(false)}
          onDrop={handleDrop}
          onClick={() => fileInputRef.current?.click()}
          role="button"
          tabIndex={0}
          aria-label="Upload transaction screenshot"
          onKeyDown={e => e.key === 'Enter' && fileInputRef.current?.click()}
        >
          <input
            ref={fileInputRef}
            type="file"
            accept="image/*"
            onChange={e => { const f = e.target.files?.[0]; if (f) handleFile(f); }}
            className="sr-only"
          />
          <ImageIcon className="h-10 w-10 mx-auto mb-3 text-[var(--color-text-secondary)]" aria-hidden />
          <p className="text-sm font-medium text-[var(--color-text-primary)]">
            Drop screenshot here
          </p>
          <p className="text-xs text-[var(--color-text-secondary)] mt-1">
            or click to browse · also supports Ctrl+V paste
          </p>
          <p className="text-xs text-[var(--color-text-secondary)] mt-0.5">
            JPEG · PNG · WebP · BMP — max 15 MB
          </p>
        </div>
      ) : (
        /* Preview + OCR result */
        <div className="flex flex-col gap-3">
          {/* Image preview */}
          <div className="relative rounded-lg overflow-hidden border border-[var(--color-border)] bg-[var(--color-surface)]">
            <img
              src={preview}
              alt="Transaction screenshot preview"
              className="w-full max-h-56 object-contain"
            />
            {state !== 'processing' && (
              <button
                onClick={reset}
                className="absolute top-2 right-2 p-1 rounded-full bg-[var(--color-surface-raised)] border border-[var(--color-border)] text-[var(--color-text-secondary)] hover:text-rust transition-colors"
                aria-label="Remove image"
              >
                <X className="h-4 w-4" />
              </button>
            )}
            {state === 'processing' && (
              <div className="absolute inset-0 bg-black/40 flex flex-col items-center justify-center gap-2">
                <Loader2 className="h-8 w-8 text-white animate-spin" />
                <p className="text-white text-sm font-medium">Reading text…</p>
              </div>
            )}
          </div>

          {/* OCR result fields */}
          {state === 'done' && result && (
            <div className="rounded-lg border border-emerald/30 bg-emerald/5 p-4 flex flex-col gap-3">
              <div className="flex items-center gap-2">
                <CheckCircle2 className="h-4 w-4 text-emerald shrink-0" />
                <p className="text-xs font-semibold text-emerald">
                  Text extracted — confidence {result.confidence}%
                </p>
              </div>

              <div className="grid grid-cols-2 gap-3 text-xs">
                {result.date && (
                  <div>
                    <p className="font-medium text-[var(--color-text-secondary)] uppercase tracking-wide mb-0.5">Date</p>
                    <p className="text-[var(--color-text-primary)] tabular font-medium">{result.date}</p>
                  </div>
                )}
                {result.amount && (
                  <div>
                    <p className="font-medium text-[var(--color-text-secondary)] uppercase tracking-wide mb-0.5">Amount</p>
                    <p className="text-[var(--color-text-primary)] tabular font-medium">₹{result.amount}</p>
                  </div>
                )}
                {result.description && (
                  <div className="col-span-2">
                    <p className="font-medium text-[var(--color-text-secondary)] uppercase tracking-wide mb-0.5">Description</p>
                    <p className="text-[var(--color-text-primary)]">{result.description}</p>
                  </div>
                )}
                {result.type && (
                  <div>
                    <p className="font-medium text-[var(--color-text-secondary)] uppercase tracking-wide mb-0.5">Type</p>
                    <span className={cn(
                      'inline-flex px-2 py-0.5 rounded-full text-xs font-semibold',
                      result.type === 'INCOME' ? 'bg-emerald/10 text-emerald' : 'bg-rust/10 text-rust'
                    )}>
                      {result.type}
                    </span>
                  </div>
                )}
              </div>

              {/* Raw OCR text toggle */}
              <button
                onClick={() => setShowRaw(v => !v)}
                className="text-xs text-[var(--color-text-secondary)] hover:text-[var(--color-text-primary)] text-left underline underline-offset-2"
              >
                {showRaw ? 'Hide' : 'Show'} raw OCR text
              </button>
              {showRaw && (
                <pre className="text-xs bg-[var(--color-surface)] border border-[var(--color-border)] rounded p-3 overflow-auto max-h-28 text-[var(--color-text-secondary)] whitespace-pre-wrap">
                  {result.rawText}
                </pre>
              )}
            </div>
          )}

          {/* Error */}
          {state === 'error' && error && (
            <div className="flex items-start gap-2 rounded-lg border border-rust/30 bg-rust/5 p-3">
              <AlertCircle className="h-4 w-4 text-rust shrink-0 mt-0.5" />
              <div>
                <p className="text-xs font-semibold text-rust">OCR failed</p>
                <p className="text-xs text-[var(--color-text-secondary)] mt-0.5">{error}</p>
              </div>
            </div>
          )}
        </div>
      )}

      {/* General error (no preview) */}
      {error && !preview && (
        <p className="text-xs text-rust flex items-center gap-1.5">
          <AlertCircle className="h-3.5 w-3.5 shrink-0" />
          {error}
        </p>
      )}

      {/* Action buttons */}
      <div className="flex items-center justify-between gap-2 pt-2 border-t border-[var(--color-border)]">
        <Button variant="ghost" size="sm" onClick={onCancel}>Cancel</Button>
        <div className="flex gap-2">
          {preview && state !== 'processing' && state !== 'done' && (
            <Button size="sm" onClick={runOcr} leftIcon={<Camera className="h-3.5 w-3.5" />}>
              Extract text
            </Button>
          )}
          {state === 'done' && result && (
            <>
              <Button variant="secondary" size="sm" onClick={runOcr}
                leftIcon={<Upload className="h-3.5 w-3.5" />}>
                Re-scan
              </Button>
              <Button size="sm" onClick={useResult}
                leftIcon={<CheckCircle2 className="h-3.5 w-3.5" />}>
                Use these details
              </Button>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
