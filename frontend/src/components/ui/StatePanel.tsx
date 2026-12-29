import type { ReactNode } from 'react';
import { AlertCircle, Inbox, Loader2, PlugZap } from 'lucide-react';
import { GlassCard } from './GlassCard';
import { cn } from '../../lib/utils';

type StateKind = 'loading' | 'empty' | 'error' | 'unconfigured';

interface StatePanelProps {
  kind: StateKind;
  title: string;
  description: string;
  action?: ReactNode;
  className?: string;
}

const iconConfig: Record<StateKind, { icon: ReactNode; ring: string }> = {
  loading: {
    icon: <Loader2 className="h-5 w-5 animate-spin text-cyber-cyan" aria-hidden="true" />,
    ring: 'border-cyber-cyan/35 bg-cyber-cyan/10',
  },
  empty: {
    icon: <Inbox className="h-5 w-5 text-ink-secondary" aria-hidden="true" />,
    ring: 'border-ink-secondary/30 bg-bg-elevated/80',
  },
  error: {
    icon: <AlertCircle className="h-5 w-5 text-cyber-threat" aria-hidden="true" />,
    ring: 'border-cyber-threat/40 bg-cyber-threat/10',
  },
  unconfigured: {
    icon: <PlugZap className="h-5 w-5 text-cyber-warn" aria-hidden="true" />,
    ring: 'border-cyber-warn/40 bg-cyber-warn/10',
  },
};

export function StatePanel({ kind, title, description, action, className }: StatePanelProps) {
  const { icon, ring } = iconConfig[kind];
  return (
    <GlassCard
      variant="calm"
      role={kind === 'error' ? 'alert' : 'status'}
      className={cn(
        'flex flex-col items-center justify-center px-6 py-12 text-center',
        className,
      )}
    >
      <div className={cn('mb-4 flex h-12 w-12 items-center justify-center rounded-2xl border', ring)}>
        {icon}
      </div>
      <h3 className="font-heading text-base font-semibold text-ink-primary">{title}</h3>
      <p className="mt-1.5 max-w-md text-sm leading-relaxed text-ink-secondary">{description}</p>
      {action && <div className="mt-5 flex flex-wrap items-center justify-center gap-3">{action}</div>}
    </GlassCard>
  );
}
