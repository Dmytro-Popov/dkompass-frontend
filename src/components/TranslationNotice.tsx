import { useTranslation } from 'react-i18next';

export interface TranslationNoticeProps {
  notice: 'ai' | 'missing' | null;
  lang: string;
}

// Faded, non-interactive note pinned under the header (top right).
// Lowest z-index, so it reads almost like part of the page background.
export function TranslationNotice({ notice, lang }: TranslationNoticeProps) {
  const { t } = useTranslation();

  if (!notice || lang.toLowerCase().startsWith('de')) {
    return null;
  }

  return (
    <p
      role="note"
      className="pointer-events-none fixed right-3 top-[3.75rem] z-0 select-none whitespace-nowrap text-right text-[10px] leading-snug text-foreground/40 sm:right-6 md:top-[4.25rem] md:text-[11px] lg:right-8"
    >
      {notice === 'ai' ? t('map.aiNotice') : t('map.translationMissing')}
    </p>
  );
}
