import { Loader2 } from 'lucide-react';
import { useTranslation } from 'react-i18next';

// Shown while the code of a page is being downloaded (see the lazy pages in App.tsx).
export function PageLoader() {
  const { t } = useTranslation();

  return (
    <div
      role="status"
      className="flex min-h-screen items-center justify-center bg-background-soft text-teal-ink"
    >
      <Loader2
        size={32}
        aria-hidden="true"
        className="animate-spin motion-reduce:animate-none"
      />
      <span className="sr-only">{t('common.loading')}</span>
    </div>
  );
}
