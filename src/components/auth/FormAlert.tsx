import type { ReactNode } from 'react';

interface FormAlertProps {
  type: 'error' | 'success';
  children: ReactNode;
}

export function FormAlert({ type, children }: FormAlertProps) {
  const color =
    type === 'error'
      ? 'border-danger-border bg-danger-soft text-danger-ink'
      : 'border-teal-ink/15 bg-mint-soft text-emerald-ink';

  return (
    <p
      role={type === 'error' ? 'alert' : 'status'}
      className={`rounded-2xl border px-4 py-3 text-sm font-medium ${color}`}
    >
      {children}
    </p>
  );
}
