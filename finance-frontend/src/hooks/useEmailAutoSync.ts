import { useEffect, useRef } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { api } from '@/lib/api';
import { useAuth } from '@/contexts/AuthContext';

/**
 * Runs once per session when the user loads the dashboard.
 * If IMAP credentials are saved and autoSync is enabled,
 * silently fetches new invoice emails and auto-attaches them to transactions.
 * Shows no UI — results appear as linked invoices in the ledger.
 */
export function useEmailAutoSync() {
  const { user } = useAuth();
  const qc = useQueryClient();
  const hasSynced = useRef(false);

  useEffect(() => {
    if (!user || hasSynced.current) return;
    hasSynced.current = true;

    // Run in background — don't block or show loading state
    const runSync = async () => {
      try {
        const cfgRes = await api.get('/api/email-config');
        const cfg = cfgRes.data.data;

        if (!cfg.configured || !cfg.autoSync) return;

        // Only auto-sync if it's been at least 1 hour since last sync
        if (cfg.lastFetchedAt) {
          const hoursSince = (Date.now() - new Date(cfg.lastFetchedAt).getTime()) / 3600000;
          if (hoursSince < 1) return;
        }

        const syncRes = await api.post('/api/email-config/sync');
        const { matched, newCategories } = syncRes.data.data;

        if (matched > 0 || (newCategories && newCategories.length > 0)) {
          // Refresh transactions and analytics silently
          qc.invalidateQueries({ queryKey: ['transactions'] });
          qc.invalidateQueries({ queryKey: ['analytics'] });
          qc.invalidateQueries({ queryKey: ['categories'] });
          console.log(`📧 Auto-synced: ${matched} invoice(s) matched${newCategories?.length ? `, ${newCategories.length} new categor${newCategories.length === 1 ? 'y' : 'ies'} created` : ''}`);
        }
      } catch {
        // Silent failure — auto-sync is best-effort
      }
    };

    // Small delay so the dashboard loads first
    const timer = setTimeout(runSync, 3000);
    return () => clearTimeout(timer);
  }, [user, qc]);
}
