import { useEffect, useRef, useState } from 'react';
import { Check, Monitor, Moon, Sun } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import type { ThemePreference } from '../theme/themeContext';
import { useTheme } from '../theme/useTheme';

const THEME_OPTIONS: ReadonlyArray<{
  value: ThemePreference;
  labelKey: 'common.theme.light' | 'common.theme.dark' | 'common.theme.system';
  icon: typeof Sun;
}> = [
  { value: 'light', labelKey: 'common.theme.light', icon: Sun },
  { value: 'dark', labelKey: 'common.theme.dark', icon: Moon },
  { value: 'system', labelKey: 'common.theme.system', icon: Monitor },
];

export function ThemeSwitcher() {
  const { t } = useTranslation();
  const { preference, setPreference } = useTheme();
  const [isOpen, setIsOpen] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);
  const buttonRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!isOpen) return;

    function handleMouseDown(event: MouseEvent) {
      if (!rootRef.current?.contains(event.target as Node)) {
        setIsOpen(false);
      }
    }

    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === 'Escape') {
        setIsOpen(false);
        buttonRef.current?.focus();
      }
    }

    document.addEventListener('mousedown', handleMouseDown);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handleMouseDown);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [isOpen]);

  function selectTheme(next: ThemePreference) {
    setPreference(next);
    setIsOpen(false);
    buttonRef.current?.focus();
  }

  const ActiveIcon =
    preference === 'light' ? Sun : preference === 'dark' ? Moon : Monitor;

  const activeLabel = t(`common.theme.${preference}`);

  return (
    <div ref={rootRef} className="relative shrink-0">
      <button
        ref={buttonRef}
        type="button"
        onClick={() => setIsOpen((open) => !open)}
        aria-label={t('common.theme.switcher')}
        aria-haspopup="true"
        aria-expanded={isOpen}
        title={`${t('common.theme.switcher')}: ${activeLabel}`}
        className="inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-full border border-teal-ink/15 bg-surface text-teal-ink shadow-[0_1px_2px_color-mix(in_srgb,var(--shadow-ink)_4%,transparent)] transition-colors duration-150 hover:bg-background-soft focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-ink sm:h-9 sm:w-9"
      >
        <ActiveIcon size={15} aria-hidden="true" className="shrink-0" />
      </button>

      {isOpen && (
        <ul className="absolute right-0 top-full z-50 mt-2 w-40 overflow-hidden rounded-2xl border border-teal-ink/15 bg-surface p-1 shadow-[0_8px_24px_color-mix(in_srgb,var(--shadow-ink)_14%,transparent)]">
          {THEME_OPTIONS.map(({ value, labelKey, icon: Icon }) => {
            const isCurrent = value === preference;
            return (
              <li key={value}>
                <button
                  type="button"
                  onClick={() => selectTheme(value)}
                  aria-current={isCurrent ? 'true' : undefined}
                  className={`flex w-full cursor-pointer items-center justify-between gap-2.5 rounded-xl px-3 py-2 text-left text-sm transition-colors duration-150 hover:bg-background-soft focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-teal-ink ${
                    isCurrent ? 'font-semibold text-emerald-ink' : 'text-foreground/80'
                  }`}
                >
                  <span className="inline-flex items-center gap-2">
                    <Icon size={14} aria-hidden="true" className="shrink-0 text-teal-ink" />
                    <span>{t(labelKey)}</span>
                  </span>
                  {isCurrent && (
                    <Check size={14} aria-hidden="true" className="shrink-0 text-teal-ink" />
                  )}
                </button>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
