import { Link } from 'react-router-dom';
import { LogIn, LogOut, Sparkles, UserCircle2, ZapOff } from 'lucide-react';
import { BrandMark, StatusBadge } from '../ui';
import { useMotionPreferences } from '../../lib/motion';
import { formatRoleLabel } from '../../lib/utils';
import type { UserRole } from '../../types';

interface TopBarProps {
  role: UserRole;
  userName?: string | null;
  onLogout?: () => void;
}

export function TopBar({ role, userName, onLogout }: TopBarProps) {
  const { reducedMotion, toggleReducedMotion } = useMotionPreferences();
  const isSignedIn = role !== 'guest';

  return (
    <header className="sticky top-0 z-40 px-3 pt-3 sm:px-6 sm:pt-4">
      <div className="mx-auto flex max-w-7xl items-center justify-between gap-3 rounded-2xl border border-cyber-cyan/20 bg-bg-secondary/80 px-4 py-2.5 shadow-glow backdrop-blur-xl">
        <Link
          to="/"
          className="rounded-xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyber-cyan"
          aria-label="TrustChain Home"
        >
          <BrandMark />
        </Link>

        <div className="flex items-center gap-2 sm:gap-3">
          <button
            type="button"
            onClick={toggleReducedMotion}
            aria-pressed={reducedMotion}
            title={reducedMotion ? 'Motion reduced — click to enable animations' : 'Animations enabled — click to reduce motion'}
            className="inline-flex items-center gap-1.5 rounded-xl border border-ink-secondary/20 bg-bg-elevated/70 px-2.5 py-1.5 text-xs font-medium text-ink-secondary transition-colors hover:border-cyber-cyan/40 hover:text-ink-primary"
          >
            {reducedMotion ? (
              <ZapOff className="h-3.5 w-3.5 text-cyber-warn" aria-hidden="true" />
            ) : (
              <Sparkles className="h-3.5 w-3.5 text-cyber-cyan" aria-hidden="true" />
            )}
            <span className="hidden md:inline">
              {reducedMotion ? 'Motion: Reduced' : 'Motion: Full'}
            </span>
          </button>

          <StatusBadge
            tone={isSignedIn ? 'cyan' : 'neutral'}
            label={isSignedIn && userName ? `${userName} · ${formatRoleLabel(role)}` : formatRoleLabel(role)}
            icon={isSignedIn ? 'shield-check' : 'shield-question'}
            className="hidden sm:inline-flex"
          />

          <Link
            to="/profile"
            className="inline-flex h-9 w-9 items-center justify-center rounded-xl border border-ink-secondary/20 bg-bg-elevated/70 text-ink-secondary transition-colors hover:border-cyber-cyan/40 hover:text-ink-primary"
            aria-label="Profile and settings"
            title="Profile and settings"
          >
            <UserCircle2 className="h-4.5 w-4.5" aria-hidden="true" />
          </Link>

          {isSignedIn && onLogout ? (
            <button
              type="button"
              onClick={onLogout}
              className="inline-flex items-center gap-1.5 rounded-xl border border-ink-secondary/30 bg-bg-elevated/70 px-3 py-1.5 text-xs font-semibold text-ink-primary transition-colors hover:border-cyber-threat/50 hover:text-cyber-threat"
            >
              <LogOut className="h-3.5 w-3.5" aria-hidden="true" />
              <span className="hidden sm:inline">Sign out</span>
            </button>
          ) : (
            <Link
              to="/auth"
              className="inline-flex items-center gap-1.5 rounded-xl border border-cyber-cyan/45 bg-cyber-cyan/15 px-3 py-1.5 text-xs font-semibold text-cyber-cyan transition-all hover:bg-cyber-cyan/25"
            >
              <LogIn className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Sign in</span>
            </Link>
          )}
        </div>
      </div>
    </header>
  );
}
