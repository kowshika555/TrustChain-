import type { ButtonHTMLAttributes, ReactNode } from 'react';
import { Loader2 } from 'lucide-react';
import { cn } from '../../lib/utils';

type ButtonVariant = 'primary' | 'secondary' | 'ghost' | 'danger' | 'outline';
type ButtonSize = 'sm' | 'md' | 'lg';

interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant;
  size?: ButtonSize;
  loading?: boolean;
  icon?: ReactNode;
}

const variantStyles: Record<ButtonVariant, string> = {
  primary:
    'bg-cyber-cyan text-bg font-semibold hover:bg-[#33ddff] shadow-glow hover:shadow-glow-strong border border-cyber-cyan/80',
  secondary:
    'bg-bg-elevated text-ink-primary hover:bg-bg-elevated/80 border border-cyber-cyan/25 hover:border-cyber-cyan/50',
  outline:
    'bg-transparent text-ink-primary border border-ink-secondary/35 hover:border-cyber-cyan/60 hover:text-cyber-cyan',
  ghost:
    'bg-transparent text-ink-secondary hover:text-ink-primary hover:bg-bg-elevated/60 border border-transparent',
  danger:
    'bg-cyber-threat/15 text-cyber-threat border border-cyber-threat/40 hover:bg-cyber-threat/25 shadow-glow-threat',
};

const sizeStyles: Record<ButtonSize, string> = {
  sm: 'px-3 py-1.5 text-xs rounded-lg gap-1.5',
  md: 'px-4 py-2.5 text-sm rounded-xl gap-2',
  lg: 'px-5 py-3 text-sm rounded-xl gap-2.5',
};

export function Button({
  variant = 'primary',
  size = 'md',
  loading = false,
  icon,
  className,
  children,
  disabled,
  type = 'button',
  ...props
}: ButtonProps) {
  return (
    <button
      type={type}
      disabled={disabled || loading}
      className={cn(
        'inline-flex items-center justify-center font-medium transition-all duration-200 disabled:cursor-not-allowed disabled:opacity-50',
        variantStyles[variant],
        sizeStyles[size],
        className,
      )}
      {...props}
    >
      {loading ? <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" /> : icon}
      {children}
    </button>
  );
}
