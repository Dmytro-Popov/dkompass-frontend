import {
  AnimatePresence,
  LayoutGroup,
  MotionConfig,
  animate,
  motion,
  type PanInfo,
  useInView,
  useMotionValue,
  useReducedMotion,
  useScroll,
  useSpring,
  useTransform,
} from 'framer-motion';
import {
  ArrowLeft,
  ArrowRight,
  Bookmark,
  Check,
  Compass,
  FileText,
  GitBranch,
  Globe,
  // Image as ImageIcon,
  Layers,
  LogIn,
  Menu,
  // Newspaper,
  Play,
  Sparkles,
  UserPlus,
  X,
} from 'lucide-react';
import {
  useEffect,
  useRef,
  useState,
  type KeyboardEvent as ReactKeyboardEvent,
  type PointerEvent as ReactPointerEvent,
} from 'react';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router-dom';
import { useAuth } from '../../auth/useAuth';
import { SiteLogo } from '../../components/SiteLogo';
import { LanguageSwitcher } from '../../components/LanguageSwitcher';
import { ThemeSwitcher } from '../../components/ThemeSwitcher';
import { UserMenu } from '../../components/auth/UserMenu';
import Grainient from '../../components/landing/Grainient';
import ScrollExpand from '../../components/landing/ScrollExpand';
import { useLandingLenis } from '../../components/landing/useLandingLenis';

const EASE_OUT: [number, number, number, number] = [0.23, 1, 0.32, 1];
const INDICATOR_SPRING = {
  type: 'spring' as const,
  stiffness: 280,
  damping: 28,
  mass: 0.9,
};

function getRevealMotion(
  shouldReduceMotion: boolean,
  delay = 0,
  amount = 0.15,
) {
  const viewport = {
    once: true,
    amount,
    margin: '0px 0px -72px 0px',
  } as const;

  if (shouldReduceMotion) {
    return {
      initial: { opacity: 0 },
      whileInView: { opacity: 1 },
      viewport,
      transition: { duration: 0.16, ease: 'easeOut' as const },
    };
  }

  return {
    initial: { opacity: 0, transform: 'translateY(20px)' },
    whileInView: { opacity: 1, transform: 'translateY(0px)' },
    viewport,
    transition: { duration: 0.55, delay, ease: EASE_OUT },
  };
}

function useFinePointer() {
  const [isFine, setIsFine] = useState(() =>
    typeof window !== 'undefined'
      ? window.matchMedia('(hover: hover) and (pointer: fine)').matches
      : true,
  );

  useEffect(() => {
    const mq = window.matchMedia('(hover: hover) and (pointer: fine)');
    const onChange = () => setIsFine(mq.matches);
    onChange();
    mq.addEventListener('change', onChange);
    return () => mq.removeEventListener('change', onChange);
  }, []);

  return isFine;
}
const CTA_GRAINIENT_COLORS = [
  'var(--grainient-1)',
  'var(--grainient-2)',
  'var(--grainient-3)',
  'var(--grainient-4)',
  'var(--grainient-5)',
];

interface FactItem {
  key: 'situations' | 'categories' | 'services' | 'languages';
  value: number;
  icon: typeof Compass;
  badgeClass: string;
}

const FACT_ITEMS: readonly FactItem[] = [
  {
    key: 'situations',
    value: 5,
    icon: Compass,
    badgeClass: 'bg-mint-soft text-teal-ink',
  },
  {
    key: 'categories',
    value: 28,
    icon: Layers,
    badgeClass: 'bg-sky-pill/65 text-emerald-ink',
  },
  {
    key: 'services',
    value: 471,
    icon: FileText,
    badgeClass: 'bg-amber-soft/80 text-emerald-ink',
  },
  {
    key: 'languages',
    value: 4,
    icon: Globe,
    badgeClass: 'bg-peach/55 text-emerald-ink',
  },
];

interface HowItWorksStepItem {
  key: 'explore' | 'start' | 'complete' | 'track';
  number: 1 | 2 | 3 | 4;
  icon: typeof Compass;
  badgeClass: string;
}

const HOW_IT_WORKS_STEPS: readonly HowItWorksStepItem[] = [
  {
    key: 'explore',
    number: 1,
    icon: Compass,
    badgeClass: 'bg-mint-soft text-teal-ink',
  },
  {
    key: 'start',
    number: 2,
    icon: Play,
    badgeClass: 'bg-sky-pill/65 text-emerald-ink',
  },
  {
    key: 'complete',
    number: 3,
    icon: Check,
    badgeClass: 'bg-amber-soft/80 text-emerald-ink',
  },
  {
    key: 'track',
    number: 4,
    icon: GitBranch,
    badgeClass: 'bg-peach/70 text-emerald-ink',
  },
];

interface ExampleItem {
  key: 'wohnsitz' | 'grundsicherung' | 'rundfunk';
  badgeClass: string;
  cardBgClass: string;
  pillHoverClass: string;
  mainService: string;
  relatedServices: readonly string[];
  noteKey?: 'landing.examples.wohnsitz.note' | 'landing.examples.rundfunk.note';
}

const EXAMPLE_ITEMS: readonly ExampleItem[] = [
  {
    key: 'wohnsitz',
    badgeClass: 'bg-surface/90 text-teal-ink border-teal-ink/20',
    cardBgClass: 'bg-mint-soft',
    pillHoverClass: 'hover:bg-mint-soft/50',
    mainService: 'Wohnsitz anmelden',
    relatedServices: ['Wohnsitz ändern', 'Wohnsitz Abmeldung'],
    noteKey: 'landing.examples.wohnsitz.note',
  },
  {
    key: 'grundsicherung',
    badgeClass: 'bg-surface/90 text-emerald-ink border-teal-ink/20',
    cardBgClass: 'bg-amber-soft/75',
    pillHoverClass: 'hover:bg-amber-soft/40',
    mainService: 'Grundsicherungsgeld beantragen',
    relatedServices: [],
  },
  {
    key: 'rundfunk',
    badgeClass: 'bg-surface/90 text-emerald-ink border-teal-ink/20',
    cardBgClass: 'bg-sky-pill/60',
    pillHoverClass: 'hover:bg-sky-pill/35',
    mainService: 'Rundfunkbeitrag im privaten Bereich Anmeldung',
    relatedServices: [
      'Rundfunkbeitrag – Befreiung beantragen',
      'Rundfunkbeitrag abmelden',
    ],
    noteKey: 'landing.examples.rundfunk.note',
  },
];

interface WhyCardItem {
  key: 'graph' | 'ai' | 'favorites' | 'language';
  number: '01' | '02' | '03' | '04';
  icon: typeof GitBranch;
  isDark: boolean;
  surfaceClass: string;
  filletTextClass: string;
  tabTextClass: string;
  visualCardClass: string;
}

const WHY_CARDS: readonly WhyCardItem[] = [
  {
    key: 'graph',
    number: '01',
    icon: GitBranch,
    isDark: true,
    surfaceClass: 'bg-emerald-ink',
    filletTextClass: 'text-emerald-ink',
    tabTextClass: 'text-surface',
    visualCardClass: 'bg-background-soft text-emerald-ink',
  },
  {
    key: 'ai',
    number: '02',
    icon: Sparkles,
    isDark: true,
    surfaceClass: 'bg-teal-ink',
    filletTextClass: 'text-teal-ink',
    tabTextClass: 'text-surface',
    visualCardClass: 'bg-background-soft text-emerald-ink',
  },
  {
    key: 'favorites',
    number: '03',
    icon: Bookmark,
    isDark: false,
    surfaceClass: 'bg-background',
    filletTextClass: 'text-background',
    tabTextClass: 'text-emerald-ink',
    visualCardClass: 'bg-emerald-ink text-surface',
  },
  {
    key: 'language',
    number: '04',
    icon: Globe,
    isDark: false,
    surfaceClass: 'bg-mint-soft',
    filletTextClass: 'text-mint-soft',
    tabTextClass: 'text-emerald-ink',
    visualCardClass: 'bg-emerald-ink text-surface',
  },
];

function AnimatedCounter({ target }: { target: number }) {
  const ref = useRef<HTMLSpanElement>(null);
  const isInView = useInView(ref, { once: true, amount: 0.4 });
  const shouldReduceMotion = useReducedMotion();
  const [displayValue, setDisplayValue] = useState(0);

  useEffect(() => {
    if (!isInView || shouldReduceMotion) return;

    const controls = animate(0, target, {
      duration: 1.1,
      ease: EASE_OUT,
      onUpdate: (latest) => setDisplayValue(Math.round(latest)),
    });

    return () => controls.stop();
  }, [isInView, shouldReduceMotion, target]);

  const shownValue = shouldReduceMotion ? target : displayValue;

  return (
    <span ref={ref} className="tabular-nums">
      {shownValue}
    </span>
  );
}

