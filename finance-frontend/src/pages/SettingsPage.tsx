import { useState, useEffect } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Moon, Sun, User, Lock, CreditCard, Plus, Pencil, Trash2 } from 'lucide-react';
import { Card } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { Modal } from '@/components/ui/Modal';
import { AccountForm } from '@/components/forms/AccountForm';
import { useAuth } from '@/contexts/AuthContext';
import { useAccounts, useCreateAccount, useUpdateAccount, useDeleteAccount, type Account } from '@/hooks/useAccounts';
import { useToast } from '@/contexts/ToastContext';
import { api, getApiError } from '@/lib/api';
import { cn } from '@/lib/cn';
import { useCurrency } from '@/hooks/useCurrency';

const profileSchema = z.object({
  name: z.string().min(2, 'Name must be at least 2 characters'),
  currency: z.string().length(3, '3-letter currency code'),
});

const passwordSchema = z.object({
  currentPassword: z.string().min(1, 'Enter your current password'),
  newPassword: z.string().min(8, 'New password must be at least 8 characters'),
  confirmNew: z.string(),
}).refine((d) => d.newPassword === d.confirmNew, {
  message: 'Passwords do not match',
  path: ['confirmNew'],
});

type ProfileValues = z.infer<typeof profileSchema>;
type PasswordValues = z.infer<typeof passwordSchema>;

