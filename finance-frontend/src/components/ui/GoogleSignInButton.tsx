import { useState } from 'react';
import { useGoogleLogin } from '@react-oauth/google';
import { Loader2 } from 'lucide-react';
import { api, getApiError } from '@/lib/api';
import { cn } from '@/lib/cn';

interface GoogleSignInButtonProps {
  onSuccess: (data: { token: string; user: Record<string, unknown> }) => void;
  onError: (message: string) => void;
  label?: string;
  className?: string;
}

export function GoogleSignInButton({
  onSuccess,
  onError,
  label = 'Continue with Google',
  className,
}: GoogleSignInButtonProps) {
  const [isLoading, setIsLoading] = useState(false);

  const login = useGoogleLogin({
    flow: 'implicit',

    onSuccess: async (tokenResponse) => {
      try {
        // Step 1 — fetch user profile from Google with the access token
        const userInfoRes = await fetch('https://www.googleapis.com/oauth2/v3/userinfo', {
          headers: { Authorization: `Bearer ${tokenResponse.access_token}` },
        });

        if (!userInfoRes.ok) throw new Error('Could not fetch your Google profile. Try again.');

        const googleUser = await userInfoRes.json() as {
          sub: string;
          email: string;
          name: string;
          email_verified: boolean;
        };

        if (!googleUser.email_verified) {
          onError('Your Google account email is not verified. Verify it in Google, then try again.');
          setIsLoading(false);
          return;
        }

        // Step 2 — send to backend; get back our own JWT
        const res = await api.post('/api/auth/google/userinfo', {
          sub: googleUser.sub,
          email: googleUser.email,
          name: googleUser.name,
          emailVerified: googleUser.email_verified,
        });

        onSuccess(res.data.data);
      } catch (err) {
        const msg = getApiError(err).message;
        // "Network Error" means backend is unreachable
        if (msg === 'Network Error' || msg.toLowerCase().includes('network')) {
          onError('Cannot reach the server. Make sure the backend is running on port 5000.');
        } else {
          onError(msg || 'Google sign-in failed. Please try again.');
        }
      } finally {
        setIsLoading(false);
      }
    },

    onError: (error) => {
      setIsLoading(false);
      const code = String(error.error ?? '');
      // Silent — user just closed the popup
      if (code === 'popup_closed_by_user' || code === 'access_denied') return;
      onError('Google sign-in failed. Make sure pop-ups are allowed for this site.');
    },

    // Handles non-OAuth errors like popup_blocked, popup_closed
    onNonOAuthError: (error) => {
      setIsLoading(false);
      if (error.type === 'popup_closed') return; // silent
      if (error.type === 'popup_failed_to_open') {
        onError('Pop-up was blocked. Allow pop-ups for this site in your browser and try again.');
        return;
      }
      onError('Google sign-in could not open. Try again.');
    },
  });

  const handleClick = () => {
    setIsLoading(true);
    try {
      login();
    } catch {
      // login() itself might throw if client ID is missing
      setIsLoading(false);
      onError('Google sign-in is not configured. Set VITE_GOOGLE_CLIENT_ID in your .env file.');
    }
  };

  return (
    <button
      type="button"
      onClick={handleClick}
      disabled={isLoading}
      className={cn(
        'w-full flex items-center justify-center gap-3 h-10 px-4 rounded-md border',
        'border-[var(--color-border)] bg-[var(--color-surface)]',
        'text-sm font-medium text-[var(--color-text-primary)]',
        'hover:bg-[var(--color-surface-raised)] transition-colors',
        'focus-visible:outline-2 focus-visible:outline-emerald focus-visible:outline-offset-2',
        'disabled:opacity-50 disabled:pointer-events-none',
        className
      )}
      aria-label={label}
    >
      {isLoading ? (
        <Loader2 className="h-4 w-4 animate-spin text-[var(--color-text-secondary)]" aria-hidden />
      ) : (
        // Official Google "G" logo
        <svg width="18" height="18" viewBox="0 0 18 18" aria-hidden="true">
          <path fill="#4285F4" d="M17.64 9.2c0-.637-.057-1.251-.164-1.84H9v3.481h4.844c-.209 1.125-.843 2.078-1.796 2.717v2.258h2.908c1.702-1.567 2.684-3.874 2.684-6.615z"/>
          <path fill="#34A853" d="M9 18c2.43 0 4.467-.806 5.956-2.18l-2.908-2.259c-.806.54-1.837.86-3.048.86-2.344 0-4.328-1.584-5.036-3.711H.957v2.332A8.997 8.997 0 0 0 9 18z"/>
          <path fill="#FBBC05" d="M3.964 10.71A5.41 5.41 0 0 1 3.682 9c0-.593.102-1.17.282-1.71V4.958H.957A8.996 8.996 0 0 0 0 9c0 1.452.348 2.827.957 4.042l3.007-2.332z"/>
          <path fill="#EA4335" d="M9 3.58c1.321 0 2.508.454 3.44 1.345l2.582-2.58C13.463.891 11.426 0 9 0A8.997 8.997 0 0 0 .957 4.958L3.964 6.29C4.672 4.163 6.656 3.58 9 3.58z"/>
        </svg>
      )}
      <span>{isLoading ? 'Signing in…' : label}</span>
    </button>
  );
}
