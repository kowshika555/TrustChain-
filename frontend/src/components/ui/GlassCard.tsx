import type { HTMLAttributes, ReactNode } from 'react';
import { cn } from '../../lib/utils';

type GlassCardVariant = 'default' | 'elevated' | 'calm' | 'interactive';

interface GlassCardProps extends HTMLAttributes<HTMLDivElement> {
  variant?: GlassCardVariant;
  children: ReactNode;
}

const variantClasses: Record<GlassCardVariant, string> = {
  default: 'tc-glass rounded-2xl',
  elevated: 'tc-glass-elevated rounded-2xl shadow-glow',
  calm: 'tc-glass-calm rounded-2xl',
  interactive:
    'tc-glass rounded-2xl transition-all duration-200 hover:border-cyber-cyan/40 hover:shadow-glow',
};

export function GlassCard({
  variant = 'default',
  className,
  children,
  ...props
}: GlassCardProps) {
  return (
    <div className={cn(variantClasses[variant], 'p-5 sm:p-6', className)} {...props}>
      {children}
    </div>
  );
}
