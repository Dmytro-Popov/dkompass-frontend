import type { ReactNode } from 'react';
import { SiteHeader } from '../SiteHeader';

interface AuthCardProps {
  title: string;
  children: ReactNode;
}

export function AuthCard({ title, children }: AuthCardProps) {
  return (
    <div className="flex min-h-screen flex-col bg-background-soft text-foreground">
      <SiteHeader />

      <div className="flex flex-1 items-start justify-center px-4 pb-10 pt-10 sm:pt-[10vh]">
        <main className="w-full max-w-md rounded-3xl border border-teal-ink/10 bg-surface p-6 shadow-[0_8px_24px_color-mix(in_srgb,var(--shadow-ink)_8%,transparent)] sm:p-8">
          <h1 className="mb-6 text-2xl font-bold leading-tight tracking-[-0.02em] text-emerald-ink">
            {title}
          </h1>
          {children}
        </main>
      </div>
    </div>
  );
}
