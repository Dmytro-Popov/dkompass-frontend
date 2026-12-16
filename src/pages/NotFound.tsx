import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { LandingHeader } from '../components/landing/LandingHeader';

// Shown for every address that does not exist (the last route in App.tsx).
export function NotFound() {
  const { t } = useTranslation();

  return (
    <div className="flex min-h-screen flex-col bg-background-soft text-foreground">
      <LandingHeader showStartButton={false} />

      {/* Small screens: Kompi above the text. From "md" up: Kompi on the left, text on the right. */}
      <main className="flex flex-1 flex-col items-center justify-center gap-6 px-6 pb-[14vh] pt-8 md:flex-row md:gap-12 md:pb-[18vh] lg:gap-16">
        {/* Kompi looks around (an animated picture with a see-through background).
            Its width follows the screen width, but stops at about the real size of the picture
            (326 px), because a bigger size makes it blurry. With "reduce motion" on, a still picture is shown. */}
        <div className="w-[min(60vw,18rem)] shrink-0 md:w-[min(32vw,22rem)]">
          <img
            className="h-auto w-full motion-reduce:hidden"
            src="/kompi-search-anim.webp"
            width={326}
            height={254}
            alt=""
            aria-hidden="true"
          />
          <img
            className="hidden h-auto w-full motion-reduce:block"
            src="/kompi-search.webp"
            alt=""
            aria-hidden="true"
          />
        </div>

        <div className="max-w-xl text-center md:text-left">
          {/* The same handwritten font as the name of the state next to the logo. */}
          <p
            className="font-script text-[clamp(6rem,17vw,13rem)] font-bold leading-[0.85] text-teal-ink"
          >
            404
          </p>
          <h1 className="mt-3 text-3xl font-bold leading-tight tracking-[-0.02em] text-emerald-ink sm:text-4xl">
            {t('notFound.title')}
          </h1>
          <p className="mt-3 text-base leading-relaxed text-foreground/75 sm:text-lg">
            {t('notFound.text')}
          </p>

          <div className="mt-7 flex flex-wrap items-center justify-center gap-3 md:justify-start">
            <Link
              to="/map"
              className="rounded-full bg-teal-ink px-6 py-3 text-sm font-semibold text-surface transition-colors hover:bg-teal-ink/90 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-ink sm:text-base"
            >
              {t('notFound.toMap')}
            </Link>
            <Link
              to="/"
              className="rounded-full border border-teal-ink/30 px-6 py-3 text-sm font-semibold text-teal-ink transition-colors hover:bg-teal-ink/10 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-ink sm:text-base"
            >
              {t('notFound.toHome')}
            </Link>
          </div>
        </div>
      </main>
    </div>
  );
}

export default NotFound;
