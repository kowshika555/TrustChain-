import { cn } from '../../lib/utils';

interface BrandMarkProps {
  className?: string;
  showWordmark?: boolean;
}

export function BrandMark({ className, showWordmark = true }: BrandMarkProps) {
  return (
    <span className={cn('inline-flex items-center gap-2.5 select-none', className)}>
      <span className="relative flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-cyber-cyan/40 bg-bg-elevated/80 shadow-glow">
        <svg
          viewBox="0 0 24 24"
          className="h-5 w-5"
          fill="none"
          aria-hidden="true"
        >
          <path
            d="M12 2.5L4.5 5.8v5.7c0 4.9 3.2 9.4 7.5 10.7 4.3-1.3 7.5-5.8 7.5-10.7V5.8L12 2.5z"
            stroke="#00D4FF"
            strokeWidth="1.6"
            fill="rgba(0,212,255,0.12)"
          />
          <path
            d="M9 12.2l2.1 2.1 4.2-4.4"
            stroke="#00E5B0"
            strokeWidth="1.8"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
      </span>
      {showWordmark && (
        <span className="flex flex-col leading-none">
          <span className="font-heading text-base font-bold tracking-tight text-ink-primary">
            Trust<span className="text-cyber-cyan">Chain</span>
          </span>
          <span className="mt-0.5 font-mono text-[10px] uppercase tracking-[0.18em] text-ink-secondary">
            Threat Mesh
          </span>
        </span>
      )}
    </span>
  );
}