export function SettingsPage() {
  const { user, updateUser } = useAuth();
  const { success, error: toastError } = useToast();
  const { format } = useCurrency();
  const { data: accounts = [] } = useAccounts();
  const createAccount = useCreateAccount();
  const updateAccount = useUpdateAccount();
  const deleteAccount = useDeleteAccount();

  const [theme, setTheme] = useState<'light' | 'dark'>(user?.theme ?? 'light');
  const [accountModalOpen, setAccountModalOpen] = useState(false);
  const [editingAccount, setEditingAccount] = useState<Account | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<Account | null>(null);

  // Apply theme to document
  useEffect(() => {
    document.documentElement.classList.toggle('dark', theme === 'dark');
  }, [theme]);

  const toggleTheme = async () => {
    const newTheme = theme === 'light' ? 'dark' : 'light';
    setTheme(newTheme);
    try {
      await api.put('/api/settings/profile', { theme: newTheme });
      updateUser({ theme: newTheme });
    } catch { /* non-critical */ }
  };

  // Profile form
  const profileForm = useForm<ProfileValues>({
    resolver: zodResolver(profileSchema),
    defaultValues: { name: user?.name ?? '', currency: user?.currency ?? 'INR' },
  });

  const onProfileSubmit = async (data: ProfileValues) => {
    try {
      const res = await api.put('/api/settings/profile', data);
      updateUser({ name: res.data.data.name, currency: res.data.data.currency });
      success('Profile updated');
    } catch (err) {
      toastError('Failed to update profile', getApiError(err).message);
    }
  };

  // Password form
  const passwordForm = useForm<PasswordValues>({ resolver: zodResolver(passwordSchema) });

  const onPasswordSubmit = async (data: PasswordValues) => {
    try {
      await api.put('/api/settings/password', { currentPassword: data.currentPassword, newPassword: data.newPassword });
      passwordForm.reset();
      success('Password changed');
    } catch (err) {
      const { message, fieldErrors } = getApiError(err);
      if (fieldErrors?.currentPassword) {
        passwordForm.setError('currentPassword', { message: fieldErrors.currentPassword[0] });
      } else {
        toastError('Failed to change password', message);
      }
    }
  };

  // Account handlers
  const handleCreateAccount = async (values: { name: string; type: 'CHECKING'|'SAVINGS'|'CREDIT'|'INVESTMENT'; currency: string; openingBalance: string }) => {
    try {
      await createAccount.mutateAsync(values);
      setAccountModalOpen(false);
      success('Account added');
    } catch (err) {
      toastError('Failed to add account', getApiError(err).message);
    }
  };

  const handleUpdateAccount = async (values: { name: string; type: 'CHECKING'|'SAVINGS'|'CREDIT'|'INVESTMENT'; currency: string; openingBalance: string }) => {
    if (!editingAccount) return;
    try {
      await updateAccount.mutateAsync({ id: editingAccount._id, ...values });
      setEditingAccount(null);
      success('Account updated');
    } catch (err) {
      toastError('Failed to update account', getApiError(err).message);
    }
  };

  const handleDeleteAccount = async () => {
    if (!deleteTarget) return;
    try {
      await deleteAccount.mutateAsync(deleteTarget._id);
      setDeleteTarget(null);
      success('Account removed');
    } catch (err) {
      toastError('Failed to remove account', getApiError(err).message);
    }
  };

  const ACCOUNT_TYPE_COLORS: Record<string, string> = {
    CHECKING: 'text-emerald',
    SAVINGS: 'text-gold',
    CREDIT: 'text-rust',
    INVESTMENT: 'text-slate',
  };

  return (
    <div className="p-6 max-w-2xl mx-auto">
      <div className="mb-6">
        <h1 className="text-2xl font-display font-bold text-[var(--color-text-primary)]">Settings</h1>
        <p className="text-sm text-[var(--color-text-secondary)] mt-0.5">Manage your account, appearance, and preferences</p>
      </div>

      {/* Appearance */}
      <Card className="mb-5">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            {theme === 'dark' ? <Moon className="h-5 w-5 text-gold" /> : <Sun className="h-5 w-5 text-gold" />}
            <div>
              <p className="text-sm font-semibold text-[var(--color-text-primary)]">Appearance</p>
              <p className="text-xs text-[var(--color-text-secondary)]">
                {theme === 'dark' ? 'Dark mode — ink navy background' : 'Light mode — parchment background'}
              </p>
            </div>
          </div>
          <button
            onClick={toggleTheme}
            className={cn(
              'relative h-6 w-11 rounded-full transition-colors',
              theme === 'dark' ? 'bg-emerald' : 'bg-[var(--color-border)]'
            )}
            role="switch"
            aria-checked={theme === 'dark'}
            aria-label="Toggle dark mode"
          >
            <span className={cn(
              'absolute top-0.5 left-0.5 h-5 w-5 rounded-full bg-white shadow transition-transform',
              theme === 'dark' ? 'translate-x-5' : 'translate-x-0'
            )} />
          </button>
        </div>
      </Card>

      {/* Profile */}
      <Card className="mb-5">
        <div className="flex items-center gap-2 mb-4">
          <User className="h-4 w-4 text-[var(--color-text-secondary)]" aria-hidden />
          <h2 className="text-sm font-semibold text-[var(--color-text-primary)]">Profile</h2>
        </div>
        <form onSubmit={profileForm.handleSubmit(onProfileSubmit)} noValidate className="flex flex-col gap-4">
          <Input label="Full name" error={profileForm.formState.errors.name?.message} {...profileForm.register('name')} />
          <Input label="Default currency" error={profileForm.formState.errors.currency?.message}
            {...profileForm.register('currency')} className="w-24 uppercase" maxLength={3} />
          <div>
            <Button type="submit" size="sm" isLoading={profileForm.formState.isSubmitting}>Save profile</Button>
          </div>
        </form>
      </Card>

      {/* Password */}
      <Card className="mb-5">
        <div className="flex items-center gap-2 mb-4">
          <Lock className="h-4 w-4 text-[var(--color-text-secondary)]" aria-hidden />
          <h2 className="text-sm font-semibold text-[var(--color-text-primary)]">Change Password</h2>
        </div>
        <form onSubmit={passwordForm.handleSubmit(onPasswordSubmit)} noValidate className="flex flex-col gap-4">
          <Input label="Current password" type="password" error={passwordForm.formState.errors.currentPassword?.message} {...passwordForm.register('currentPassword')} />
          <Input label="New password" type="password" error={passwordForm.formState.errors.newPassword?.message} {...passwordForm.register('newPassword')} />
          <Input label="Confirm new password" type="password" error={passwordForm.formState.errors.confirmNew?.message} {...passwordForm.register('confirmNew')} />
          <div>
            <Button type="submit" size="sm" isLoading={passwordForm.formState.isSubmitting}>Change password</Button>
          </div>
        </form>
      </Card>

      {/* Accounts */}
      <Card>
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-2">
            <CreditCard className="h-4 w-4 text-[var(--color-text-secondary)]" aria-hidden />
            <h2 className="text-sm font-semibold text-[var(--color-text-primary)]">Accounts</h2>
          </div>
          <Button size="sm" variant="secondary" leftIcon={<Plus className="h-3.5 w-3.5" />}
            onClick={() => { setEditingAccount(null); setAccountModalOpen(true); }}>
            Add
          </Button>
        </div>
        {accounts.length === 0 ? (
          <p className="text-sm text-[var(--color-text-secondary)] text-center py-4">
            No accounts yet. Add one to start tracking.
          </p>
        ) : (
          <ul className="divide-y divide-[var(--color-border)]">
            {accounts.map((a) => (
              <li key={a._id} className="flex items-center justify-between py-3 gap-3">
                <div>
                  <p className="text-sm font-medium text-[var(--color-text-primary)]">{a.name}</p>
                  <p className="text-xs text-[var(--color-text-secondary)] tabular">
                    <span className={cn('font-medium', ACCOUNT_TYPE_COLORS[a.type])}>{a.type}</span>
                    {' · '}Opening balance: {format(parseFloat(a.openingBalance))}
                  </p>
                </div>
                <div className="flex gap-1 shrink-0">
                  <button onClick={() => { setEditingAccount(a); setAccountModalOpen(true); }}
                    className="p-1.5 rounded text-[var(--color-text-secondary)] hover:text-[var(--color-text-primary)] hover:bg-[var(--color-border)] transition-colors"
                    aria-label={`Edit ${a.name}`}>
                    <Pencil className="h-3.5 w-3.5" />
                  </button>
                  <button onClick={() => setDeleteTarget(a)}
                    className="p-1.5 rounded text-[var(--color-text-secondary)] hover:text-rust hover:bg-rust/10 transition-colors"
                    aria-label={`Delete ${a.name}`}>
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              </li>
            ))}
          </ul>
        )}
      </Card>

      <Modal isOpen={accountModalOpen} onClose={() => { setAccountModalOpen(false); setEditingAccount(null); }}
        title={editingAccount ? 'Edit account' : 'Add account'} size="sm">
        <AccountForm
          defaultValues={editingAccount ?? undefined}
          onSubmit={editingAccount ? handleUpdateAccount : handleCreateAccount}
          onCancel={() => { setAccountModalOpen(false); setEditingAccount(null); }}
          isLoading={createAccount.isPending || updateAccount.isPending}
        />
      </Modal>

      <Modal isOpen={!!deleteTarget} onClose={() => setDeleteTarget(null)} title="Delete account" size="sm">
        <p className="text-sm text-[var(--color-text-secondary)] mb-5">
          Delete <strong className="text-[var(--color-text-primary)]">"{deleteTarget?.name}"</strong>? Transactions linked to this account will remain but be unlinked.
        </p>
        <div className="flex justify-end gap-2">
          <Button variant="secondary" onClick={() => setDeleteTarget(null)}>Cancel</Button>
          <Button variant="danger" onClick={handleDeleteAccount} isLoading={deleteAccount.isPending}>Delete</Button>
        </div>
      </Modal>
    </div>
  );
}
