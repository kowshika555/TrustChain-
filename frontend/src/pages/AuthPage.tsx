import { useState, type FormEvent } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { ShieldCheck, UserPlus, LogIn } from 'lucide-react';
import { Button, GlassCard, Input, PageHeader, StatusBadge } from '../components/ui';
import { useAuth } from '../lib/auth';
import { ApiError } from '../lib/api';

type AuthMode = 'login' | 'register';

export function AuthPage() {
  const navigate = useNavigate();
  const location = useLocation();
  const { login, register, isAuthenticated, user } = useAuth();

  const initialMode: AuthMode = location.pathname === '/register' ? 'register' : 'login';
  const [mode, setMode] = useState<AuthMode>(initialMode);
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const redirectTo =
    (location.state as { from?: string } | null)?.from ?? '/dashboard';

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setError(null);
    setSubmitting(true);
    try {
      if (mode === 'login') {
        await login(email.trim(), password);
      } else {
        await register(name.trim(), email.trim(), password);
      }
      navigate(redirectTo, { replace: true });
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Authentication failed. Please try again.');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="mx-auto max-w-xl space-y-6">
      <PageHeader
        eyebrow="Authentication"
        title={mode === 'login' ? 'Sign in to TrustChain' : 'Create a User Account'}
        description="Server-verified JWT authentication with role-based access control."
        badge={
          <StatusBadge
            tone="cyan"
            icon="shield-check"
            label="RBAC enforced server-side"
          />
        }
      />

      {isAuthenticated && user && (
        <GlassCard variant="calm" className="flex flex-wrap items-center justify-between gap-3">
          <div className="text-sm">
            <p className="font-medium text-ink-primary">Signed in as {user.name}</p>
            <p className="text-xs text-ink-secondary">{user.email} · {user.role}</p>
          </div>
          <Button size="sm" onClick={() => navigate('/profile')}>
            Open Profile
          </Button>
        </GlassCard>
      )}

      <GlassCard variant="calm" className="space-y-6">
        <div
          role="tablist"
          aria-label="Authentication mode"
          className="grid grid-cols-2 gap-1 rounded-xl border border-ink-secondary/20 bg-bg-secondary p-1"
        >
          <button
            type="button"
            role="tab"
            aria-selected={mode === 'login'}
            onClick={() => {
              setMode('login');
              setError(null);
            }}
            className={`inline-flex items-center justify-center gap-2 rounded-lg px-3 py-2 text-sm font-medium transition-colors ${
              mode === 'login'
                ? 'bg-bg-elevated text-cyber-cyan shadow-sm'
                : 'text-ink-secondary hover:text-ink-primary'
            }`}
          >
            <LogIn className="h-4 w-4" aria-hidden="true" />
            Sign in
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={mode === 'register'}
            onClick={() => {
              setMode('register');
              setError(null);
            }}
            className={`inline-flex items-center justify-center gap-2 rounded-lg px-3 py-2 text-sm font-medium transition-colors ${
              mode === 'register'
                ? 'bg-bg-elevated text-cyber-cyan shadow-sm'
                : 'text-ink-secondary hover:text-ink-primary'
            }`}
          >
            <UserPlus className="h-4 w-4" aria-hidden="true" />
            Register
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          {mode === 'register' && (
            <Input
              id="auth-name"
              label="Full name"
              type="text"
              required
              minLength={2}
              autoComplete="name"
              placeholder="Alex Mercer"
              value={name}
              onChange={(e) => setName(e.target.value)}
            />
          )}

          <Input
            id="auth-email"
            label="Email address"
            type="email"
            required
            autoComplete="email"
            placeholder="analyst@example.com"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
          />

          <Input
            id="auth-password"
            label="Password"
            type="password"
            required
            minLength={mode === 'register' ? 8 : 1}
            autoComplete={mode === 'login' ? 'current-password' : 'new-password'}
            placeholder={mode === 'register' ? 'Minimum 8 characters' : 'Enter your password'}
            value={password}
            onChange={(e) => setPassword(e.target.value)}
          />

          {error && (
            <div
              role="alert"
              className="rounded-xl border border-cyber-threat/40 bg-cyber-threat/10 px-3.5 py-2.5 text-sm text-cyber-threat"
            >
              {error}
            </div>
          )}

          <Button type="submit" loading={submitting} className="w-full" size="lg">
            {mode === 'login' ? 'Sign in' : 'Create User account'}
          </Button>
        </form>

        <div className="flex items-start gap-2.5 rounded-xl border border-ink-secondary/15 bg-bg-secondary/70 p-3.5 text-xs leading-relaxed text-ink-secondary">
          <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-cyber-cyan" aria-hidden="true" />
          <p>
            Public registration creates standard <strong className="text-ink-primary">User</strong>{' '}
            accounts only. Organization accounts are created or approved by a Super Admin, and
            Super Admin accounts are provisioned exclusively through the server-side seed script.
          </p>
        </div>
      </GlassCard>
    </div>
  );
}
