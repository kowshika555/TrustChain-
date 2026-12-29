import { NavLink, useLocation } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
  Blocks,
  Building2,
  Cpu,
  FileWarning,
  History,
  Home,
  LayoutDashboard,
  ScanSearch,
  Shield,
} from 'lucide-react';
import { NAV_ITEMS } from '../../lib/navigation';
import { cn } from '../../lib/utils';
import type { UserRole } from '../../types';

interface CommandDockProps {
  role: UserRole;
  showAllInPreview?: boolean;
}

function getNavIcon(id: string) {
  const cls = 'h-4 w-4 shrink-0';
  switch (id) {
    case 'home':
      return <Home className={cls} aria-hidden="true" />;
    case 'dashboard':
      return <LayoutDashboard className={cls} aria-hidden="true" />;
    case 'scanner':
      return <ScanSearch className={cls} aria-hidden="true" />;
    case 'history':
      return <History className={cls} aria-hidden="true" />;
    case 'reports':
      return <FileWarning className={cls} aria-hidden="true" />;
    case 'explorer':
      return <Blocks className={cls} aria-hidden="true" />;
    case 'ai-evidence':
      return <Cpu className={cls} aria-hidden="true" />;
    case 'organization':
      return <Building2 className={cls} aria-hidden="true" />;
    case 'admin':
      return <Shield className={cls} aria-hidden="true" />;
    default:
      return <Home className={cls} aria-hidden="true" />;
  }
}

export function CommandDock({ role, showAllInPreview = false }: CommandDockProps) {
  const location = useLocation();
  const visibleItems = showAllInPreview
    ? NAV_ITEMS
    : NAV_ITEMS.filter((item) => item.roles.includes(role));

  return (
    <nav
      aria-label="Primary navigation"
      className="fixed bottom-3 left-1/2 z-40 w-[calc(100%-1.5rem)] max-w-fit -translate-x-1/2 sm:bottom-5"
    >
      <div className="flex items-center gap-1 overflow-x-auto rounded-2xl border border-cyber-cyan/25 bg-bg-secondary/90 p-1.5 shadow-[0_12px_40px_rgba(0,0,0,0.6),0_0_0_1px_rgba(0,212,255,0.12)] backdrop-blur-xl">
        {visibleItems.map((item) => {
          const isActive =
            item.path === '/'
              ? location.pathname === '/'
              : location.pathname.startsWith(item.path);

          return (
            <NavLink
              key={item.id}
              to={item.path}
              aria-current={isActive ? 'page' : undefined}
              title={item.label}
              className={cn(
                'relative flex shrink-0 items-center gap-1.5 rounded-xl px-2.5 py-2 text-xs font-medium transition-colors sm:px-3',
                isActive
                  ? 'text-cyber-cyan'
                  : 'text-ink-secondary hover:text-ink-primary',
              )}
            >
              {isActive && (
                <motion.span
                  layoutId="tc-dock-active"
                  transition={{ type: 'spring', stiffness: 420, damping: 32 }}
                  className="absolute inset-0 -z-10 rounded-xl border border-cyber-cyan/40 bg-cyber-cyan/12 shadow-[0_0_16px_rgba(0,212,255,0.2)]"
                />
              )}
              {getNavIcon(item.id)}
              <span className="hidden lg:inline">{item.shortLabel}</span>
              <span className="sr-only lg:hidden">{item.label}</span>
            </NavLink>
          );
        })}
      </div>
    </nav>
  );
}
