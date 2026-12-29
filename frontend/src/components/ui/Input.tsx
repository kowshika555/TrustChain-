import type { InputHTMLAttributes, TextareaHTMLAttributes } from 'react';
import { cn } from '../../lib/utils';

interface InputProps extends InputHTMLAttributes<HTMLInputElement> {
  label?: string;
  hint?: string;
  error?: string;
  mono?: boolean;
}

export function Input({ label, hint, error, mono = false, className, id, ...props }: InputProps) {
  return (
    <label className="block space-y-1.5" htmlFor={id}>
      {label && <span className="block text-xs font-medium text-ink-primary">{label}</span>}
      <input
        id={id}
        className={cn(
          'w-full rounded-xl border bg-bg-secondary/90 px-3.5 py-2.5 text-sm text-ink-primary placeholder:text-ink-secondary/60 transition-colors focus:border-cyber-cyan focus:outline-none',
          error ? 'border-cyber-threat/60' : 'border-ink-secondary/25',
          mono && 'font-mono text-xs sm:text-sm',
          className,
        )}
        {...props}
      />
      {error ? (
        <span className="block text-xs text-cyber-threat">{error}</span>
      ) : hint ? (
        <span className="block text-xs text-ink-secondary">{hint}</span>
      ) : null}
    </label>
  );
}

interface TextareaProps extends TextareaHTMLAttributes<HTMLTextAreaElement> {
  label?: string;
  hint?: string;
  error?: string;
}

export function Textarea({ label, hint, error, className, id, ...props }: TextareaProps) {
  return (
    <label className="block space-y-1.5" htmlFor={id}>
      {label && <span className="block text-xs font-medium text-ink-primary">{label}</span>}
      <textarea
        id={id}
        className={cn(
          'w-full rounded-xl border bg-bg-secondary/90 px-3.5 py-2.5 text-sm text-ink-primary placeholder:text-ink-secondary/60 transition-colors focus:border-cyber-cyan focus:outline-none',
          error ? 'border-cyber-threat/60' : 'border-ink-secondary/25',
          className,
        )}
        {...props}
      />
      {error ? (
        <span className="block text-xs text-cyber-threat">{error}</span>
      ) : hint ? (
        <span className="block text-xs text-ink-secondary">{hint}</span>
      ) : null}
    </label>
  );
}
