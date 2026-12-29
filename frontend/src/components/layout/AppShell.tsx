import type { ReactNode } from 'react';
import { motion } from 'framer-motion';
import { useLocation, useNavigate } from 'react-router-dom';
import { TopBar } from './TopBar';
import { CommandDock } from './CommandDock';
import { useAuth } from '../../lib/auth';

interface AppShellProps {
  children: ReactNode;
}

export function AppShell({ children }: AppShellProps) {
  const location = useLocation();
  const navigate = useNavigate();
  const { user, role, logout } = useAuth();

  async function handleLogout() {
    await logout();
    navigate('/');
  }

  return (
    <div className="relative flex min-h-screen flex-col bg-bg text-ink-primary">
      {/* Skip link for keyboard navigation */}
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-50 focus:rounded-xl focus:bg-cyber-cyan focus:px-4 focus:py-2 focus:text-sm focus:font-semibold focus:text-bg"
      >
        Skip to main content
      </a>

      {/* Subtle Midnight Cyber space-monitoring backdrop */}
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 -z-10 bg-hero-radial"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 -z-10 tc-grid-backdrop opacity-50"
      />

      <TopBar role={role} userName={user?.name} onLogout={handleLogout} />

      <main
        id="main-content"
        tabIndex={-1}
        className="mx-auto w-full max-w-7xl flex-1 px-4 pb-28 pt-6 focus:outline-none sm:px-6 sm:pt-8"
      >
        <motion.div
          key={location.pathname}
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.22, ease: 'easeOut' }}
        >
          {children}
        </motion.div>
      </main>

      <footer className="mx-auto w-full max-w-7xl px-4 pb-24 text-center text-xs text-ink-secondary/75 sm:px-6">
        <div className="border-t border-ink-secondary/10 pt-5">
          TrustChain — Cyber Threat Intelligence &amp; Phishing Protection Platform · Phase 3 Auth &amp; RBAC
        </div>
      </footer>

      <CommandDock role={role} />
    </div>
  );
}
