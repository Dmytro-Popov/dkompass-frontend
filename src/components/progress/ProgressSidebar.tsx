import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import {
  ArrowRight,
  Check,
  ChevronDown,
  Clock,
  Compass,
  ListChecks,
  Settings,
  Sparkles,
  Trash2,
  User,
} from 'lucide-react';
import { useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router-dom';
import type { StepFlow, UserStepStatus } from '../../api/progressApi';
import { ProfileBanner } from '../settings/ProfileBanner';
import { useAuth } from '../../auth/useAuth';
import { useProfile } from '../../profile/useProfile';
import {
  getInitials,
  rememberNudgeDismissed,
  wasNudgeDismissed,
} from '../settings/profile';
import { SettingsModal } from '../settings/SettingsModal';
import type {
  ServiceCategory,
  ServiceNode,
  ServiceSubcategory,
} from '../service-navigator/serviceData';
import {
  ICON_SIZE,
  ICON_STROKE,
} from '../service-navigator/servicePresentation';
import i18n from '../../i18n';

export type ProgressStatusFilter = 'all' | 'in_progress' | 'completed';
type CabinetTab = 'services' | 'checklists';

export interface TrackedServiceItem {
  service: ServiceNode;
  category: ServiceCategory;
  subcategory: ServiceSubcategory;
  status: 'in_progress' | 'completed';
  updatedAt: string | null;
  // Set when the card was taken into work from a scenario.
  flow?: StepFlow | null;
}

// One colour per scenario, so cards of different scenarios are easy to tell apart.
export const FLOW_COLORS = [
  'bg-amber-400',
  'bg-sky-400',
  'bg-rose-400',
  'bg-violet-400',
  'bg-lime-500',
  'bg-orange-400',
] as const;

// Same colours as text (the "!" wins over the card's own icon colour).
export const FLOW_TEXT_COLORS = [
  'text-amber-400!',
  'text-sky-400!',
  'text-rose-400!',
  'text-violet-400!',
  'text-lime-500!',
  'text-orange-400!',
] as const;

export interface FlowInfo {
  title: string;
  description: string;
  colorIndex: number;
}

// Newest first. Cards of one scenario stay together (the scenario sits where it was
// taken into work) and run from step 1 to the last step, top to bottom.
export function sortTrackedItems(
  items: readonly TrackedServiceItem[],
): TrackedServiceItem[] {
  const timeOf = (item: TrackedServiceItem) =>
    item.updatedAt ? Date.parse(item.updatedAt) || 0 : 0;

  const flowTime = new Map<string, number>();
  for (const item of items) {
    if (!item.flow) continue;
    const known = flowTime.get(item.flow.key);
    const time = timeOf(item);
    // The newest card marks the scenario: a card that joined later does not hide it.
    if (known === undefined || time > known) flowTime.set(item.flow.key, time);
  }
  const groupTime = (item: TrackedServiceItem) =>
    item.flow ? (flowTime.get(item.flow.key) ?? 0) : timeOf(item);

  return [...items].sort((a, b) => {
    if (a.flow && b.flow && a.flow.key === b.flow.key) {
      return a.flow.order - b.flow.order;
    }
    const difference = groupTime(b) - groupTime(a);
    if (difference !== 0) return difference;
    return (a.flow?.key ?? '').localeCompare(b.flow?.key ?? '');
  });
}

const SIDEBAR_EASE: [number, number, number, number] = [0.22, 1, 0.36, 1];

// The group name is often the start of the service name; then showing both is a duplicate.
export function isSubcategoryRedundant(
  serviceTitle: string,
  subcategoryTitle: string,
): boolean {
  const normalize = (text: string) => text.trim().toLowerCase();
  return normalize(serviceTitle).includes(normalize(subcategoryTitle));
}

function formatStepDate(value: string | null, locale: string): string | null {
  if (!value) return null;
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return null;
  return new Intl.DateTimeFormat(locale, { dateStyle: 'medium' }).format(date);
}

export interface ProgressSidebarProps {
  items: readonly TrackedServiceItem[];
  // Scenario names and colours, by scenario key.
  flowInfo?: ReadonlyMap<string, FlowInfo>;
  selectedNodeId: string | null;
  onSelectItem: (item: TrackedServiceItem) => void;
  onChangeStepStatus: (stepId: string, nextStatus: UserStepStatus) => void;
  // Opens the appointment preparation chat of the selected service. No service = no block.
  onOpenTrainer?: () => void;
}

export function ProgressSidebar({
  items,
  flowInfo,
  selectedNodeId,
  onSelectItem,
  onChangeStepStatus,
  onOpenTrainer,
}: ProgressSidebarProps) {
  const { t } = useTranslation();
  const prefersReducedMotion = Boolean(useReducedMotion());
  // The tab switcher is commented out below; add setCabinetTab back with it.
  const [cabinetTab] = useState<CabinetTab>('services');
  // Both groups are open at first; the user can close them.
  const [closedGroups, setClosedGroups] = useState<
    ReadonlySet<'in_progress' | 'completed'>
  >(() => new Set());
  // Any service (in progress or completed) asks before it is removed from the cabinet.
  const [pendingRemoveId, setPendingRemoveId] = useState<string | null>(null);
  const [isSettingsOpen, setIsSettingsOpen] = useState(false);
  const { user } = useAuth();
  const userId = user?.id ?? '';
  const { profile, isReady, saveProfile, clearProfile } = useProfile();
  const initials = getInitials(profile.displayName);
  const [isNudgeDismissed, setIsNudgeDismissed] = useState(() =>
    wasNudgeDismissed(userId),
  );

  const groups = useMemo(() => {
    const sorted = sortTrackedItems(items)
      // A service can sit in two categories. It is one service with one progress,
      // so the list shows it once (otherwise both cards look selected).
      .filter(
        (item, index, all) =>
          all.findIndex((other) => other.service.id === item.service.id) === index,
      );
    return [
      {
        key: 'in_progress' as const,
        labelKey: 'map.status.inProgress' as const,
        items: sorted.filter((item) => item.status === 'in_progress'),
      },
      {
        key: 'completed' as const,
        labelKey: 'map.status.completed' as const,
        items: sorted.filter((item) => item.status === 'completed'),
      },
    ];
  }, [items]);

  const renderCard = (item: TrackedServiceItem) => {
      const isSelected =
        selectedNodeId === item.service.id;
      const isCompleted = item.status === 'completed';
      const formattedDate = formatStepDate(
        item.updatedAt,
        i18n.language,
      );
      const cardClass = isCompleted
        ? isSelected
          ? 'border-[var(--edge-active)] bg-teal-ink text-surface ring-2 ring-[var(--edge-active)] ring-offset-2 ring-offset-surface shadow-[0_4px_14px_-4px_var(--edge-active-halo)]'
          : 'border-teal-ink/80 bg-teal-ink/75 text-surface hover:border-teal-ink hover:bg-teal-ink/90'
        : isSelected
          ? 'border-[var(--edge-active)] bg-background/35 text-emerald-ink ring-2 ring-[var(--edge-active)] ring-offset-2 ring-offset-surface shadow-[0_4px_14px_-6px_var(--edge-active-halo)]'
          : 'border-teal-ink/20 bg-background/20 text-emerald-ink hover:border-teal-ink/35 hover:bg-background/30';

    const isConfirmingRemove = pendingRemoveId === item.service.id;
    const removeItem = () => {
      setPendingRemoveId(null);
      onChangeStepStatus(item.service.id, 'not_started');
    };

    return (
        <li key={item.service.id}>
          <div
            className={`group relative flex w-full flex-col rounded-2xl border transition-all duration-150 has-[[data-card-main]:focus-visible]:border-[var(--edge-active)] ${cardClass}`}
          >
            <div className="flex items-stretch">
            <div className="flex shrink-0 flex-col items-center gap-1 py-3 pl-3">
              <button
                type="button"
                onClick={() =>
                  onChangeStepStatus(
                    item.service.id,
                    isCompleted
                      ? 'in_progress'
                      : 'completed',
                  )
                }
                aria-pressed={isCompleted}
                aria-label={
                  isCompleted
                    ? t('map.details.moveToInProgress')
                    : t('map.details.markCompleted')
                }
                title={
                  isCompleted
                    ? t('map.details.moveToInProgress')
                    : t('map.details.markCompleted')
                }
                className={`flex h-6 w-6 cursor-pointer items-center justify-center rounded-full border transition-colors duration-150 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-ink ${
                  isCompleted
                    ? 'border-background bg-background text-emerald-ink hover:bg-surface'
                    : 'border-teal-ink/45 bg-surface/80 text-transparent hover:border-teal-ink hover:bg-background/35 hover:text-teal-ink'
                }`}
              >
                <Check
                  size={13}
                  strokeWidth={isCompleted ? 2.5 : 2.25}
                  aria-hidden="true"
                />
              </button>
              {item.flow && (
                <span
                  title={t('progress.flowStep', {
                    order: item.flow.order,
                    total: item.flow.total,
                  })}
                  className={`text-[10.5px] font-semibold tabular-nums ${
                    isCompleted ? 'text-surface/70' : 'text-foreground/50'
                  }`}
                >
                  {item.flow.order}/{item.flow.total}
                </span>
              )}
            </div>

            <button
              type="button"
              id={`progress-card-${item.service.id}`}
              onClick={() => onSelectItem(item)}
              aria-pressed={isSelected}
              data-card-main=""
              className="flex min-w-0 flex-1 cursor-pointer flex-col rounded-r-2xl py-3 pl-2.5 pr-3 text-left focus-visible:outline-none"
            >
              <span
                title={item.service.title}
                className={`line-clamp-3 text-sm font-semibold leading-snug ${
                  isCompleted
                    ? isSelected
                      ? 'text-surface/90 line-through decoration-background/80 decoration-[1.5px]'
                      : 'text-surface/75 line-through decoration-background/70 decoration-[1.5px]'
                    : 'text-emerald-ink'
                }`}
              >
                {item.service.title}
              </span>
              {item.flow ? (
                // Scenario cards show the scenario instead of the category.
                flowInfo?.get(item.flow.key)?.title && (
                  <span
                    className={`mt-1 flex items-center gap-1.5 text-[10.5px] font-medium ${
                      isCompleted ? 'text-surface/70' : 'text-foreground/55'
                    }`}
                  >
                    <span
                      aria-hidden="true"
                      className={`h-2.5 w-2.5 shrink-0 rounded-full ${
                        FLOW_COLORS[
                          (flowInfo?.get(item.flow.key)?.colorIndex ?? 0) %
                            FLOW_COLORS.length
                        ]
                      }`}
                    />
                    <span className="min-w-0 truncate">
                      {flowInfo?.get(item.flow.key)?.title}
                    </span>
                  </span>
                )
              ) : null}
              {!item.flow &&
                !isSubcategoryRedundant(item.service.title, item.subcategory.title) && (
                <span
                  className={`mt-1 truncate text-[10.5px] font-medium ${
                    isCompleted
                      ? 'text-surface/70'
                      : 'text-foreground/55'
                  }`}
                >
                  {item.subcategory.title}
                </span>
              )}

              {/* Bottom row: the date on the left; the trash button sits on the right of this row. */}
              <span className="mt-1.5 flex min-h-7 items-center pr-9">
                {formattedDate && (
                  <span
                    className={`inline-flex items-center gap-1 text-[10.5px] font-medium ${
                      isCompleted
                        ? 'text-surface/80'
                        : 'text-foreground/55'
                    }`}
                  >
                    <Clock
                      size={10}
                      {...ICON_STROKE}
                      aria-hidden="true"
                    />
                    <span>{formattedDate}</span>
                  </span>
                )}
              </span>
            </button>
            </div>

            {isConfirmingRemove ? (
              <div className="flex flex-wrap items-center gap-x-3 gap-y-1 border-t border-current/15 px-3 py-2 text-[11px] font-semibold">
                <span className="min-w-0 flex-1">
                  {isCompleted
                    ? t('progress.cabinet.removeConfirm')
                    : t('progress.cabinet.removeConfirmInProgress')}
                </span>
                <button
                  type="button"
                  onClick={removeItem}
                  className="cursor-pointer underline-offset-2 hover:underline focus-visible:outline-2 focus-visible:outline-current"
                >
                  {t('progress.cabinet.removeYes')}
                </button>
                <button
                  type="button"
                  onClick={() => setPendingRemoveId(null)}
                  className="cursor-pointer opacity-80 underline-offset-2 hover:underline focus-visible:outline-2 focus-visible:outline-current"
                >
                  {t('progress.cabinet.removeNo')}
                </button>
              </div>
            ) : (
              <button
                type="button"
                onClick={() => setPendingRemoveId(item.service.id)}
                aria-label={t('progress.cabinet.remove')}
                title={t('progress.cabinet.remove')}
                className={`absolute bottom-3 right-2.5 flex h-7 w-7 cursor-pointer items-center justify-center rounded-full border transition-colors duration-150 focus-visible:outline-2 focus-visible:outline-current ${
                  isCompleted
                    ? 'border-surface/35 text-surface/90 hover:bg-surface/15'
                    : 'border-teal-ink/25 text-foreground/65 hover:border-teal-ink/45 hover:bg-teal-ink/10 hover:text-emerald-ink'
                }`}
              >
                <Trash2 size={14} aria-hidden="true" />
              </button>
            )}
          </div>
        </li>
    );
  };

  return (
    <aside
      aria-label={t('progress.cabinet.title')}
      className="flex w-[316px] shrink-0 flex-col md:self-stretch xl:w-[332px]"
    >
      {isSettingsOpen && (
        <SettingsModal
          profile={profile}
          onSaveProfile={saveProfile}
          onClearProfile={clearProfile}
          onClose={() => setIsSettingsOpen(false)}
        />
      )}

      <section className="flex min-h-0 flex-1 flex-col overflow-hidden rounded-3xl border border-teal-ink/15 bg-surface shadow-[0_1px_2px_color-mix(in_srgb,var(--shadow-ink)_4%,transparent),0_12px_32px_-12px_color-mix(in_srgb,var(--shadow-ink)_8%,transparent)]">
        <div className="flex items-center gap-3 px-4 py-3.5">
          <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-teal-ink/15 bg-background/35 text-teal-ink">
            {initials ? (
              <span aria-hidden="true" className="text-sm font-bold">
                {initials}
              </span>
            ) : (
              <User size={18} {...ICON_STROKE} aria-hidden="true" />
            )}
          </span>
          <div className="min-w-0 flex-1">
            <p className="truncate text-lg font-bold leading-tight tracking-[-0.015em] text-emerald-ink">
              {t('progress.cabinet.title')}
            </p>
          </div>
          <button
            type="button"
            onClick={() => setIsSettingsOpen(true)}
            aria-label={t('settings.open')}
            title={t('settings.open')}
            disabled={!isReady}
            className="flex h-8 w-8 shrink-0 cursor-pointer items-center justify-center rounded-full border border-teal-ink/15 bg-sky-pill text-teal-ink transition-colors duration-150 hover:bg-sky-pill/70 disabled:cursor-not-allowed disabled:opacity-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-ink"
          >
            <Settings size={16} {...ICON_STROKE} aria-hidden="true" />
          </button>
        </div>

        <div className="mx-4 h-px bg-teal-ink/10" aria-hidden="true" />

        <ProfileBanner
          profile={profile}
          // Kompi waits until we know whether the user already has a name.
          isNudgeDismissed={isNudgeDismissed || !isReady}
          onOpenSettings={() => setIsSettingsOpen(true)}
          onDismissNudge={() => {
            rememberNudgeDismissed(userId);
            setIsNudgeDismissed(true);
          }}
        />

        {/* Hidden for now: the general checklists tab comes later.
        <div className="px-3.5 pt-3">
          <div
            role="tablist"
            aria-label={t('progress.cabinet.title')}
            className="grid grid-cols-2 gap-1 rounded-2xl border border-teal-ink/10 bg-background-soft p-1"
          >
            <button
              type="button"
              role="tab"
              aria-selected={cabinetTab === 'services'}
              onClick={() => setCabinetTab('services')}
              className={`min-h-8 cursor-pointer rounded-xl px-2.5 py-1.5 text-xs font-semibold transition-all duration-150 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-ink ${
                cabinetTab === 'services'
                  ? 'bg-teal-ink text-surface shadow-[0_1px_4px_color-mix(in_srgb,var(--teal-ink)_22%,transparent)]'
                  : 'text-foreground/75 hover:text-emerald-ink'
              }`}
            >
              {t('progress.cabinet.servicesTab')}
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={cabinetTab === 'checklists'}
              onClick={() => setCabinetTab('checklists')}
              className={`min-h-8 cursor-pointer rounded-xl px-2.5 py-1.5 text-xs font-semibold transition-all duration-150 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-ink ${
                cabinetTab === 'checklists'
                  ? 'bg-teal-ink text-surface shadow-[0_1px_4px_color-mix(in_srgb,var(--teal-ink)_22%,transparent)]'
                  : 'text-foreground/75 hover:text-emerald-ink'
              }`}
            >
              {t('progress.cabinet.checklistsTab')}
            </button>
          </div>
        </div>
        */}

        {cabinetTab === 'services' ? (
          <div className="flex min-h-0 flex-1 flex-col px-3.5 pb-3.5 pt-3">
            {items.length === 0 ? (
              <div className="rounded-2xl border border-teal-ink/10 bg-background-soft/80 p-4 text-center">
                <p className="text-xs font-semibold text-emerald-ink">
                  {t('progress.empty.title')}
                </p>
                <p className="mt-1 text-[11px] leading-relaxed text-foreground/65">
                  {t('progress.empty.description')}
                </p>
                <Link
                  to="/map"
                  className="mt-3 inline-flex items-center gap-1.5 rounded-full border border-teal-ink/20 bg-teal-ink px-3.5 py-1.5 text-[11px] font-semibold text-surface transition-colors hover:bg-emerald-ink"
                >
                  <Compass size={12} {...ICON_STROKE} aria-hidden="true" />
                  <span>{t('progress.empty.openMap')}</span>
                </Link>
              </div>
            ) : (
              <div className="-mx-2 flex min-h-0 flex-1 flex-col gap-2 overflow-y-auto px-2 py-1 [scrollbar-width:thin]">
                {groups.map((group) => {
                  if (group.items.length === 0) return null;
                  const isOpen = !closedGroups.has(group.key);
                  return (
                    <section key={group.key}>
                      <button
                        type="button"
                        onClick={() =>
                          setClosedGroups((current) => {
                            const next = new Set(current);
                            if (next.has(group.key)) {
                              next.delete(group.key);
                            } else {
                              next.add(group.key);
                            }
                            return next;
                          })
                        }
                        aria-expanded={isOpen}
                        className="flex w-full cursor-pointer items-center gap-2.5 rounded-2xl border border-teal-ink/25 bg-background-soft px-3.5 py-3.5 text-left text-emerald-ink shadow-[0_1px_2px_color-mix(in_srgb,var(--shadow-ink)_6%,transparent)] transition-colors duration-150 hover:border-teal-ink/45 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-ink"
                      >
                        <span className="min-w-0 flex-1 truncate text-sm font-bold uppercase tracking-wide text-teal-ink">
                          {t(group.labelKey)}
                        </span>
                        <span className="shrink-0 rounded-full border border-teal-ink/20 bg-surface px-2.5 py-0.5 text-sm font-semibold tabular-nums text-teal-ink">
                          {group.items.length}
                        </span>
                        <ChevronDown
                          size={20}
                          {...ICON_STROKE}
                          aria-hidden="true"
                          className={`shrink-0 text-foreground/45 transition-transform duration-300 motion-reduce:transition-none ${
                            isOpen ? 'rotate-180 text-teal-ink' : ''
                          }`}
                        />
                      </button>

                      <AnimatePresence initial={false}>
                        {isOpen && (
                          <motion.div
                            key={`group-${group.key}`}
                            initial={
                              prefersReducedMotion
                                ? false
                                : { height: 0, opacity: 0 }
                            }
                            animate={{
                              height: 'auto',
                              opacity: 1,
                              transition: prefersReducedMotion
                                ? { duration: 0 }
                                : {
                                    height: {
                                      duration: 0.34,
                                      ease: SIDEBAR_EASE,
                                    },
                                    opacity: { duration: 0.26, delay: 0.05 },
                                  },
                            }}
                            exit={
                              prefersReducedMotion
                                ? undefined
                                : {
                                    height: 0,
                                    opacity: 0,
                                    transition: {
                                      height: {
                                        duration: 0.28,
                                        ease: SIDEBAR_EASE,
                                      },
                                      opacity: { duration: 0.18 },
                                    },
                                  }
                            }
                            className="-mx-2 overflow-hidden px-2"
                          >
                            <ul className="flex flex-col gap-2 pb-2 pt-2.5">
                              {group.items.map(renderCard)}
                            </ul>
                          </motion.div>
                        )}
                      </AnimatePresence>
                    </section>
                  );
                })}
              </div>
            )}
          </div>
        ) : (
          <div className="px-3.5 pb-4 pt-3">
            <div className="rounded-2xl border border-teal-ink/10 bg-background-soft/80 p-4 text-center">
              <span className="mx-auto flex h-10 w-10 items-center justify-center rounded-xl border border-teal-ink/15 bg-background/25 text-teal-ink">
                <ListChecks
                  size={ICON_SIZE.sm}
                  {...ICON_STROKE}
                  aria-hidden="true"
                />
              </span>
              <p className="mt-3 text-xs font-bold text-emerald-ink">
                {t('progress.cabinet.checklistsSoonTitle')}
              </p>
              <p className="mt-1 text-[11px] leading-relaxed text-foreground/70">
                {t('progress.cabinet.checklistsSoonDescription')}
              </p>
            </div>
          </div>
        )}
        {onOpenTrainer && (
          <>
            {/* Same divider and block as the "help" block in the map sidebar. */}
            <div className="mx-4 h-px shrink-0 bg-teal-ink/10" aria-hidden="true" />
            <div className="flex shrink-0 flex-col gap-4 px-[15px] py-4">
              <div className="flex items-center gap-3">
                <span
                  aria-hidden="true"
                  className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-teal-ink/15 bg-background/35 text-teal-ink"
                >
                  <Sparkles size={19} strokeWidth={1.75} />
                </span>
                <div className="min-w-0">
                  <p className="text-[13.5px] font-semibold leading-snug tracking-[-0.01em] text-emerald-ink">
                    {t('trainer.cta.title')}
                  </p>
                  <p className="mt-0.5 text-xs font-medium leading-snug text-foreground/60">
                    {t('trainer.cta.text')}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={onOpenTrainer}
                className="inline-flex min-h-9 cursor-pointer items-center gap-1.5 self-center rounded-full bg-teal-ink px-4 py-1.5 text-xs font-semibold text-surface transition-colors duration-150 hover:bg-emerald-ink focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-ink"
              >
                {t('trainer.cta.button')}
                <ArrowRight size={13} aria-hidden="true" />
              </button>
            </div>
          </>
        )}
      </section>
    </aside>
  );
}
