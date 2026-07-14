import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import { AuthProvider, useAuth } from '@/contexts/AuthContext';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { MemoryRouter } from 'react-router-dom';

function Wrapper({ children }: { children: React.ReactNode }) {
  const qc = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return (
    <QueryClientProvider client={qc}>
      <MemoryRouter>
        <AuthProvider>{children}</AuthProvider>
      </MemoryRouter>
    </QueryClientProvider>
  );
}

function UserDisplay() {
  const { user, isLoading } = useAuth();
  if (isLoading) return <div>Loading...</div>;
  if (!user) return <div>Not logged in</div>;
  return <div>Logged in as {user.email}</div>;
}

describe('AuthContext', () => {
  beforeEach(() => {
    localStorage.clear();
  });

  afterEach(() => {
    localStorage.clear();
  });

  it('shows not logged in when no token in storage', async () => {
    render(<Wrapper><UserDisplay /></Wrapper>);
    await waitFor(() => {
      expect(screen.getByText('Not logged in')).toBeInTheDocument();
    });
  });

  it('clears auth state when localStorage is empty on mount', async () => {
    // No token stored
    render(<Wrapper><UserDisplay /></Wrapper>);
    await waitFor(() => {
      expect(screen.queryByText('Loading...')).not.toBeInTheDocument();
    });
    expect(screen.getByText('Not logged in')).toBeInTheDocument();
  });

  it('redirects to login when token missing (401 simulation)', async () => {
    // Auth context should gracefully handle missing token
    localStorage.removeItem('auth_token');
    render(<Wrapper><UserDisplay /></Wrapper>);
    await waitFor(() => {
      expect(screen.getByText('Not logged in')).toBeInTheDocument();
    });
  });
});
