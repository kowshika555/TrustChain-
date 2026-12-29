import {
  AlertTriangle,
  CheckCircle2,
  Clock,
  HelpCircle,
  ShieldAlert,
  ShieldCheck,
  ShieldQuestion,
  XCircle,
  Slash,
} from 'lucide-react';
import type { IntegrationStatus, ReportStatus, VerdictLevel } from '../../types';
import { cn } from '../../lib/utils';

type BadgeTone = 'safe' | 'warn' | 'threat' | 'cyan' | 'purple' | 'neutral';

interface StatusBadgeProps {
  tone: BadgeTone;
  label: string;
  icon?: 'shield-check' | 'shield-alert' | 'shield-question' | 'check' | 'warn' | 'error' | 'clock' | 'slash' | 'help';
  className?: string;
}

const toneClasses: Record<BadgeTone, string> = {
  safe: 'bg-cyber-safe/12 text-cyber-safe border-cyber-safe/35',
  warn: 'bg-cyber-warn/12 text-cyber-warn border-cyber-warn/35',
  threat: 'bg-cyber-threat/12 text-cyber-threat border-cyber-threat/35',
  cyan: 'bg-cyber-cyan/12 text-cyber-cyan border-cyber-cyan/35',
  purple: 'bg-cyber-purple/15 text-[#c4b5fd] border-cyber-purple/40',
  neutral: 'bg-bg-elevated/80 text-ink-secondary border-ink-secondary/25',
};

function renderIcon(icon: StatusBadgeProps['icon']) {
  const cls = 'h-3.5 w-3.5 shrink-0';
  switch (icon) {
    case 'shield-check':
      return <ShieldCheck className={cls} aria-hidden="true" />;
    case 'shield-alert':
      return <ShieldAlert className={cls} aria-hidden="true" />;
    case 'shield-question':
      return <ShieldQuestion className={cls} aria-hidden="true" />;
    case 'check':
      return <CheckCircle2 className={cls} aria-hidden="true" />;
    case 'warn':
      return <AlertTriangle className={cls} aria-hidden="true" />;
    case 'error':
      return <XCircle className={cls} aria-hidden="true" />;
    case 'clock':
      return <Clock className={cls} aria-hidden="true" />;
    case 'slash':
      return <Slash className={cls} aria-hidden="true" />;
    default:
      return <HelpCircle className={cls} aria-hidden="true" />;
  }
}

export function StatusBadge({ tone, label, icon = 'help', className }: StatusBadgeProps) {
  return (
    <span
      className={cn(
        'inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-xs font-medium tracking-wide whitespace-nowrap',
        toneClasses[tone],
        className,
      )}
    >
      {renderIcon(icon)}
      <span>{label}</span>
    </span>
  );
}

export function VerdictBadge({ verdict }: { verdict: VerdictLevel }) {
  switch (verdict) {
    case 'safe':
      return <StatusBadge tone="safe" label="Safe" icon="shield-check" />;
    case 'suspicious':
      return <StatusBadge tone="warn" label="Suspicious" icon="warn" />;
    case 'malicious':
      return <StatusBadge tone="threat" label="Malicious" icon="shield-alert" />;
    case 'partial':
      return <StatusBadge tone="purple" label="Partial result" icon="shield-question" />;
    default:
      return <StatusBadge tone="neutral" label="Not scanned" icon="help" />;
  }
}

export function IntegrationBadge({ status, label }: { status: IntegrationStatus; label?: string }) {
  switch (status) {
    case 'configured':
    case 'confirmed':
      return <StatusBadge tone="safe" label={label ?? (status === 'confirmed' ? 'Confirmed' : 'Connected')} icon="check" />;
    case 'pending':
      return <StatusBadge tone="cyan" label={label ?? 'Pending'} icon="clock" />;
    case 'degraded':
      return <StatusBadge tone="warn" label={label ?? 'Degraded'} icon="warn" />;
    case 'error':
    case 'failed':
      return <StatusBadge tone="threat" label={label ?? (status === 'failed' ? 'Failed' : 'Error')} icon="error" />;
    default:
      return <StatusBadge tone="neutral" label={label ?? 'Unconfigured'} icon="slash" />;
  }
}

export function ReportStatusBadge({ status }: { status: ReportStatus }) {
  switch (status) {
    case 'approved':
      return <StatusBadge tone="safe" label="Approved" icon="check" />;
    case 'rejected':
      return <StatusBadge tone="threat" label="Rejected" icon="error" />;
    case 'under_review':
      return <StatusBadge tone="warn" label="Under review" icon="clock" />;
    default:
      return <StatusBadge tone="cyan" label="Submitted" icon="shield-question" />;
  }
}