function HeroKompiStage() {
  const { t } = useTranslation();
  const shouldReduceMotion = useReducedMotion();
  const isFinePointer = useFinePointer();
  const stageRef = useRef<HTMLDivElement>(null);

  const rawX = useMotionValue(0);
  const rawY = useMotionValue(0);

  const springX = useSpring(rawX, { stiffness: 180, damping: 18, mass: 0.6 });
  const springY = useSpring(rawY, { stiffness: 180, damping: 18, mass: 0.6 });

  const kompiX = useTransform(springX, [-1, 1], [-12, 12]);
  const kompiY = useTransform(springY, [-1, 1], [-10, 10]);
  const rotateX = useTransform(springY, [-1, 1], [6, -6]);
  const rotateY = useTransform(springX, [-1, 1], [-8, 8]);
  const tiltZ = useTransform(springX, [-1, 1], [-3, 3]);

  const chipBackX = useTransform(springX, [-1, 1], [10, -10]);
  const chipBackY = useTransform(springY, [-1, 1], [8, -8]);
  const chipFrontX = useTransform(springX, [-1, 1], [-8, 8]);
  const chipFrontY = useTransform(springY, [-1, 1], [-6, 6]);

  function handlePointerMove(event: ReactPointerEvent<HTMLDivElement>) {
    if (shouldReduceMotion || event.pointerType === 'touch') return;
    const element = stageRef.current;
    if (!element) return;

    const rect = element.getBoundingClientRect();
    const normalizedX = ((event.clientX - rect.left) / rect.width - 0.5) * 2;
    const normalizedY = ((event.clientY - rect.top) / rect.height - 0.5) * 2;

    rawX.set(Math.max(-1, Math.min(1, normalizedX)));
    rawY.set(Math.max(-1, Math.min(1, normalizedY)));
  }

  function handlePointerLeave() {
    rawX.set(0);
    rawY.set(0);
  }

  return (
    <motion.div
      ref={stageRef}
      onPointerMove={handlePointerMove}
      onPointerLeave={handlePointerLeave}
      initial={
        shouldReduceMotion
          ? undefined
          : { opacity: 0, transform: 'translateY(16px) scale(0.95)' }
      }
      animate={
        shouldReduceMotion
          ? undefined
          : { opacity: 1, transform: 'translateY(0px) scale(1)' }
      }
      transition={{ duration: 0.5, delay: 0.12, ease: EASE_OUT }}
      className="relative flex h-80 w-full max-w-[24rem] items-center justify-center sm:h-[25rem] sm:max-w-[29rem] lg:h-[clamp(28rem,36vw,38rem)] lg:max-w-[clamp(30rem,39vw,42rem)]"
    >
      {/* Organic pastel backdrop */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute h-64 w-64 rounded-full border border-teal-ink/10 bg-mint-soft/85 sm:h-80 sm:w-80 lg:h-[clamp(22rem,28vw,31rem)] lg:w-[clamp(22rem,28vw,31rem)]"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute top-6 right-6 h-36 w-36 rounded-full bg-sky-pill/45 blur-2xl"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute bottom-6 left-6 h-32 w-32 rounded-full bg-butter/60 blur-2xl"
      />

      {/* Floating chip: Top-left */}
      <motion.div
        aria-hidden="true"
        style={shouldReduceMotion ? undefined : { x: chipBackX, y: chipBackY }}
        className="pointer-events-none absolute top-4 left-0 z-20 inline-flex -rotate-3 items-center gap-1.5 rounded-full border border-teal-ink/20 bg-surface px-3.5 py-1.5 text-xs font-bold text-emerald-ink shadow-[0_6px_18px_color-mix(in_srgb,var(--shadow-ink)_10%,transparent)] select-none sm:top-6 sm:left-2 sm:text-sm lg:top-8 lg:left-3"
      >
        <GitBranch size={14} className="text-teal-ink" />
        <span>{t('landing.hero.chips.graph')}</span>
      </motion.div>

      {/* Floating chip: Top-right */}
      <motion.div
        aria-hidden="true"
        style={shouldReduceMotion ? undefined : { x: chipFrontX, y: chipBackY }}
        className="pointer-events-none absolute top-14 right-0 z-20 inline-flex rotate-3 items-center gap-1.5 rounded-full border border-teal-ink/20 bg-acid-yellow/90 px-3.5 py-1.5 text-xs font-bold text-emerald-ink shadow-[0_6px_18px_color-mix(in_srgb,var(--shadow-ink)_10%,transparent)] select-none sm:top-16 sm:right-1 sm:text-sm lg:top-20 lg:right-2"
      >
        <FileText size={14} className="text-teal-ink" />
        <span>{t('landing.hero.chips.services')}</span>
      </motion.div>

      {/* Floating chip: Bottom-left */}
      <motion.div
        aria-hidden="true"
        style={shouldReduceMotion ? undefined : { x: chipFrontX, y: chipFrontY }}
        className="pointer-events-none absolute bottom-5 left-2 z-20 inline-flex rotate-2 items-center gap-1.5 rounded-full border border-teal-ink/20 bg-sky-pill/85 px-3.5 py-1.5 text-xs font-bold text-emerald-ink shadow-[0_6px_18px_color-mix(in_srgb,var(--shadow-ink)_10%,transparent)] select-none sm:bottom-6 sm:left-4 sm:text-sm lg:bottom-8 lg:left-6"
      >
        <Globe size={14} className="text-teal-ink" />
        <span>{t('landing.hero.chips.languages')}</span>
      </motion.div>

      {/* Interactive Kompi mascot */}
      <div className="relative z-10 perspective-[900px]">
        {/* Layer 1: magnetic cursor tilt */}
        <motion.div
          style={
            shouldReduceMotion
              ? undefined
              : {
                  x: kompiX,
                  y: kompiY,
                  rotateX,
                  rotateY,
                  rotate: tiltZ,
                }
          }
        >
          {/* Layer 2: seamless idle sway & breathing */}
          <motion.div
            initial={shouldReduceMotion ? undefined : { y: 0, scale: 1, rotate: -1.8 }}
            animate={shouldReduceMotion ? undefined : { y: -8, scale: 0.965, rotate: 1.8 }}
            transition={
              shouldReduceMotion
                ? undefined
                : {
                    duration: 2.2,
                    repeat: Infinity,
                    repeatType: 'mirror',
                    ease: 'easeInOut',
                  }
            }
          >
            {/* Layer 3: interactive hover & tap spring */}
            <motion.img
              src="/kompi-search.webp"
              alt={t('settings.kompi.alt')}
              draggable={false}
              transition={
                shouldReduceMotion
                  ? undefined
                  : { type: 'spring', stiffness: 280, damping: 20 }
              }
              whileHover={
                isFinePointer && !shouldReduceMotion
                  ? { scale: 1.06, rotate: -3 }
                  : undefined
              }
              whileTap={shouldReduceMotion ? undefined : { scale: 0.96, rotate: 2 }}
              className="w-64 cursor-pointer object-contain drop-shadow-[0_18px_28px_color-mix(in_srgb,var(--shadow-ink)_16%,transparent)] select-none sm:w-80 lg:w-[clamp(24rem,31vw,34rem)]"
            />
          </motion.div>
        </motion.div>
      </div>
    </motion.div>
  );
}

function ExampleSlideBody({
  example,
  isSizer = false,
  slideDirection = 1,
  shouldReduceMotion = false,
}: {
  example: ExampleItem;
  isSizer?: boolean;
  slideDirection?: 1 | -1;
  shouldReduceMotion?: boolean;
}) {
  const { t } = useTranslation();

  const leftColumnVariants = {
    enter: (dir: number) =>
      shouldReduceMotion
        ? { opacity: 0 }
        : { opacity: 0, transform: `translateX(${dir * 20}px)` },
    center: shouldReduceMotion
      ? { opacity: 1, transition: { duration: 0.14 } }
      : {
          opacity: 1,
          transform: 'translateX(0px)',
          transition: { duration: 0.38, ease: EASE_OUT },
        },
    exit: (dir: number) =>
      shouldReduceMotion
        ? { opacity: 0, transition: { duration: 0.12 } }
        : {
            opacity: 0,
            transform: `translateX(${dir * -12}px)`,
            transition: { duration: 0.15, ease: EASE_OUT },
          },
  };

  const rightVisualVariants = {
    enter: shouldReduceMotion
      ? { opacity: 0 }
      : { opacity: 0, transform: 'translateY(-32px) scale(0.95)' },
    center: shouldReduceMotion
      ? { opacity: 1, transition: { duration: 0.14 } }
      : {
          opacity: 1,
          transform: 'translateY(0px) scale(1)',
          transition: { duration: 0.45, delay: 0.05, ease: EASE_OUT },
        },
    exit: shouldReduceMotion
      ? { opacity: 0, transition: { duration: 0.12 } }
      : {
          opacity: 0,
          transform: 'translateY(14px) scale(0.98)',
          transition: { duration: 0.18, ease: EASE_OUT },
        },
  };

  const leftContent = (
    <>
      <span
        className={`inline-flex items-center rounded-full border px-3 py-1 text-xs font-bold ${example.badgeClass}`}
      >
        {t(`landing.examples.${example.key}.badge`)}
      </span>

      {isSizer ? (
        <p className="mt-4 text-xl font-extrabold tracking-tight text-emerald-ink sm:text-2xl">
          {t(`landing.examples.${example.key}.title`)}
        </p>
      ) : (
        <h3 className="mt-4 text-xl font-extrabold tracking-tight text-emerald-ink sm:text-2xl">
          {t(`landing.examples.${example.key}.title`)}
        </h3>
      )}

      <p className="mt-3 text-sm leading-relaxed text-foreground/85 sm:text-base">
        {t(`landing.examples.${example.key}.description`)}
      </p>

      <div className="mt-5 space-y-3">
        <div>
          <p className="text-xs font-bold uppercase tracking-wider text-teal-ink">
            {t('landing.examples.mainServiceLabel')}
          </p>
          <div className="mt-1.5 inline-flex max-w-full items-center rounded-xl border border-teal-ink/20 bg-surface px-3 py-1.5 text-xs font-bold text-emerald-ink shadow-sm sm:text-sm">
            <span className="leading-snug">{example.mainService}</span>
          </div>
        </div>

        <div>
          <p className="text-xs font-bold uppercase tracking-wider text-foreground/70">
            {t('landing.examples.relatedServicesLabel')}
          </p>
          {example.relatedServices.length > 0 ? (
            <div className="mt-1.5 flex flex-wrap gap-2">
              {example.relatedServices.map((serviceName) => (
                <span
                  key={serviceName}
                  className="inline-flex max-w-full items-center rounded-xl border border-teal-ink/15 bg-surface/85 px-3 py-1.5 text-xs font-semibold text-emerald-ink"
                >
                  {serviceName}
                </span>
              ))}
            </div>
          ) : (
            <p className="mt-1.5 rounded-xl border border-dashed border-teal-ink/25 bg-surface/85 px-3 py-2 text-xs font-medium text-foreground/80">
              {t('landing.examples.grundsicherung.relatedPlaceholder')}
            </p>
          )}
        </div>

        {example.noteKey && (
          <p className="text-xs leading-relaxed text-foreground/70">
            {t(example.noteKey)}
          </p>
        )}
      </div>
    </>
  );

  const rightContent = (
    <div
      className={`rounded-2xl border border-teal-ink/15 bg-surface p-3 shadow-[0_12px_30px_color-mix(in_srgb,var(--shadow-ink)_10%,transparent)] sm:p-4 ${
        isSizer ? '' : 'landing-visual-float-down'
      }`}
    >
      <div className="flex aspect-[16/10] w-full flex-col items-center justify-center rounded-xl border-2 border-dashed border-teal-ink/25 bg-background-soft p-6 text-center">
        <div className="flex h-12 w-12 items-center justify-center rounded-2xl border border-teal-ink/15 bg-surface text-teal-ink">
          <GitBranch size={22} aria-hidden="true" />
        </div>
        <p className="mt-3 max-w-md text-xs font-bold text-emerald-ink sm:text-sm">
          {t(`landing.examples.${example.key}.placeholderTitle`)}
        </p>
      </div>
    </div>
  );

  return (
    <>
      {isSizer ? (
        <div className="lg:col-span-5">{leftContent}</div>
      ) : (
        <motion.div
          custom={slideDirection}
          variants={leftColumnVariants}
          className="lg:col-span-5"
        >
          {leftContent}
        </motion.div>
      )}

      {isSizer ? (
        <div className="lg:col-span-7 lg:mt-4 lg:-mb-4">{rightContent}</div>
      ) : (
        <motion.div
          variants={rightVisualVariants}
          className="lg:col-span-7 lg:mt-4 lg:-mb-4"
        >
          {rightContent}
        </motion.div>
      )}
    </>
  );
}

interface MobileScreenItem {
  key: 'map' | 'details' | 'profile';
  icon: typeof Compass;
  badgeClass: string;
  zIndexClass: string;
}

const MOBILE_SCREENS: readonly MobileScreenItem[] = [
  {
    key: 'map',
    icon: Compass,
    badgeClass: 'bg-mint-soft text-teal-ink',
    zIndexClass: 'z-30',
  },
  {
    key: 'details',
    icon: FileText,
    badgeClass: 'bg-sky-pill/65 text-emerald-ink',
    zIndexClass: 'z-20',
  },
  {
    key: 'profile',
    icon: Layers,
    badgeClass: 'bg-amber-soft/80 text-emerald-ink',
    zIndexClass: 'z-10',
  },
];

function MobilePhonesShowcase() {
  const { t } = useTranslation();
  const shouldReduceMotion = useReducedMotion();
  const sectionRef = useRef<HTMLElement>(null);

  const { scrollYProgress } = useScroll({
    target: sectionRef,
    offset: ['start 88%', 'start 44%'],
  });

  const smoothProgress = useSpring(scrollYProgress, {
    stiffness: 260,
    damping: 32,
    mass: 0.2,
  });

  const leftX = useTransform(smoothProgress, [0, 1], ['-6%', '-112%']);
  const leftY = useTransform(smoothProgress, [0, 1], [0, -10]);
  const leftRotate = useTransform(smoothProgress, [0, 1], [-3, -3.5]);

  const centerX = useTransform(smoothProgress, [0, 1], ['14%', '0%']);
  const centerY = useTransform(smoothProgress, [0, 1], [18, 14]);
  const centerRotate = useTransform(smoothProgress, [0, 1], [0.5, 0]);
  const centerScale = useTransform(smoothProgress, [0, 1], [0.95, 0.96]);

  const rightX = useTransform(smoothProgress, [0, 1], ['30%', '112%']);
  const rightY = useTransform(smoothProgress, [0, 1], [34, 26]);
  const rightRotate = useTransform(smoothProgress, [0, 1], [3, 3.5]);
  const rightScale = useTransform(smoothProgress, [0, 1], [0.88, 0.92]);

  const motionStyles = [
    shouldReduceMotion
      ? { x: '-112%', y: -10, rotate: -3.5, scale: 1.04 }
      : { x: leftX, y: leftY, rotate: leftRotate, scale: 1.04 },
    shouldReduceMotion
      ? { x: '0%', y: 14, rotate: 0, scale: 0.96 }
      : { x: centerX, y: centerY, rotate: centerRotate, scale: centerScale },
    shouldReduceMotion
      ? { x: '112%', y: 26, rotate: 3.5, scale: 0.92 }
      : { x: rightX, y: rightY, rotate: rightRotate, scale: rightScale },
  ];

  return (
    <section
      ref={sectionRef}
      aria-label={t('landing.mobileShowcase.ariaLabel')}
      className="relative overflow-x-clip bg-background-soft px-4 pt-2 pb-14 sm:px-6 sm:pt-4 sm:pb-20 lg:px-10 xl:px-14"
    >
      <div className="relative mx-auto max-w-[92rem]">
        {/* Soft mint rounded backdrop starting below the top of the phones */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 top-14 bottom-0 rounded-[2rem] border border-teal-ink/10 bg-mint-soft/75 sm:top-24 sm:rounded-[2.75rem]"
        />

        {/* Phone fan-out stage */}
        <div className="relative flex min-h-[290px] items-center justify-center pt-4 pb-10 sm:min-h-[430px] sm:pb-14 md:min-h-[520px] lg:min-h-[600px] xl:min-h-[640px]">
          {MOBILE_SCREENS.map((screen, index) => {
            const Icon = screen.icon;
            return (
              <motion.div
                key={screen.key}
                style={motionStyles[index]}
                className={`absolute aspect-[9/19] w-[110px] sm:w-44 md:w-56 lg:w-64 xl:w-[276px] ${screen.zIndexClass}`}
              >
                <div
                  className="shadow-ink flex h-full w-full flex-col overflow-hidden rounded-[1.5rem] border-2 border-emerald-ink bg-surface p-1.5 sm:rounded-[2.2rem] sm:p-2 lg:rounded-[2.5rem]"
                  style={{ ['--ink-shadow' as string]: 'var(--emerald-ink)' }}
                >
                  {/* Top status bar + Dynamic Island */}
                  <div className="flex items-center justify-between px-2 pt-0.5 pb-1 sm:px-3 sm:pt-1 sm:pb-1.5">
                    <span className="hidden text-[10px] font-bold text-emerald-ink sm:inline">
                      9:41
                    </span>
                    <span
                      aria-hidden="true"
                      className="mx-auto h-2.5 w-10 rounded-full bg-emerald-ink sm:mx-0 sm:h-3.5 sm:w-14"
                    />
                    <span className="hidden items-center gap-1 sm:flex" aria-hidden="true">
                      <span className="h-1.5 w-1.5 rounded-full bg-emerald-ink/65" />
                      <span className="h-1.5 w-3 rounded-full bg-emerald-ink" />
                    </span>
                  </div>

                  {/* Screen placeholder body */}
                  <div className="flex flex-1 flex-col items-center justify-center rounded-[1.1rem] border border-dashed border-teal-ink/25 bg-background-soft p-2 text-center sm:rounded-[1.6rem] sm:p-4">
                    <span
                      className={`inline-flex h-8 w-8 items-center justify-center rounded-xl sm:h-11 sm:w-11 sm:rounded-2xl ${screen.badgeClass}`}
                    >
                      <Icon size={18} aria-hidden="true" />
                    </span>

                    <span className="mt-2 hidden rounded-full border border-teal-ink/15 bg-surface px-2.5 py-0.5 text-[10px] font-bold tracking-wider text-teal-ink uppercase sm:inline-flex">
                      {t('landing.mobileShowcase.placeholderTag')}
                    </span>

                    <p className="mt-2 text-[10px] leading-tight font-extrabold text-emerald-ink sm:text-xs md:text-sm">
                      {t(`landing.mobileShowcase.screens.${screen.key}.title`)}
                    </p>

                    <p className="mt-1 hidden text-[11px] leading-snug text-foreground/70 md:block">
                      {t(`landing.mobileShowcase.screens.${screen.key}.note`)}
                    </p>
                  </div>

                  {/* Bottom home indicator */}
                  <div
                    aria-hidden="true"
                    className="mx-auto mt-1.5 h-1 w-1/3 rounded-full bg-emerald-ink/20"
                  />
                </div>
              </motion.div>
            );
          })}
        </div>
      </div>
    </section>
  );
}

function StepNumberCircle({
  number,
  isHovered,
  isPassed,
  sizeClass,
}: {
  number: 1 | 2 | 3 | 4;
  isHovered: boolean;
  isPassed: boolean;
  sizeClass: string;
}) {
  return (
    <span
      className={`relative flex items-center justify-center rounded-full border-2 text-base font-extrabold tabular-nums transition-[transform,background-color,border-color,color,box-shadow] duration-200 ease-[var(--ease-out)] ${sizeClass} ${
        isHovered
          ? 'border-teal-ink bg-teal-ink text-surface shadow-[0_8px_22px_color-mix(in_srgb,var(--teal-ink)_32%,transparent)] ring-4 ring-mint-soft motion-safe:scale-110'
          : isPassed
            ? 'border-teal-ink/40 bg-mint-soft text-teal-ink'
            : 'border-teal-ink/25 bg-surface text-teal-ink'
      }`}
    >
      {number}
    </span>
  );
}

function HowItWorksStepCardBody({
  step,
  isHovered,
}: {
  step: HowItWorksStepItem;
  isHovered: boolean;
}) {
  const { t } = useTranslation();
  const Icon = step.icon;

  return (
    <div className="relative z-10 flex h-full flex-col">
      <div className="flex items-center justify-between gap-3">
        <span
          className={`inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl transition-colors duration-200 ${
            isHovered
              ? 'border border-teal-ink/15 bg-surface text-teal-ink'
              : step.badgeClass
          }`}
        >
          <Icon size={18} aria-hidden="true" />
        </span>
        <span
          className={`text-[11px] font-bold tracking-wider uppercase tabular-nums transition-colors duration-200 ${
            isHovered ? 'text-teal-ink' : 'text-foreground/55'
          }`}
        >
          {t('landing.howItWorks.stepLabel', { number: step.number })}
        </span>
      </div>

      <h3 className="mt-4 text-lg font-extrabold tracking-tight text-emerald-ink">
        {t(`landing.howItWorks.steps.${step.key}.title`)}
      </h3>

      <p
        className={`mt-2 text-sm leading-relaxed transition-colors duration-200 ${
          isHovered ? 'text-foreground/85' : 'text-foreground/75'
        }`}
      >
        {t(`landing.howItWorks.steps.${step.key}.description`)}
      </p>

      <div className="mt-auto pt-5">
        <span
          className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-semibold transition-colors duration-200 ${
            isHovered
              ? 'border-teal-ink bg-teal-ink text-surface'
              : 'border-teal-ink/15 bg-background-soft text-teal-ink'
          }`}
        >
          <Icon size={12} aria-hidden="true" />
          <span>{t(`landing.howItWorks.steps.${step.key}.pill`)}</span>
        </span>
      </div>
    </div>
  );
}

function HowItWorksSection() {
  const { t } = useTranslation();
  const shouldReduceMotion = Boolean(useReducedMotion());
  const isFinePointer = useFinePointer();
  const [hoveredStep, setHoveredStep] = useState<number | null>(null);

  const lineFill =
    hoveredStep === null ? 0 : hoveredStep / (HOW_IT_WORKS_STEPS.length - 1);

  const getStepHandlers = (index: number) => ({
    onMouseEnter: () => {
      if (isFinePointer) setHoveredStep(index);
    },
    onMouseLeave: () => {
      if (isFinePointer) {
        setHoveredStep((prev) => (prev === index ? null : prev));
      }
    },
    onFocus: () => setHoveredStep(index),
    onBlur: () => setHoveredStep((prev) => (prev === index ? null : prev)),
  });

  const getStepCardClass = (isHovered: boolean) =>
    isHovered
      ? 'border-teal-ink/35 bg-mint-soft shadow-[0_16px_36px_color-mix(in_srgb,var(--shadow-ink)_10%,transparent)] motion-safe:-translate-y-1.5'
      : 'border-teal-ink/15 bg-surface shadow-[0_4px_18px_color-mix(in_srgb,var(--shadow-ink)_5%,transparent)]';

  return (
    <section
      id="how-it-works"
      className="scroll-mt-24 bg-background-soft px-4 py-16 sm:px-6 sm:py-24 lg:px-10 xl:px-14"
    >
      <div className="mx-auto max-w-[92rem]">
        <motion.div
          {...getRevealMotion(shouldReduceMotion)}
          className="mx-auto max-w-3xl text-center"
        >
          <span className="inline-flex items-center rounded-full border border-teal-ink/15 bg-mint-soft/75 px-3.5 py-1 text-xs font-bold tracking-wider text-teal-ink uppercase">
            {t('landing.howItWorks.eyebrow')}
          </span>
          <h2 className="mt-3 text-2xl font-extrabold tracking-tight text-emerald-ink sm:text-4xl">
            {t('landing.howItWorks.title')}
          </h2>
          <p className="mt-3 text-sm leading-relaxed text-foreground/75 sm:text-base">
            {t('landing.howItWorks.description')}
          </p>
        </motion.div>

        <div className="mt-12 sm:mt-14">
          {/* Desktop (lg+): horizontal line + 4 equal-height interactive cards */}
          <div className="hidden lg:block">
            <div className="relative mb-7">
              <div
                aria-hidden="true"
                className="pointer-events-none absolute top-1/2 right-[12.5%] left-[12.5%] h-[3px] -translate-y-1/2 rounded-full bg-teal-ink/15"
              />
              <div
                aria-hidden="true"
                style={{ transform: `scaleX(${lineFill})` }}
                className="pointer-events-none absolute top-1/2 right-[12.5%] left-[12.5%] h-[3px] origin-left -translate-y-1/2 rounded-full bg-teal-ink transition-transform duration-200 ease-[var(--ease-in-out)]"
              />
              <div className="relative z-10 grid grid-cols-4 gap-6 xl:gap-8">
                {HOW_IT_WORKS_STEPS.map((step, index) => (
                  <div
                    key={step.key}
                    onMouseEnter={() => {
                      if (isFinePointer) setHoveredStep(index);
                    }}
                    onMouseLeave={() => {
                      if (isFinePointer) {
                        setHoveredStep((prev) => (prev === index ? null : prev));
                      }
                    }}
                    className="flex justify-center"
                  >
                    <StepNumberCircle
                      number={step.number}
                      isHovered={hoveredStep === index}
                      isPassed={hoveredStep !== null && index < hoveredStep}
                      sizeClass="h-12 w-12"
                    />
                  </div>
                ))}
              </div>
            </div>

            <div className="grid grid-cols-4 items-stretch gap-6 xl:gap-8">
              {HOW_IT_WORKS_STEPS.map((step, index) => {
                const isHovered = hoveredStep === index;
                return (
                  <motion.article
                    key={step.key}
                    {...getRevealMotion(shouldReduceMotion, index * 0.075)}
                    tabIndex={0}
                    {...getStepHandlers(index)}
                    className={`relative flex flex-col overflow-hidden rounded-3xl border p-6 landing-step-card focus-ink xl:p-7 ${getStepCardClass(
                      isHovered,
                    )}`}
                  >
                    <HowItWorksStepCardBody step={step} isHovered={isHovered} />
                  </motion.article>
                );
              })}
            </div>
          </div>

          {/* Mobile & Tablet (< lg): vertical line + interactive cards */}
          <div className="relative lg:hidden">
            <div
              aria-hidden="true"
              className="pointer-events-none absolute top-6 bottom-6 left-5 w-[3px] -translate-x-1/2 rounded-full bg-teal-ink/15"
            />
            <div
              aria-hidden="true"
              style={{ transform: `scaleY(${lineFill})` }}
              className="pointer-events-none absolute top-6 bottom-6 left-5 w-[3px] origin-top -translate-x-1/2 rounded-full bg-teal-ink transition-transform duration-200 ease-[var(--ease-in-out)]"
            />
            <ol className="relative space-y-5">
              {HOW_IT_WORKS_STEPS.map((step, index) => {
                const isHovered = hoveredStep === index;
                return (
                  <motion.li
                    key={step.key}
                    {...getRevealMotion(shouldReduceMotion, index * 0.075)}
                    className="flex items-start gap-4"
                  >
                    <div
                      onMouseEnter={() => {
                        if (isFinePointer) setHoveredStep(index);
                      }}
                      onMouseLeave={() => {
                        if (isFinePointer) {
                          setHoveredStep((prev) => (prev === index ? null : prev));
                        }
                      }}
                      className="relative z-10 mt-1 shrink-0"
                    >
                      <StepNumberCircle
                        number={step.number}
                        isHovered={isHovered}
                        isPassed={hoveredStep !== null && index < hoveredStep}
                        sizeClass="h-10 w-10"
                      />
                    </div>
                    <article
                      tabIndex={0}
                      {...getStepHandlers(index)}
                      onClick={() =>
                        setHoveredStep((prev) => (prev === index ? null : index))
                      }
                      className={`relative flex flex-1 flex-col overflow-hidden rounded-3xl border p-5 landing-step-card focus-ink ${getStepCardClass(
                        isHovered,
                      )}`}
                    >
                      <HowItWorksStepCardBody step={step} isHovered={isHovered} />
                    </article>
                  </motion.li>
                );
              })}
            </ol>
          </div>
        </div>

        <div className="mt-10 flex justify-center sm:mt-12">
          <Link
            to="/map"
            className="group inline-flex min-h-11 items-center justify-center gap-2 rounded-full border border-teal-ink bg-teal-ink px-6 text-sm font-semibold text-surface landing-press hover:bg-emerald-ink focus-ink"
          >
            <span>{t('landing.howItWorks.cta')}</span>
            <ArrowRight size={16} aria-hidden="true" className="landing-arrow-nudge" />
          </Link>
        </div>
      </div>
    </section>
  );
}

function WhyFolderPanelContent({
  card,
  isSizer = false,
  shouldReduceMotion = false,
}: {
  card: WhyCardItem;
  isSizer?: boolean;
  shouldReduceMotion?: boolean;
}) {
  const { t } = useTranslation();
  const Icon = card.icon;
  const rawBullets = t(`landing.why.cards.${card.key}.bullets`, {
    returnObjects: true,
  });
  const bullets = Array.isArray(rawBullets) ? (rawBullets as string[]) : [];

  const eyebrowTextClass =
    card.key === 'graph'
      ? 'text-background'
      : card.isDark
        ? 'text-mint-soft'
        : 'text-teal-ink';
  const headingClass = card.isDark ? 'text-surface' : 'text-emerald-ink';
  const descriptionClass = card.isDark
    ? 'text-surface/82'
    : 'text-emerald-ink/80';
  const bulletBadgeClass = card.isDark
    ? 'bg-surface/15 text-background'
    : 'bg-emerald-ink/12 text-emerald-ink';
  const bulletTextClass = card.isDark ? 'text-surface/90' : 'text-emerald-ink';
  const ctaClass = card.isDark
    ? 'bg-surface text-emerald-ink hover:bg-mint-soft'
    : 'bg-teal-ink text-surface hover:bg-emerald-ink';

  const textColumnVariants = {
    enter: shouldReduceMotion
      ? { opacity: 0 }
      : { opacity: 0, transform: 'translateY(14px)' },
    center: shouldReduceMotion
      ? { opacity: 1, transition: { duration: 0.14 } }
      : {
          opacity: 1,
          transform: 'translateY(0px)',
          transition: { duration: 0.38, ease: EASE_OUT },
        },
    exit: shouldReduceMotion
      ? { opacity: 0, transition: { duration: 0.12 } }
      : {
          opacity: 0,
          transform: 'translateY(-8px)',
          transition: { duration: 0.15, ease: EASE_OUT },
        },
  };

  const visualColumnVariants = {
    enter: shouldReduceMotion
      ? { opacity: 0 }
      : { opacity: 0, transform: 'translateY(34px) scale(0.95)' },
    center: shouldReduceMotion
      ? { opacity: 1, transition: { duration: 0.14 } }
      : {
          opacity: 1,
          transform: 'translateY(0px) scale(1)',
          transition: { duration: 0.45, delay: 0.05, ease: EASE_OUT },
        },
    exit: shouldReduceMotion
      ? { opacity: 0, transition: { duration: 0.12 } }
      : {
          opacity: 0,
          transform: 'translateY(-14px) scale(0.98)',
          transition: { duration: 0.18, ease: EASE_OUT },
        },
  };

  const leftContent = (
    <>
      <div
        className={`inline-flex items-center gap-2 text-xs font-bold tracking-wide sm:text-sm ${eyebrowTextClass}`}
      >
        <Icon size={16} aria-hidden="true" />
        <span>{t(`landing.why.cards.${card.key}.title`)}</span>
      </div>

      <h3
        className={`why-panel-heading mt-3 text-2xl leading-[1.12] font-extrabold tracking-tight sm:text-3xl lg:text-[2.35rem] ${headingClass}`}
      >
        {t(`landing.why.cards.${card.key}.tagline`)}
      </h3>

      <p
        className={`why-panel-desc mt-4 max-w-xl text-sm leading-relaxed sm:text-base ${descriptionClass}`}
      >
        {t(`landing.why.cards.${card.key}.description`)}
      </p>

      <ul className="why-panel-bullets mt-6 grid grid-cols-1 gap-2.5 sm:grid-cols-2">
        {bullets.map((bullet) => (
          <li
            key={bullet}
            className={`flex items-start gap-2.5 text-sm font-medium ${bulletTextClass}`}
          >
            <span
              className={`mt-0.5 inline-flex h-5 w-5 shrink-0 items-center justify-center rounded-full ${bulletBadgeClass}`}
            >
              <Check size={12} aria-hidden="true" />
            </span>
            <span>{bullet}</span>
          </li>
        ))}
      </ul>

      <div className="why-panel-cta mt-8">
        {isSizer ? (
          <span
            className={`inline-flex min-h-11 items-center justify-center gap-2 rounded-full px-6 text-sm font-bold ${ctaClass}`}
          >
            <span>{t('landing.why.cta')}</span>
            <ArrowRight size={15} aria-hidden="true" />
          </span>
        ) : (
          <Link
            to="/map"
            className={`group inline-flex min-h-11 items-center justify-center gap-2 rounded-full px-6 text-sm font-bold shadow-[0_8px_20px_color-mix(in_srgb,var(--shadow-ink)_18%,transparent)] landing-press focus-ink ${ctaClass}`}
          >
            <span>{t('landing.why.cta')}</span>
            <ArrowRight size={15} aria-hidden="true" className="landing-arrow-nudge" />
          </Link>
        )}
      </div>
    </>
  );

  const rightContent = (
    <div
      className={`why-visual-card relative flex aspect-[4/3.6] w-full flex-col items-center justify-center overflow-hidden rounded-[1.5rem] p-6 text-center shadow-[0_18px_42px_color-mix(in_srgb,var(--shadow-ink)_20%,transparent)] sm:aspect-[4/3.6] sm:p-8 ${
        isSizer ? '' : 'landing-visual-float'
      } ${card.visualCardClass}`}
    >
      {/* Decorative brand-token geometric accents */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 overflow-hidden"
      >
        {card.key === 'graph' && (
          <>
            <span className="absolute -top-8 -right-8 h-36 w-36 rounded-full bg-mint-soft blur-2xl" />
            <span className="absolute -bottom-10 left-4 h-28 w-44 rounded-full bg-background/35 blur-2xl" />
            <div className="absolute inset-x-10 top-6 flex flex-col items-center gap-2.5 opacity-25">
              <span className="h-9 w-3/4 rounded-full bg-emerald-ink" />
              <span className="h-9 w-5/6 rounded-full bg-teal-ink" />
              <span className="h-9 w-2/3 rounded-full bg-background" />
            </div>
          </>
        )}
        {card.key === 'ai' && (
          <>
            <span className="absolute -top-6 left-6 h-32 w-32 rounded-full bg-sky-pill/55 blur-2xl" />
            <span className="absolute right-4 -bottom-8 h-36 w-36 rounded-full bg-mint-soft blur-2xl" />
            <div className="absolute inset-x-8 top-6 flex flex-col gap-2 opacity-20">
              <span className="h-7 w-2/3 self-start rounded-2xl bg-teal-ink" />
              <span className="h-7 w-3/4 self-end rounded-2xl bg-emerald-ink" />
            </div>
          </>
        )}
        {card.key === 'favorites' && (
          <>
            <span className="absolute -top-10 -right-6 h-40 w-40 rounded-full bg-teal-ink/45 blur-2xl" />
            <span className="absolute -bottom-8 -left-6 h-36 w-36 rounded-full bg-background/18 blur-2xl" />
            <div className="absolute inset-x-8 bottom-6 flex items-end justify-center gap-2.5 opacity-25">
              <span className="h-24 w-8 rounded-full bg-background" />
              <span className="h-16 w-8 rounded-full bg-mint-soft" />
              <span className="h-28 w-8 rounded-full bg-sky-pill" />
              <span className="h-20 w-8 rounded-full bg-peach" />
            </div>
          </>
        )}
        {card.key === 'language' && (
          <>
            <span className="absolute -top-8 left-1/3 h-36 w-36 rounded-full bg-teal-ink/50 blur-2xl" />
            <span className="absolute -right-8 -bottom-8 h-36 w-36 rounded-full bg-mint-soft/20 blur-2xl" />
            <div className="absolute top-6 right-6 left-6 grid grid-cols-2 gap-2.5 opacity-20">
              <span className="h-8 rounded-full bg-mint-soft" />
              <span className="h-8 rounded-full bg-sky-pill" />
              <span className="h-8 rounded-full bg-amber-soft" />
              <span className="h-8 rounded-full bg-peach" />
            </div>
          </>
        )}
      </div>

      {/* Foreground visual slot */}
      <div className="relative z-10 flex flex-col items-center">
        <span
          className={`inline-flex h-14 w-14 items-center justify-center rounded-2xl border shadow-sm ${
            card.isDark
              ? 'border-teal-ink/15 bg-mint-soft text-teal-ink'
              : 'border-surface/15 bg-teal-ink text-mint-soft'
          }`}
        >
          <Icon size={26} aria-hidden="true" />
        </span>

        <p
          className={`mt-4 text-sm font-extrabold tracking-tight ${
            card.isDark ? 'text-emerald-ink' : 'text-surface'
          }`}
        >
          {t(`landing.why.cards.${card.key}.title`)}
        </p>

        <span
          className={`mt-3 inline-flex rounded-xl border border-dashed px-3 py-1.5 text-[11px] font-semibold ${
            card.isDark
              ? 'border-teal-ink/25 bg-surface/85 text-foreground/70'
              : 'border-surface/25 bg-teal-ink/55 text-surface/80'
          }`}
        >
          {t('landing.why.visualSlotLabel')}
        </span>
      </div>
    </div>
  );

  return (
    <div className="why-panel-grid grid items-center gap-8 lg:grid-cols-12 lg:gap-12">
      {/* Left column: feature story, bullets & CTA */}
      {isSizer ? (
        <div className="lg:col-span-7">{leftContent}</div>
      ) : (
        <motion.div variants={textColumnVariants} className="lg:col-span-7">
          {leftContent}
        </motion.div>
      )}

      {/* Right column: contrasting rounded visual preview frame */}
      {isSizer ? (
        <div className="why-visual-wrap lg:col-span-5 lg:-mt-5 lg:mb-3">
          {rightContent}
        </div>
      ) : (
        <motion.div
          variants={visualColumnVariants}
          className="why-visual-wrap lg:col-span-5 lg:-mt-5 lg:mb-3"
        >
          {rightContent}
        </motion.div>
      )}
    </div>
  );
}

function WhyFoldersSection() {
  const { t } = useTranslation();
  const shouldReduceMotion = Boolean(useReducedMotion());
  const [activeIndex, setActiveIndex] = useState(0);

  const activeCard = WHY_CARDS[activeIndex];

  const handleTabsKeyDown = (event: ReactKeyboardEvent<HTMLDivElement>) => {
    if (event.key === 'ArrowRight') {
      event.preventDefault();
      setActiveIndex((prev) => (prev + 1) % WHY_CARDS.length);
    } else if (event.key === 'ArrowLeft') {
      event.preventDefault();
      setActiveIndex(
        (prev) => (prev - 1 + WHY_CARDS.length) % WHY_CARDS.length,
      );
    }
  };

  return (
    <section
      id="why-dkompass"
      className="why-section scroll-mt-24 bg-background-soft px-4 py-16 sm:px-6 sm:py-24 lg:px-10 xl:px-14"
    >
      <div className="mx-auto max-w-[92rem]">
        <motion.div
          {...getRevealMotion(shouldReduceMotion)}
          className="mx-auto max-w-3xl text-center"
        >
          <span className="inline-flex items-center rounded-full border border-teal-ink/15 bg-mint-soft/75 px-3.5 py-1 text-xs font-bold tracking-wider text-teal-ink uppercase">
            {t('landing.why.eyebrow')}
          </span>
          <h2 className="why-section-title mt-3 text-2xl font-extrabold tracking-tight text-emerald-ink sm:text-4xl">
            {t('landing.why.title')}
          </h2>
          <p className="why-section-desc mt-3 text-sm leading-relaxed text-foreground/75 sm:text-base">
            {t('landing.why.description')}
          </p>
        </motion.div>

        {/* Stacked File-Folder Showcase */}
        <motion.div
          {...getRevealMotion(shouldReduceMotion, 0.06, 0.1)}
          className="why-showcase mt-12"
        >
          {/* Top 4 folder tabs inset past the top corner radii + concave fillets */}
          <LayoutGroup id="why-folder-tabs">
            <div
              role="tablist"
              aria-label={t('landing.why.title')}
              onKeyDown={handleTabsKeyDown}
              className="grid grid-cols-4 items-end gap-1.5 px-6 sm:gap-2 sm:px-8"
            >
              {WHY_CARDS.map((card, index) => {
                const isActive = index === activeIndex;
                return (
                  <button
                    key={card.key}
                    type="button"
                    role="tab"
                    id={`why-folder-tab-${card.key}`}
                    aria-selected={isActive}
                    aria-controls={`why-folder-panel-${card.key}`}
                    data-inactive={!isActive ? 'true' : undefined}
                    onClick={() => setActiveIndex(index)}
                    className={`relative -mb-[1px] flex cursor-pointer items-center gap-1.5 rounded-t-xl px-2.5 pt-2.5 pb-3 text-left landing-folder-tab focus-ink sm:gap-2 sm:rounded-t-2xl sm:px-5 sm:pt-3 sm:pb-3.5 ${
                      card.surfaceClass
                    } ${card.tabTextClass} ${
                      isActive
                        ? 'z-20'
                        : 'z-0 shadow-[inset_0_-8px_14px_color-mix(in_srgb,var(--shadow-ink)_14%,transparent)]'
                    }`}
                  >
                    {isActive && (
                      <motion.span
                        layoutId="why-folder-active-indicator"
                        aria-hidden="true"
                        transition={
                          shouldReduceMotion
                            ? { duration: 0.12 }
                            : INDICATOR_SPRING
                        }
                        className={`pointer-events-none absolute inset-x-3 top-1.5 h-[3px] rounded-full sm:inset-x-5 ${
                          card.isDark ? 'bg-background' : 'bg-teal-ink'
                        }`}
                      />
                    )}
                    <svg
                      aria-hidden="true"
                      viewBox="0 0 12 13"
                      className={`pointer-events-none absolute bottom-0 -left-2.5 h-[11px] w-2.5 transition-opacity duration-300 ease-[var(--ease-out)] sm:-left-3 sm:h-[13px] sm:w-3 ${
                        card.filletTextClass
                      } ${isActive ? 'opacity-100' : 'opacity-0'}`}
                    >
                      <path
                        d="M12 0 A12 12 0 0 1 0 12 L0 13 L12 13 Z"
                        fill="currentColor"
                      />
                    </svg>
                    <svg
                      aria-hidden="true"
                      viewBox="0 0 12 13"
                      className={`pointer-events-none absolute right-[-10px] bottom-0 h-[11px] w-2.5 transition-opacity duration-300 ease-[var(--ease-out)] sm:-right-3 sm:h-[13px] sm:w-3 ${
                        card.filletTextClass
                      } ${isActive ? 'opacity-100' : 'opacity-0'}`}
                    >
                      <path
                        d="M0 0 A12 12 0 0 0 12 12 L12 13 L0 13 Z"
                        fill="currentColor"
                      />
                    </svg>
                    <span className="shrink-0 text-[10px] font-bold opacity-65 tabular-nums sm:text-xs">
                      {card.number}
                    </span>
                    <span className="truncate text-[11px] font-bold sm:text-sm">
                      {t(`landing.why.cards.${card.key}.tabLabel`)}
                    </span>
                  </button>
                );
              })}
            </div>
          </LayoutGroup>

          {/* Active folder panel body with uniform clean corners and CSS Grid height lock */}
          <div
            role="tabpanel"
            id={`why-folder-panel-${activeCard.key}`}
            aria-labelledby={`why-folder-tab-${activeCard.key}`}
            className={`why-panel relative z-10 overflow-visible rounded-xl p-6 shadow-[0_24px_60px_color-mix(in_srgb,var(--shadow-ink)_14%,transparent)] transition-[background-color,box-shadow] duration-[420ms] ease-[var(--ease-out)] sm:rounded-[1.25rem] sm:p-10 lg:p-12 ${activeCard.surfaceClass}`}
          >
            <div className="grid">
              {WHY_CARDS.map((card) => (
                <div
                  key={`sizer-${card.key}`}
                  aria-hidden="true"
                  className="pointer-events-none invisible col-start-1 row-start-1 select-none"
                >
                  <WhyFolderPanelContent card={card} isSizer />
                </div>
              ))}

              <AnimatePresence initial={false}>
                <motion.div
                  key={activeCard.key}
                  variants={{
                    enter: {},
                    center: {},
                    exit: {
                      pointerEvents: 'none' as const,
                      transition: { duration: 0.18 },
                    },
                  }}
                  initial="enter"
                  animate="center"
                  exit="exit"
                  className="col-start-1 row-start-1"
                >
                  <WhyFolderPanelContent
                    card={activeCard}
                    shouldReduceMotion={shouldReduceMotion}
                  />
                </motion.div>
              </AnimatePresence>
            </div>
          </div>
        </motion.div>
      </div>
    </section>
  );
}

function LandingFooter({ onScrollTop }: { onScrollTop: () => void }) {
  const { t } = useTranslation();
  const shouldReduceMotion = Boolean(useReducedMotion());
  const isFinePointer = useFinePointer();

  return (
    <footer className="relative overflow-hidden border-t border-teal-ink/10 bg-background-soft px-4 pt-12 pb-0 sm:px-6 sm:pt-14 lg:px-10 xl:px-14">
      {/* Atmospheric bottom mist using strictly existing theme tokens */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 bottom-0 h-56 bg-gradient-to-t from-mint-soft/90 via-mint-soft/35 to-transparent sm:h-72 lg:h-80"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -left-12 bottom-0 h-52 w-80 rounded-full bg-background/30 blur-3xl sm:h-64 sm:w-[26rem]"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -right-16 bottom-0 h-44 w-72 rounded-full bg-sky-pill/25 blur-3xl sm:h-56 sm:w-96"
      />

      {/* Top tier: existing brand + legal links aligned with header */}
      <div className="relative z-10 mx-auto flex max-w-[92rem] flex-col gap-6 md:flex-row md:items-center md:justify-between">
        <div className="space-y-2">
          <Link
            to="/"
            onClick={onScrollTop}
            aria-label={t('landing.nav.homeAria')}
            className="group inline-flex items-center rounded-full landing-press focus-ink"
          >
            <BrandLogo />
          </Link>
          <p className="max-w-sm text-xs leading-relaxed text-foreground/70 sm:text-sm">
            {t('landing.footer.tagline')}
          </p>
        </div>

        <div className="flex flex-col gap-3 md:items-end">
          <nav
            aria-label="Footer navigation"
            className="flex flex-wrap items-center gap-4 text-sm font-semibold text-emerald-ink"
          >
            <a
              href="#datenschutz"
              onClick={(event) => event.preventDefault()}
              className="rounded-full py-1 landing-press hover:text-teal-ink focus-ink"
            >
              {t('landing.footer.datenschutz')}
            </a>
            <a
              href="#impressum"
              onClick={(event) => event.preventDefault()}
              className="rounded-full py-1 landing-press hover:text-teal-ink focus-ink"
            >
              {t('landing.footer.impressum')}
            </a>
          </nav>
          <p className="text-xs text-foreground/55">
            {t('landing.footer.placeholderNote')}
          </p>
        </div>
      </div>

      {/* Bottom showcase stage: giant DKOMPASS wordmark + full-body Kompi */}
      <div className="relative z-10 mx-auto mt-6 flex min-h-[120px] max-w-[92rem] items-end sm:mt-8 sm:min-h-[170px] md:min-h-[195px] lg:mt-10 lg:min-h-[240px] xl:min-h-[270px]">
        <motion.div
          aria-hidden="true"
          initial={
            shouldReduceMotion
              ? undefined
              : { opacity: 0, transform: 'translateY(20px)' }
          }
          whileInView={
            shouldReduceMotion
              ? undefined
              : { opacity: 1, transform: 'translateY(0px)' }
          }
          viewport={{ once: true, amount: 0.15 }}
          transition={{ duration: 0.55, ease: EASE_OUT }}
          className="w-full"
        >
          <p className="w-full bg-gradient-to-b from-emerald-ink/22 via-emerald-ink/14 to-transparent bg-clip-text pb-2 text-right text-[clamp(3.75rem,15.5vw,13.5rem)] leading-[0.82] font-extrabold tracking-[-0.05em] text-transparent select-none sm:pb-4 lg:pb-6">
            DKompass
          </p>
        </motion.div>

        {/* Full-body Kompi on the left looking right through his magnifying glass at DKOMPASS */}
        <motion.div
          aria-hidden="true"
          initial={shouldReduceMotion ? undefined : { opacity: 0, y: '28%' }}
          whileInView={shouldReduceMotion ? undefined : { opacity: 1, y: '0%' }}
          viewport={{ once: true, amount: 0.15 }}
          transition={{ duration: 0.65, delay: 0.08, ease: EASE_OUT }}
          className="pointer-events-auto absolute bottom-2 left-0 z-20 sm:bottom-3 sm:left-[2%] lg:bottom-4 lg:left-[3%]"
        >
          <motion.img
            src="/kompi-search.webp"
            alt=""
            aria-hidden="true"
            draggable={false}
            loading="lazy"
            whileHover={
              isFinePointer && !shouldReduceMotion
                ? { y: -12, rotate: 2.5 }
                : undefined
            }
            whileTap={
              shouldReduceMotion ? undefined : { y: 4, scale: 0.98 }
            }
            transition={
              shouldReduceMotion
                ? undefined
                : { type: 'spring', stiffness: 240, damping: 20 }
            }
            className="w-32 cursor-pointer object-contain drop-shadow-[0_18px_32px_color-mix(in_srgb,var(--shadow-ink)_22%,transparent)] select-none sm:w-44 md:w-52 lg:w-64 xl:w-72"
          />
        </motion.div>
      </div>
    </footer>
  );
}

export function LandingPage() {
  const { t } = useTranslation();
  const { isAuthenticated } = useAuth();
  const shouldReduceMotion = Boolean(useReducedMotion());
  const { scrollTo, isLenisActive } = useLandingLenis();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [activeExampleIndex, setActiveExampleIndex] = useState(0);
  const [slideDirection, setSlideDirection] = useState<1 | -1>(1);

  const totalExamples = EXAMPLE_ITEMS.length;
  const activeExample = EXAMPLE_ITEMS[activeExampleIndex];

  function goPrev() {
    setSlideDirection(-1);
    setActiveExampleIndex((prev) => (prev - 1 + totalExamples) % totalExamples);
  }

  function goNext() {
    setSlideDirection(1);
    setActiveExampleIndex((prev) => (prev + 1) % totalExamples);
  }

  function goTo(index: number) {
    if (index === activeExampleIndex) return;
    setSlideDirection(index > activeExampleIndex ? 1 : -1);
    setActiveExampleIndex(index);
  }

  function handleDragEnd(
    _event: MouseEvent | TouchEvent | PointerEvent,
    info: PanInfo,
  ) {
    if (info.offset.x < -45 || info.velocity.x < -250) {
      goNext();
    } else if (info.offset.x > 45 || info.velocity.x > 250) {
      goPrev();
    }
  }

  function handleCarouselKeyDown(event: ReactKeyboardEvent<HTMLDivElement>) {
    if (event.key === 'ArrowLeft') {
      event.preventDefault();
      goPrev();
    } else if (event.key === 'ArrowRight') {
      event.preventDefault();
      goNext();
    }
  }

  const revealMotion = getRevealMotion(shouldReduceMotion);

  const heroMotion = (delay = 0) =>
    shouldReduceMotion
      ? {}
      : {
          initial: { opacity: 0, transform: 'translateY(14px)' },
          animate: { opacity: 1, transform: 'translateY(0px)' },
          transition: { duration: 0.45, delay, ease: EASE_OUT },
        };

  return (
    <MotionConfig reducedMotion="user">
      <div className="min-h-screen overflow-x-clip bg-background-soft text-emerald-ink antialiased">
        {/* ───────────── Block 1: Header (DesktopSidebar-inspired floating bar) ───────────── */}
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
                    scrollTo(0);
                  }}
                  aria-label={t('landing.nav.homeAria')}
                  className="group inline-flex min-h-10 shrink-0 items-center rounded-2xl border border-teal-ink/10 bg-mint-soft/60 px-2.5 py-1 backdrop-blur-sm landing-press hover:bg-mint-soft/85 focus-ink sm:min-h-11 sm:px-3"
                >
                  <BrandLogo />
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

                    <Link
                      to="/map"
                      className="group inline-flex min-h-9 items-center gap-1.5 rounded-full border border-teal-ink bg-teal-ink px-4 text-xs font-semibold text-surface shadow-[0_2px_8px_color-mix(in_srgb,var(--shadow-ink)_10%,transparent)] landing-press hover:bg-emerald-ink focus-ink"
                    >
                      <span>{t('landing.nav.startFree')}</span>
                      <ArrowRight size={14} aria-hidden="true" className="landing-arrow-nudge" />
                    </Link>
                  </>
                ) : (
                  <>
                    <Link
                      to="/map"
                      className="group inline-flex min-h-9 items-center gap-1.5 rounded-full border border-teal-ink bg-teal-ink px-4 text-xs font-semibold text-surface shadow-[0_2px_8px_color-mix(in_srgb,var(--shadow-ink)_10%,transparent)] landing-press hover:bg-emerald-ink focus-ink"
                    >
                      <span>{t('landing.nav.startFree')}</span>
                      <ArrowRight size={14} aria-hidden="true" className="landing-arrow-nudge" />
                    </Link>
                    <UserMenu />
                  </>
                )}
              </div>

              <div className="flex items-center gap-2 lg:hidden">
                <ThemeSwitcher />
                <LanguageSwitcher />
                {isAuthenticated && <UserMenu />}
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

                    <Link
                      to="/map"
                      onClick={() => setMobileMenuOpen(false)}
                      className="group inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-full border border-teal-ink bg-teal-ink px-5 text-sm font-semibold text-surface shadow-[0_2px_8px_color-mix(in_srgb,var(--shadow-ink)_10%,transparent)] landing-press hover:bg-emerald-ink focus-ink"
                    >
                      <span>{t('landing.nav.startFree')}</span>
                      <ArrowRight size={16} aria-hidden="true" className="landing-arrow-nudge" />
                    </Link>
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        </header>

        <main>
          {/* ───────────── Block 2: Hero ───────────── */}
          <section className="relative overflow-hidden bg-background-soft px-4 pt-10 pb-12 sm:px-6 sm:pt-14 sm:pb-16 lg:flex lg:min-h-[clamp(600px,86svh,880px)] lg:items-center lg:px-10 lg:py-12 xl:px-14">
            <div
              aria-hidden="true"
              className="pointer-events-none absolute -top-24 left-1/2 h-80 w-80 -translate-x-[120%] rounded-full bg-mint-soft/80 blur-3xl"
            />
            <div
              aria-hidden="true"
              className="pointer-events-none absolute top-12 right-0 h-72 w-72 translate-x-1/4 rounded-full bg-sky-pill/35 blur-3xl"
            />
            <div
              aria-hidden="true"
              className="pointer-events-none absolute bottom-0 left-1/3 h-64 w-64 rounded-full bg-peach/25 blur-3xl"
            />

            <div className="relative mx-auto grid w-full max-w-[92rem] grid-cols-1 items-center gap-10 px-2.5 sm:px-3.5 lg:grid-cols-12 lg:gap-12">
              <div className="text-center lg:col-span-6 lg:text-left">
                <motion.div
                  {...heroMotion(0)}
                  className="mb-4 flex flex-wrap items-center justify-center gap-3 lg:justify-start"
                >
                  <span className="font-script-brutal -rotate-2 text-2xl font-bold text-teal-ink sm:text-3xl">
                    {t('landing.hero.eyebrow')}
                  </span>
                  <span className="inline-flex items-center gap-1.5 rounded-full border border-teal-ink/20 bg-acid-yellow/80 px-3.5 py-1 text-xs font-bold text-emerald-ink">
                    <Compass size={14} aria-hidden="true" className="text-teal-ink" />
                    {t('landing.hero.badge')}
                  </span>
                </motion.div>

                <motion.h1
                  {...heroMotion(0.06)}
                  className="text-[clamp(2.1rem,3.6vw,4.25rem)] leading-[1.06] font-extrabold tracking-tight text-emerald-ink"
                >
                  {t('landing.hero.title')}
                </motion.h1>

                <motion.p
                  {...heroMotion(0.12)}
                  className="mx-auto mt-5 max-w-xl text-base leading-relaxed text-foreground/80 sm:text-lg lg:mx-0 2xl:max-w-2xl 2xl:text-xl"
                >
                  {t('landing.hero.description')}
                </motion.p>

                <motion.div
                  {...heroMotion(0.18)}
                  className="mt-8 flex flex-col items-center justify-center gap-3.5 sm:flex-row sm:gap-4 lg:justify-start"
                >
                  <Link
                    to="/map"
                    className="group inline-flex min-h-12 w-full items-center justify-center gap-2 rounded-full border border-teal-ink bg-teal-ink px-7 text-sm font-semibold text-surface shadow-[0_6px_18px_color-mix(in_srgb,var(--shadow-ink)_12%,transparent)] landing-press hover:bg-emerald-ink focus-ink sm:w-auto 2xl:min-h-13 2xl:px-8 2xl:text-base"
                  >
                    <span>{t('landing.hero.primaryCta')}</span>
                    <ArrowRight size={16} aria-hidden="true" className="landing-arrow-nudge" />
                  </Link>
                </motion.div>
              </div>

              <div className="flex justify-center lg:col-span-6 lg:justify-end">
                <HeroKompiStage />
              </div>
            </div>
          </section>

          {/* ───────────── Block 2.5: Mobile Phones Fan-Out Showcase ───────────── */}
          <MobilePhonesShowcase />

          {/* ───────────── Block 3: Product Showcase ───────────── */}
          <section
            id="product-showcase"
            className="relative bg-background-soft pt-4 pb-16 sm:pb-24"
          >
            <motion.div {...revealMotion} className="mx-auto max-w-5xl px-4 text-center sm:px-6 lg:px-8">
              <span className="inline-flex items-center gap-1.5 rounded-full border border-teal-ink/15 bg-mint-soft/75 px-3.5 py-1 text-xs font-bold uppercase tracking-wider text-teal-ink">
                {t('landing.showcase.eyebrow')}
              </span>
              <h2 className="mt-3 text-2xl font-extrabold tracking-tight text-emerald-ink sm:text-3xl lg:text-4xl">
                {t('landing.showcase.title')}
              </h2>
              <p className="mx-auto mt-2 max-w-2xl text-sm text-foreground/75 sm:text-base">
                {t('landing.showcase.subtitle')}
              </p>
            </motion.div>

            {/* Mobile & Tablet: clean static card */}
            <motion.div
              {...getRevealMotion(shouldReduceMotion, 0.06)}
              className="mx-auto mt-8 max-w-5xl px-4 sm:px-6 lg:hidden"
            >
              <div className="overflow-hidden rounded-3xl border border-teal-ink/15 bg-surface shadow-[0_20px_50px_color-mix(in_srgb,var(--shadow-ink)_10%,transparent)]">
                <div className="flex items-center justify-between border-b border-teal-ink/10 bg-background-soft px-4 py-3 sm:px-6">
                  <div className="flex items-center gap-1.5" aria-hidden="true">
                    <span className="h-2.5 w-2.5 rounded-full bg-peach" />
                    <span className="h-2.5 w-2.5 rounded-full bg-amber-pill" />
                    <span className="h-2.5 w-2.5 rounded-full bg-background" />
                  </div>
                  <span className="text-xs font-semibold text-foreground/65">
                    {t('landing.showcase.windowLabel')}
                  </span>
                  <span className="w-10" aria-hidden="true" />
                </div>
                <img
                  src="/landing/map_page.png"
                  alt={t('landing.showcase.windowLabel')}
                  loading="lazy"
                  className="block h-auto w-full object-cover"
                />
              </div>
            </motion.div>

            {/* Desktop (lg+): ScrollExpand theater stage */}
            <div className="mt-6 hidden lg:block">
              <ScrollExpand
                src="/landing/map_page.png"
                alt={t('landing.showcase.windowLabel')}
                imageFit="contain"
                title={t('landing.showcase.expandTitle')}
                titleClassName="text-peach"
                scrollHint={t('landing.showcase.scrollHint')}
                stageFrameClassName="rounded-[2rem] border border-teal-ink/25 bg-media-stage p-3 lg:rounded-[2.75rem] lg:p-5"
                useWindowScroll
                topOffset={88}
                startWidth={48}
                startHeight={58}
                endWidth={100}
                endHeight={100}
                startRadius={28}
                endRadius={22}
                mediaZoom={1.16}
                scrollDistance={0.75}
                holdDistance={0.2}
                smoothing={isLenisActive ? 0 : 0.12}
                overlayScrim={0.42}
                scrimMode="fadeOut"
                scrimTone="dark"
                overlayAlign="bottom"
              >
                <div className="flex w-full max-w-3xl flex-col items-center justify-between gap-3 rounded-2xl border border-teal-ink/20 bg-mint-soft/90 px-5 py-3.5 text-left text-emerald-ink shadow-[0_14px_34px_color-mix(in_srgb,var(--shadow-ink)_14%,transparent)] backdrop-blur-md sm:flex-row sm:gap-5 sm:rounded-full sm:px-6 sm:py-3">
                  <div>
                    <h3 className="text-sm font-extrabold tracking-tight text-emerald-ink sm:text-base">
                      {t('landing.showcase.revealTitle')}
                    </h3>
                    <p className="mt-0.5 text-xs leading-snug text-foreground/80">
                      {t('landing.showcase.revealDescription')}
                    </p>
                  </div>

                  <Link
                    to="/map"
                    className="group inline-flex min-h-10 shrink-0 items-center justify-center gap-1.5 rounded-full border border-teal-ink bg-teal-ink px-5 text-xs font-semibold text-surface landing-press hover:bg-emerald-ink focus-ink"
                  >
                    <span>{t('landing.showcase.revealCta')}</span>
                    <ArrowRight size={14} aria-hidden="true" className="landing-arrow-nudge" />
                  </Link>
                </div>
              </ScrollExpand>
            </div>
          </section>

          {/* ───────────── Block 4: Facts & Numbers ───────────── */}
          <section
            id="facts"
            className="bg-background-soft px-4 py-16 sm:px-6 sm:py-20 lg:px-10 xl:px-14"
          >
            <div className="mx-auto max-w-[92rem]">
              <motion.div {...revealMotion} className="mx-auto max-w-2xl text-center">
                <h2 className="text-2xl font-extrabold tracking-tight text-emerald-ink sm:text-4xl">
                  {t('landing.facts.title')}
                </h2>
                <p className="mt-3 text-sm leading-relaxed text-foreground/75 sm:text-base">
                  {t('landing.facts.description')}
                </p>
              </motion.div>

              <div className="mt-10 grid grid-cols-2 gap-4 sm:gap-6 lg:grid-cols-4">
                {FACT_ITEMS.map((item, index) => {
                  const Icon = item.icon;
                  return (
                    <motion.div
                      key={item.key}
                      {...getRevealMotion(shouldReduceMotion, index * 0.075)}
                      className="flex flex-col items-center rounded-3xl border border-teal-ink/15 bg-surface p-5 text-center shadow-[0_4px_18px_color-mix(in_srgb,var(--shadow-ink)_5%,transparent)] landing-card-hover sm:p-7"
                    >
                      <span
                        className={`inline-flex h-11 w-11 items-center justify-center rounded-2xl ${item.badgeClass}`}
                      >
                        <Icon size={20} aria-hidden="true" />
                      </span>
                      <div className="mt-4 text-4xl font-extrabold tracking-tight text-emerald-ink sm:text-5xl">
                        <AnimatedCounter target={item.value} />
                      </div>
                      <p className="mt-2 text-sm font-semibold text-foreground/80">
                        {t(`landing.facts.items.${item.key}`)}
                      </p>
                    </motion.div>
                  );
                })}
              </div>
            </div>
          </section>

          {/* ───────────── Block 4.5: How It Works (4-step scroll progression) ───────────── */}
          <HowItWorksSection />

          {/* ───────────── Block 5: Service Graph Examples ───────────── */}
          <section
            id="examples"
            className="bg-background-soft px-4 py-16 sm:px-6 sm:py-24 lg:px-10 xl:px-14"
          >
            <div className="mx-auto max-w-[92rem]">
              <motion.div {...revealMotion} className="mx-auto max-w-3xl text-center">
                <span className="inline-flex items-center rounded-full border border-teal-ink/15 bg-sky-pill/45 px-3.5 py-1 text-xs font-bold uppercase tracking-wider text-emerald-ink">
                  {t('landing.examples.eyebrow')}
                </span>
                <h2 className="mt-3 text-2xl font-extrabold tracking-tight text-emerald-ink sm:text-4xl">
                  {t('landing.examples.title')}
                </h2>
                <p className="mt-3 text-sm leading-relaxed text-foreground/75 sm:text-base">
                  {t('landing.examples.description')}
                </p>
              </motion.div>

              <motion.div
                {...getRevealMotion(shouldReduceMotion, 0.06)}
                role="region"
                aria-roledescription="carousel"
                aria-label={t('landing.examples.title')}
                tabIndex={0}
                onKeyDown={handleCarouselKeyDown}
                className="mt-10 focus-ink sm:mt-14"
              >
                {/* Card stage with protruding edge-mounted navigation arrows */}
                <div className="relative">
                  {/* Desktop circular navigation arrows attached to card edges */}
                  <button
                    type="button"
                    onClick={goPrev}
                    aria-label={t('landing.examples.prevSlide')}
                    className="absolute top-1/2 -left-6 z-20 hidden h-12 w-12 -translate-y-1/2 cursor-pointer items-center justify-center rounded-full bg-teal-ink text-surface shadow-[0_10px_24px_color-mix(in_srgb,var(--shadow-ink)_20%,transparent)] ring-4 ring-background-soft landing-press-round hover:bg-emerald-ink focus-ink md:inline-flex lg:-left-7 lg:h-14 lg:w-14"
                  >
                    <ArrowLeft size={20} aria-hidden="true" />
                  </button>

                  <button
                    type="button"
                    onClick={goNext}
                    aria-label={t('landing.examples.nextSlide')}
                    className="absolute top-1/2 -right-6 z-20 hidden h-12 w-12 -translate-y-1/2 cursor-pointer items-center justify-center rounded-full bg-teal-ink text-surface shadow-[0_10px_24px_color-mix(in_srgb,var(--shadow-ink)_20%,transparent)] ring-4 ring-background-soft landing-press-round hover:bg-emerald-ink focus-ink md:inline-flex lg:-right-7 lg:h-14 lg:w-14"
                  >
                    <ArrowRight size={20} aria-hidden="true" />
                  </button>

                  {/* Full-width active slide inside a stable color-morphing card shell */}
                  <div
                    className={`overflow-visible rounded-[2rem] border border-teal-ink/20 p-6 shadow-[0_18px_46px_color-mix(in_srgb,var(--shadow-ink)_10%,transparent)] transition-[background-color,box-shadow] duration-[420ms] ease-[var(--ease-out)] sm:p-8 md:px-12 lg:px-14 lg:py-12 ${activeExample.cardBgClass}`}
                  >
                    <div className="grid">
                      {EXAMPLE_ITEMS.map((item) => (
                        <div
                          key={item.key}
                          aria-hidden="true"
                          className="pointer-events-none invisible col-start-1 row-start-1 grid items-center gap-6 select-none lg:grid-cols-12 lg:gap-12"
                        >
                          <ExampleSlideBody example={item} isSizer />
                        </div>
                      ))}

                      <AnimatePresence initial={false} custom={slideDirection}>
                        <motion.article
                          key={activeExample.key}
                          custom={slideDirection}
                          variants={{
                            enter: {},
                            center: {},
                            exit: {
                              pointerEvents: 'none' as const,
                              transition: { duration: 0.18 },
                            },
                          }}
                          initial="enter"
                          animate="center"
                          exit="exit"
                          drag={shouldReduceMotion ? false : 'x'}
                          dragConstraints={{ left: 0, right: 0 }}
                          dragElastic={0.18}
                          dragTransition={{ bounceStiffness: 320, bounceDamping: 28 }}
                          onDragEnd={handleDragEnd}
                          style={{ touchAction: 'pan-y' }}
                          className="col-start-1 row-start-1 grid h-full items-center gap-6 lg:grid-cols-12 lg:gap-12"
                        >
                          <ExampleSlideBody
                            example={activeExample}
                            slideDirection={slideDirection}
                            shouldReduceMotion={shouldReduceMotion}
                          />
                        </motion.article>
                      </AnimatePresence>
                    </div>
                  </div>
                </div>

                {/* Bottom pagination & mobile arrow controls */}
                <div className="mt-6 flex flex-wrap items-center justify-center gap-3 px-4">
                  <button
                    type="button"
                    onClick={goPrev}
                    aria-label={t('landing.examples.prevSlide')}
                    className="inline-flex h-10 w-10 cursor-pointer items-center justify-center rounded-full bg-teal-ink text-surface landing-press-round hover:bg-emerald-ink focus-ink md:hidden"
                  >
                    <ArrowLeft size={16} aria-hidden="true" />
                  </button>

                  <LayoutGroup id="examples-pills">
                    <div className="flex flex-wrap items-center justify-center gap-2">
                      {EXAMPLE_ITEMS.map((item, index) => {
                        const isActive = index === activeExampleIndex;
                        return (
                          <button
                            key={item.key}
                            type="button"
                            onClick={() => goTo(index)}
                            aria-current={isActive ? 'true' : undefined}
                            aria-label={t('landing.examples.goToSlide', {
                              number: index + 1,
                              title: t(`landing.examples.${item.key}.title`),
                            })}
                            className={`relative inline-flex min-h-9 cursor-pointer items-center gap-1.5 rounded-full border px-4 text-xs font-bold landing-press focus-ink ${
                              isActive
                                ? 'border-teal-ink text-emerald-ink'
                                : `border-teal-ink/20 bg-surface text-emerald-ink ${item.pillHoverClass}`
                            }`}
                          >
                            {isActive && (
                              <motion.span
                                layoutId="examples-active-pill"
                                aria-hidden="true"
                                transition={
                                  shouldReduceMotion
                                    ? { duration: 0.12 }
                                    : INDICATOR_SPRING
                                }
                                className={`absolute inset-0 rounded-full transition-colors duration-[420ms] ease-[var(--ease-out)] shadow-[0_2px_10px_color-mix(in_srgb,var(--shadow-ink)_10%,transparent)] ${item.cardBgClass}`}
                              />
                            )}
                            <span className="relative z-10 tabular-nums">0{index + 1}</span>
                            <span className="relative z-10 hidden sm:inline">
                              · {t(`landing.examples.${item.key}.badge`)}
                            </span>
                          </button>
                        );
                      })}
                    </div>
                  </LayoutGroup>

                  <button
                    type="button"
                    onClick={goNext}
                    aria-label={t('landing.examples.nextSlide')}
                    className="inline-flex h-10 w-10 cursor-pointer items-center justify-center rounded-full bg-teal-ink text-surface landing-press-round hover:bg-emerald-ink focus-ink md:hidden"
                  >
                    <ArrowRight size={16} aria-hidden="true" />
                  </button>
                </div>
              </motion.div>
            </div>
          </section>

          {/* ───────────── Block 6: Why DKompass (Interactive Folders) ───────────── */}
          <WhyFoldersSection />

          {/* ───────────── Block 7: Final CTA ───────────── */}
          <section
            id="get-started"
            className="bg-background-soft px-3 py-12 sm:px-5 sm:py-16 lg:px-8 lg:py-20"
          >
            <motion.div
              {...getRevealMotion(shouldReduceMotion, 0, 0.1)}
              className="relative flex min-h-[380px] w-full items-center justify-center overflow-hidden rounded-[2rem] bg-media-stage px-6 py-16 text-center text-on-media shadow-[0_24px_60px_color-mix(in_srgb,var(--shadow-ink)_20%,transparent)] sm:min-h-[440px] sm:px-12 sm:py-24 lg:min-h-[clamp(520px,70vh,780px)] lg:rounded-[2.75rem]"
            >
              <div aria-hidden="true" className="pointer-events-none absolute inset-0">
                <Grainient
                  colors={CTA_GRAINIENT_COLORS}
                  angle={55}
                  flow={0.25}
                  silk={0.16}
                  grainAmount={0.06}
                  type="linear"
                  bands={1}
                  softness={1}
                  scale={1}
                  speed={1}
                  grainSize={1.2}
                  grainAnimated
                  contrast={0.68}
                  saturation={0.72}
                  variation={0}
                  interactive
                  stir={0.65}
                  clickSwirl
                  intro
                  lightMode={false}
                />
              </div>
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-0 bg-media-scrim"
              />

              <div className="relative z-10 mx-auto max-w-2xl">
                <h2 className="text-3xl font-extrabold tracking-tight text-on-media sm:text-4xl lg:text-5xl">
                  {t('landing.cta.title')}
                </h2>
                <p className="mt-4 text-base leading-relaxed text-on-media/90 sm:text-lg">
                  {t('landing.cta.description')}
                </p>
                <div className="mt-8 flex justify-center">
                  <Link
                    to="/map"
                    className="group inline-flex min-h-12 items-center justify-center gap-2 rounded-full border border-teal-ink/25 bg-background px-8 text-sm font-bold text-emerald-ink landing-press hover:bg-mint-soft focus-ink"
                  >
                    <span>{t('landing.cta.button')}</span>
                    <ArrowRight size={16} aria-hidden="true" className="landing-arrow-nudge" />
                  </Link>
                </div>
              </div>
            </motion.div>
          </section>

          {/* ───────────── Block 8: News ───────────── */}
          {/*
          <section
            id="news"
            className="bg-background-soft px-4 py-16 sm:px-6 sm:py-24 lg:px-10 xl:px-14"
          >
            <div className="mx-auto max-w-[92rem]">
              <motion.div {...revealMotion} className="mx-auto max-w-2xl text-center">
                <span className="inline-flex items-center gap-1.5 rounded-full border border-teal-ink/15 bg-amber-soft/75 px-3.5 py-1 text-xs font-bold uppercase tracking-wider text-emerald-ink">
                  <Newspaper size={13} aria-hidden="true" className="text-teal-ink" />
                  {t('landing.news.eyebrow')}
                </span>
                <h2 className="mt-3 text-2xl font-extrabold tracking-tight text-emerald-ink sm:text-4xl">
                  {t('landing.news.title')}
                </h2>
                <p className="mt-3 text-sm leading-relaxed text-foreground/75 sm:text-base">
                  {t('landing.news.description')}
                </p>
              </motion.div>

              <div className="mt-10 grid grid-cols-1 gap-6 md:grid-cols-2">
                {(['card1', 'card2'] as const).map((cardKey, index) => (
                  <motion.article
                    key={cardKey}
                    {...getRevealMotion(shouldReduceMotion, index * 0.08)}
                    className="flex flex-col overflow-hidden rounded-3xl border border-teal-ink/15 bg-surface shadow-[0_6px_22px_color-mix(in_srgb,var(--shadow-ink)_5%,transparent)] landing-card-hover"
                  >
                    <div className="flex aspect-[16/9] w-full flex-col items-center justify-center border-b border-teal-ink/10 bg-mint-soft/35 p-6 text-center">
                      <ImageIcon size={24} aria-hidden="true" className="text-teal-ink" />
                      <span className="mt-2 text-xs font-bold text-emerald-ink">
                        {t('landing.news.coverPlaceholder')}
                      </span>
                    </div>

                    <div className="flex flex-1 flex-col justify-between p-6">
                      <div>
                        <h3 className="text-lg font-extrabold text-emerald-ink sm:text-xl">
                          {t(`landing.news.${cardKey}.title`)}
                        </h3>
                        <p className="mt-2 text-sm leading-relaxed text-foreground/75">
                          {t(`landing.news.${cardKey}.description`)}
                        </p>
                      </div>

                      <div className="mt-5">
                        <a
                          href={`#news-${index + 1}`}
                          onClick={(event) => event.preventDefault()}
                          className="group inline-flex items-center gap-1.5 rounded-full text-sm font-bold text-teal-ink landing-press hover:text-emerald-ink focus-ink"
                        >
                          <span>{t('landing.news.readMore')}</span>
                          <ArrowRight size={15} aria-hidden="true" className="landing-arrow-nudge" />
                        </a>
                      </div>
                    </div>
                  </motion.article>
                ))}
              </div>
            </div>
          </div>
        </section>
      </main>

      {/* ───────────── Block 9: Footer ───────────── */}
      <footer className="border-t border-teal-ink/10 bg-surface px-4 py-10 sm:px-6 lg:px-8">
        <div className="mx-auto flex max-w-7xl flex-col gap-6 md:flex-row md:items-center md:justify-between">
          <div className="space-y-2">
            <Link
              to="/"
              onClick={() =>
                window.scrollTo({ top: 0, behavior: shouldReduceMotion ? 'auto' : 'smooth' })
              }
              aria-label={t('landing.nav.homeAria')}
              className="group inline-flex items-center rounded-full focus-ink"
            >
              <SiteLogo />
            </Link>
            <p className="max-w-sm text-xs leading-relaxed text-foreground/70 sm:text-sm">
              {t('landing.footer.tagline')}
            </p>
          </div>

        {/* ───────────── Block 9: Footer ───────────── */}
        <LandingFooter onScrollTop={() => scrollTo(0)} />
      </div>
    </MotionConfig>
  );
}
