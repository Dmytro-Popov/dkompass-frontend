import type { ReactNode } from 'react';
import { Compass } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router-dom';

import { useAuth } from '../auth/useAuth';
import { SiteLogo } from './SiteLogo';
import { LanguageSwitcher } from './LanguageSwitcher';
import { ThemeSwitcher } from './ThemeSwitcher';
import { UserMenu } from './auth/UserMenu';
import { ICON_STROKE } from './service-navigator/servicePresentation';
import { WorkspaceHeaderSwitcher } from './WorkspaceHeaderSwitcher';

interface SiteHeaderProps {
  active?: 'map' | 'dashboard';
  // Extra content under the bar (for example the search field on small screens).
  children?: ReactNode;
}

export function SiteHeader({ active, children }: SiteHeaderProps) {
  const { t } = useTranslation();
  const { isAuthenticated } = useAuth();
  const hasSwitcher = isAuthenticated && active !== undefined;

  return (
    <header className="sticky top-0 z-40 border-b border-teal-ink/10 bg-background-soft/90 backdrop-blur-md">
      <div
        className={`flex h-14 w-full items-center justify-between gap-2 px-4 sm:gap-3 sm:px-6 md:h-16 lg:px-8 ${
          hasSwitcher ? 'md:grid md:grid-cols-[1fr_auto_1fr] md:items-center' : ''
        }`}
      >
        <Link
          to="/"
          aria-label={t('map.navigator.home')}
          className="group flex min-h-11 items-center justify-self-start rounded-full focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-ink"
        >
          <SiteLogo />
          {/* The state is always shown in German (a proper name), never translated. */}
          <span
            lang="de"
            translate="no"
            className="ml-2 hidden self-center font-script text-2xl font-bold leading-none text-foreground sm:inline"
          >
            Rheinland-Pfalz
          </span>
        </Link>

        {hasSwitcher && active && <WorkspaceHeaderSwitcher active={active} />}

        <div className="flex items-center justify-self-end gap-1.5 sm:gap-2.5">
          {/* On small screens the switcher is hidden: a short link to the map. */}
          {isAuthenticated && active === 'dashboard' && (
        <Link
          to="/map"
          aria-label={t('map.navigator.serviceMap')}
          className="inline-flex min-h-8 shrink-0 items-center gap-1.5 rounded-full border border-teal-ink/15 bg-surface px-2.5 text-xs font-semibold text-emerald-ink shadow-[0_1px_2px_color-mix(in_srgb,var(--shadow-ink)_4%,transparent)] transition-colors duration-150 hover:border-teal-ink/30 hover:bg-background-soft focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-ink sm:min-h-9 sm:px-3 md:hidden"
        >
          <Compass
            size={14}
            {...ICON_STROKE}
            aria-hidden="true"
            className="shrink-0 text-teal-ink"
          />
          <span className="hidden sm:inline">
            {t('map.navigator.serviceMap')}
          </span>
        </Link>
          )}
          <ThemeSwitcher />
          <LanguageSwitcher />
          <UserMenu />
        </div>
      </div>
      {children}
    </header>
  );
}
