import { useReducedMotion } from 'framer-motion';
import { useTranslation } from 'react-i18next';
import type { Profile } from './profile';

interface ProfileBannerProps {
  profile: Profile;
  isNudgeDismissed: boolean;
  onOpenSettings: () => void;
  onDismissNudge: () => void;
}

// Shown in the cabinet card: a greeting (always) and, until the user has
// entered a name, Kompi's invitation under it.
export function ProfileBanner({
  profile,
  isNudgeDismissed,
  onOpenSettings,
  onDismissNudge,
}: ProfileBannerProps) {
  const { t } = useTranslation();
  const prefersReducedMotion = useReducedMotion();

  // Without a name the greeting is just "Hello!".
  const greeting = profile.displayName
    ? t('settings.greeting', { name: profile.displayName })
    : t('settings.greetingAnonymous');

  // Kompi asks for a name until there is one (or "Later" was clicked in this session).
  const showNudge = profile.displayName === '' && !isNudgeDismissed;

  return (
    <>
      <p className="truncate px-4 pt-3">
        <span className="font-script text-2xl font-bold leading-none text-teal-ink">
          {greeting}
        </span>
        {/* City is hidden for now: services are not detailed by city yet.
        {profile.city && ' · '}
        {profile.city && (
          <span className="text-xs font-semibold text-foreground/60">
            {profile.city}
          </span>
        )}
        */}
      </p>

      {showNudge && (
        <div className="mx-3.5 mt-2 flex items-center gap-3 rounded-2xl border-[1.5px] border-peach bg-sky-pill/35 p-3">
          {/* The same greeting as in the help chat: waves once; a still image if motion is reduced. */}
          <img
            src={
              prefersReducedMotion
                ? '/kompi-hello-still.webp'
                : '/kompi-hello.webp'
            }
            alt=""
            width={56}
            height={56}
            className="h-14 w-14 shrink-0 select-none"
          />
          <div className="min-w-0 flex-1">
            <p className="text-xs font-semibold leading-snug text-emerald-ink">
              {t('settings.nudge.text')}
            </p>
            <div className="mt-2 flex flex-wrap gap-1.5">
              <button
                type="button"
                onClick={onOpenSettings}
                className="min-h-8 cursor-pointer rounded-full border border-teal-ink/60 bg-transparent px-3.5 text-xs font-semibold text-emerald-ink transition-colors duration-150 hover:bg-teal-ink/10 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-ink"
              >
                {t('settings.nudge.yes')}
              </button>
              <button
                type="button"
                onClick={onDismissNudge}
                className="min-h-8 cursor-pointer rounded-full px-3 text-xs font-semibold text-foreground/70 transition-colors duration-150 hover:bg-background-soft hover:text-emerald-ink focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-ink"
              >
                {t('settings.nudge.later')}
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
