import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import { ArrowRight, LogIn, Menu, UserPlus, X } from 'lucide-react';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router-dom';
import { useAuth } from '../../auth/useAuth';
import { LanguageSwitcher } from '../LanguageSwitcher';
import { SiteLogo } from '../SiteLogo';
import { ThemeSwitcher } from '../ThemeSwitcher';
import { UserMenu } from '../auth/UserMenu';

const EASE_OUT: [number, number, number, number] = [0.23, 1, 0.32, 1];

interface LandingHeaderProps {
  // Extra work when the logo is clicked (the landing page scrolls to the top).
  onHomeClick?: () => void;
  // The green "Try now" button. The 404 page hides it.
  showStartButton?: boolean;
}

// The floating top bar of the landing page. The 404 page uses it too.
export function LandingHeader({
  onHomeClick,
  showStartButton = true,
}: LandingHeaderProps) {
  const { t } = useTranslation();
  const { isAuthenticated } = useAuth();
  const shouldReduceMotion = Boolean(useReducedMotion());
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  // For a signed-in user without the green button the mobile menu would be empty.
  const hasMenu = showStartButton || !isAuthenticated;

  return (
    <header className="pointer-events-none sticky top-3 z-40 px-4 sm:top-4 sm:px-6 lg:px-10 xl:px-14">
      <div className="relative mx-auto max-w-[92rem]">
        <nav
          aria-label={t('landing.nav.primaryAria')}
          className="pointer-events-auto flex h-14 items-center justify-between gap-3 rounded-[var(--radius-card)] border border-teal-ink/15 bg-surface/15 px-2.5 shadow-[0_8px_28px_-10px_color-mix(in_srgb,var(--shadow-ink)_12%,transparent)] backdrop-blur-md sm:px-3.5 md:h-16"
        >
          <div className="flex items-center gap-3">
            <Link
              to="/"
              onClick={() => {
                setMobileMenuOpen(false);
                onHomeClick?.();
              }}
              aria-label={t('landing.nav.homeAria')}
              className="group inline-flex min-h-10 shrink-0 items-center rounded-full px-1 landing-press focus-ink sm:min-h-11"
            >
              <SiteLogo className="w-[150px] sm:w-[185px]" />
              {/* The state is always shown in German (a proper name), never translated. */}
              <span
                lang="de"
                translate="no"
                className="ml-2 hidden self-center font-script text-2xl font-bold leading-none text-foreground sm:inline"
              >
                Rheinland-Pfalz
              </span>
            </Link>
            <span
              aria-hidden="true"
              className="hidden h-6 w-px bg-teal-ink/15 sm:block"
            />
          </div>

          <div className="hidden items-center gap-2.5 lg:flex">
            <ThemeSwitcher />
            <LanguageSwitcher />

            {!isAuthenticated ? (
              <>
                <Link
                  to="/login"
                  className="inline-flex min-h-9 items-center gap-1.5 rounded-full border border-teal-ink/15 bg-surface px-3.5 text-xs font-semibold text-emerald-ink shadow-[0_1px_2px_color-mix(in_srgb,var(--shadow-ink)_4%,transparent)] landing-press hover:bg-background-soft focus-ink"
                >
                  <LogIn size={14} aria-hidden="true" className="shrink-0 text-teal-ink" />
                  <span>{t('landing.nav.login')}</span>
                </Link>

                <Link
                  to="/register"
                  className="inline-flex min-h-9 items-center gap-1.5 rounded-full border border-teal-ink/15 bg-surface px-3.5 text-xs font-semibold text-emerald-ink shadow-[0_1px_2px_color-mix(in_srgb,var(--shadow-ink)_4%,transparent)] landing-press hover:bg-background-soft focus-ink"
                >
                  <UserPlus size={14} aria-hidden="true" className="shrink-0 text-teal-ink" />
                  <span>{t('landing.nav.register')}</span>
                </Link>

                {showStartButton && (
                  <Link
                    to="/map"
                    className="group inline-flex min-h-9 items-center gap-1.5 rounded-full border border-teal-ink bg-teal-ink px-4 text-xs font-semibold text-surface shadow-[0_2px_8px_color-mix(in_srgb,var(--shadow-ink)_10%,transparent)] landing-press hover:bg-emerald-ink focus-ink"
                  >
                    <span>{t('landing.nav.startFree')}</span>
                    <ArrowRight size={14} aria-hidden="true" className="landing-arrow-nudge" />
                  </Link>
                )}
              </>
            ) : (
              <>
                {showStartButton && (
                  <Link
                    to="/map"
                    className="group inline-flex min-h-9 items-center gap-1.5 rounded-full border border-teal-ink bg-teal-ink px-4 text-xs font-semibold text-surface shadow-[0_2px_8px_color-mix(in_srgb,var(--shadow-ink)_10%,transparent)] landing-press hover:bg-emerald-ink focus-ink"
                  >
                    <span>{t('landing.nav.startFree')}</span>
                    <ArrowRight size={14} aria-hidden="true" className="landing-arrow-nudge" />
                  </Link>
                )}
                <UserMenu />
              </>
            )}
          </div>

          <div className="flex items-center gap-2 lg:hidden">
            <ThemeSwitcher />
            <LanguageSwitcher />
            {isAuthenticated && <UserMenu />}
            {hasMenu && (
              <button
                type="button"
                onClick={() => setMobileMenuOpen((prev) => !prev)}
                aria-expanded={mobileMenuOpen}
                aria-label={
                  mobileMenuOpen ? t('landing.nav.closeMenu') : t('landing.nav.openMenu')
                }
                className="inline-flex h-9 w-9 cursor-pointer items-center justify-center rounded-full border border-teal-ink/15 bg-surface text-emerald-ink shadow-[0_1px_2px_color-mix(in_srgb,var(--shadow-ink)_4%,transparent)] landing-press hover:bg-mint-soft/40 focus-ink"
              >
                {mobileMenuOpen ? <X size={18} aria-hidden="true" /> : <Menu size={18} aria-hidden="true" />}
              </button>
            )}
          </div>
        </nav>

        <AnimatePresence>
          {mobileMenuOpen && (
            <motion.div
              initial={
                shouldReduceMotion
                  ? { opacity: 0 }
                  : {
                      opacity: 0,
                      transform: 'translateY(-8px) scale(0.97)',
                      clipPath: 'inset(0 0 100% 0 round 1.5rem)',
                    }
              }
              animate={
                shouldReduceMotion
                  ? { opacity: 1 }
                  : {
                      opacity: 1,
                      transform: 'translateY(0px) scale(1)',
                      clipPath: 'inset(0 0 0% 0 round 1.5rem)',
                    }
              }
              exit={
                shouldReduceMotion
                  ? { opacity: 0, transition: { duration: 0.12 } }
                  : {
                      opacity: 0,
                      transform: 'translateY(-6px) scale(0.98)',
                      clipPath: 'inset(0 0 100% 0 round 1.5rem)',
                      transition: { duration: 0.14, ease: EASE_OUT },
                    }
              }
              transition={{
                duration: shouldReduceMotion ? 0.14 : 0.2,
                ease: EASE_OUT,
              }}
              style={{ transformOrigin: 'top right' }}
              className="pointer-events-auto absolute inset-x-0 top-full mt-2 overflow-hidden rounded-[var(--radius-card)] border border-teal-ink/15 bg-surface/92 shadow-[0_1px_2px_color-mix(in_srgb,var(--shadow-ink)_5%,transparent),0_12px_32px_-12px_color-mix(in_srgb,var(--shadow-ink)_10%,transparent)] backdrop-blur-md lg:hidden"
            >
              <div className="flex flex-col gap-2.5 px-4 py-4 sm:px-5">
                {!isAuthenticated && (
                  <div className="grid grid-cols-2 gap-2">
                    <Link
                      to="/login"
                      onClick={() => setMobileMenuOpen(false)}
                      className="inline-flex min-h-10 items-center justify-center gap-1.5 rounded-full border border-teal-ink/15 bg-background-soft px-4 text-xs font-semibold text-emerald-ink landing-press hover:bg-mint-soft/40 focus-ink"
                    >
                      <LogIn size={14} aria-hidden="true" className="text-teal-ink" />
                      <span>{t('landing.nav.login')}</span>
                    </Link>
                    <Link
                      to="/register"
                      onClick={() => setMobileMenuOpen(false)}
                      className="inline-flex min-h-10 items-center justify-center gap-1.5 rounded-full border border-teal-ink/15 bg-background-soft px-4 text-xs font-semibold text-emerald-ink landing-press hover:bg-mint-soft/40 focus-ink"
                    >
                      <UserPlus size={14} aria-hidden="true" className="text-teal-ink" />
                      <span>{t('landing.nav.register')}</span>
                    </Link>
                  </div>
                )}

                {showStartButton && (
                  <Link
                    to="/map"
                    onClick={() => setMobileMenuOpen(false)}
                    className="group inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-full border border-teal-ink bg-teal-ink px-5 text-sm font-semibold text-surface shadow-[0_2px_8px_color-mix(in_srgb,var(--shadow-ink)_10%,transparent)] landing-press hover:bg-emerald-ink focus-ink"
                  >
                    <span>{t('landing.nav.startFree')}</span>
                    <ArrowRight size={16} aria-hidden="true" className="landing-arrow-nudge" />
                  </Link>
                )}
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </header>
  );
}
