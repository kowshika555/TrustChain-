import { Link } from 'react-router-dom';
import { ArrowLeft } from 'lucide-react';
import { GlassCard, PageHeader, StatePanel, StatusBadge } from '../components/ui';

interface ModulePageProps {
  eyebrow: string;
  title: string;
  description: string;
  phase: number;
  plannedItems: string[];
  stateKind?: 'empty' | 'unconfigured';
  stateTitle: string;
  stateDescription: string;
}

export function ModulePage({
  eyebrow,
  title,
  description,
  phase,
  plannedItems,
  stateKind = 'empty',
  stateTitle,
  stateDescription,
}: ModulePageProps) {
  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow={eyebrow}
        title={title}
        description={description}
        badge={
          <StatusBadge
            tone="purple"
            icon="clock"
            label={`Scheduled: Phase ${phase}`}
          />
        }
        actions={
          <Link
            to="/"
            className="inline-flex items-center gap-1.5 rounded-xl border border-ink-secondary/25 bg-bg-elevated/70 px-3.5 py-2 text-xs font-medium text-ink-primary transition-colors hover:border-cyber-cyan/50"
          >
            <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
            Back to overview
          </Link>
        }
      />

      <StatePanel
        kind={stateKind}
        title={stateTitle}
        description={stateDescription}
      />

      <GlassCard variant="calm">
        <h2 className="font-heading text-base font-semibold text-ink-primary">
          Planned for Phase {phase}
        </h2>
        <ul className="mt-3 grid gap-2 sm:grid-cols-2">
          {plannedItems.map((item) => (
            <li
              key={item}
              className="flex items-start gap-2.5 rounded-xl border border-ink-secondary/12 bg-bg-secondary/60 px-3.5 py-2.5 text-sm text-ink-secondary"
            >
              <span
                aria-hidden="true"
                className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-cyber-cyan"
              />
              <span>{item}</span>
            </li>
          ))}
        </ul>
      </GlassCard>
    </div>
  );
}
