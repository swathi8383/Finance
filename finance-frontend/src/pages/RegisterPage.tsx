import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { TrendingUp } from 'lucide-react';
import { useAuth, getApiError } from '@/contexts/AuthContext';
import { Input } from '@/components/ui/Input';
import { Button } from '@/components/ui/Button';
import { GoogleSignInButton } from '@/components/ui/GoogleSignInButton';

const schema = z.object({
  name: z.string().min(2, 'Name must be at least 2 characters'),
  email: z.string().email('Enter a valid email address'),
  password: z.string().min(8, 'Password must be at least 8 characters'),
  confirmPassword: z.string(),
}).refine((d) => d.password === d.confirmPassword, {
  message: 'Passwords do not match',
  path: ['confirmPassword'],
});
type FormValues = z.infer<typeof schema>;

export function RegisterPage() {
  const { register: authRegister, loginWithToken } = useAuth();
  const navigate = useNavigate();
  const [serverError, setServerError] = useState('');

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const { register, handleSubmit, formState: { errors, isSubmitting } } = (useForm as any)({
    resolver: zodResolver(schema),
  });

  const onSubmit = async (data: FormValues) => {
    setServerError('');
    try {
      await authRegister(data.name, data.email, data.password);
      navigate('/dashboard', { replace: true });
    } catch (err) {
      const { message, fieldErrors } = getApiError(err);
      if (fieldErrors?.email) setServerError(fieldErrors.email[0]);
      else setServerError(message);
    }
  };

  const handleGoogleSuccess = (data: { token: string; user: Record<string, unknown> }) => {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    loginWithToken(data.token, data.user as any);
    navigate('/dashboard', { replace: true });
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-[var(--color-surface)] p-4">
      <div className="w-full max-w-md">
        {/* Logo */}
        <div className="flex items-center justify-center gap-2 mb-8">
          <TrendingUp className="h-7 w-7 text-emerald" aria-hidden />
          <span className="font-display text-2xl font-bold text-[var(--color-text-primary)]">
            FinanceDash
          </span>
        </div>

        <div className="rounded-[var(--radius-card)] bg-[var(--color-surface-raised)] border border-[var(--color-border)] p-8">
          <h1 className="text-xl font-semibold text-[var(--color-text-primary)] mb-1">Create account</h1>
          <p className="text-sm text-[var(--color-text-secondary)] mb-6">
            Start tracking your finances in seconds.
          </p>

          {serverError && (
            <div role="alert" className="mb-4 rounded-md bg-rust/10 border border-rust/30 px-4 py-3 text-sm text-rust">
              {serverError}
            </div>
          )}

          {/* Google Sign-Up */}
          <GoogleSignInButton
            label="Sign up with Google"
            onSuccess={handleGoogleSuccess}
            onError={setServerError}
            className="mb-4"
          />

          {/* Divider */}
          <div className="flex items-center gap-3 mb-4">
            <div className="flex-1 h-px bg-[var(--color-border)]" />
            <span className="text-xs text-[var(--color-text-secondary)]">or sign up with email</span>
            <div className="flex-1 h-px bg-[var(--color-border)]" />
          </div>

          {/* Email form */}
          <form onSubmit={handleSubmit(onSubmit)} noValidate className="flex flex-col gap-4">
            <Input label="Full name" type="text" autoComplete="name" placeholder="Alex Johnson"
              error={errors.name?.message} {...register('name')} />
            <Input label="Email" type="email" autoComplete="email" placeholder="you@example.com"
              error={errors.email?.message} {...register('email')} />
            <Input label="Password" type="password" autoComplete="new-password" placeholder="Min. 8 characters"
              error={errors.password?.message} {...register('password')} />
            <Input label="Confirm password" type="password" autoComplete="new-password" placeholder="••••••••"
              error={errors.confirmPassword?.message} {...register('confirmPassword')} />
            <Button type="submit" size="lg" isLoading={isSubmitting} className="mt-2 w-full">
              Create account
            </Button>
          </form>

          <p className="mt-6 text-center text-sm text-[var(--color-text-secondary)]">
            Already have an account?{' '}
            <Link to="/login" className="text-emerald font-medium hover:underline">Sign in</Link>
          </p>
        </div>
      </div>
    </div>
  );
}
