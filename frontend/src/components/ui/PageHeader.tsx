import type { ReactNode } from 'react';
import { cn } from '../../lib/utils';

interface PageHeaderProps {
  eyebrow?: string;
  title: string;
  description: string;
  actions?: ReactNode;
  badge?: ReactNode;
  className?: string;
}

export function PageHeader({
  eyebrow,
  title,
  description,
  actions,
  badge,
  className,
}: PageHeaderProps) {
  return (
    <header
      className={cn(
        'flex flex-col gap-4 border-b border-ink-secondary/15 pb-6 md:flex-row md:items-end md:justify-between',
        className,
      )}
    >
      <div className="max-w-3xl">
        {(eyebrow || badge) && (
          <div className="mb-2 flex flex-wrap items-center gap-2.5">
            {eyebrow && (
              <span className="font-mono text-[11px] font-medium uppercase tracking-[0.2em] text-cyber-cyan">
                {eyebrow}
              </span>
            )}
            {badge}
          </div>
        )}
        <h1 className="font-heading text-2xl font-bold tracking-tight text-ink-primary sm:text-3xl">
          {title}
        </h1>
        <p className="mt-2 text-sm leading-relaxed text-ink-secondary sm:text-base">
          {description}
        </p>
      </div>
      {actions && <div className="flex shrink-0 flex-wrap items-center gap-2.5">{actions}</div>}
    </header>
  );
}
