import { useEffect } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { TrendingUp, Loader2 } from 'lucide-react';
import { useAuth } from '@/contexts/AuthContext';

/**
 * Landing page for the Google OAuth redirect flow.
 * The backend redirects here with ?token=...&user=...
 * We persist them via loginWithToken (sets both localStorage AND React state)
 * then navigate to /dashboard.
 */
export function GoogleSuccessPage() {
  const [params] = useSearchParams();
  const navigate = useNavigate();
  const { loginWithToken } = useAuth();

  useEffect(() => {
    const token = params.get('token');
    const userRaw = params.get('user');
    const error = params.get('error');

    if (error) {
      navigate(`/login?error=${encodeURIComponent(decodeURIComponent(error))}`, { replace: true });
      return;
    }

    if (!token || !userRaw) {
      navigate('/login?error=Google+sign-in+failed', { replace: true });
      return;
    }

    try {
      const user = JSON.parse(decodeURIComponent(userRaw));
      // loginWithToken sets both localStorage AND React state atomically
      loginWithToken(token, user);
      navigate('/dashboard', { replace: true });
    } catch {
      navigate('/login?error=Failed+to+process+Google+sign-in', { replace: true });
    }
  }, [params, navigate, loginWithToken]);

  return (
    <div className="min-h-screen flex flex-col items-center justify-center gap-4 bg-[var(--color-surface)]">
      <div className="flex items-center gap-2">
        <TrendingUp className="h-6 w-6 text-emerald" />
        <span className="font-display text-xl font-bold text-[var(--color-text-primary)]">FinanceDash</span>
      </div>
      <Loader2 className="h-6 w-6 text-emerald animate-spin" />
      <p className="text-sm text-[var(--color-text-secondary)]">Signing you in with Google…</p>
    </div>
  );
}
