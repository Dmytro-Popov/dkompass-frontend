'use client';

import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import { Check, ChevronRight, Compass, MapPin } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { DesktopServiceTree } from './DesktopServiceTree';
import { MobileServiceTree } from './MobileServiceTree';
import { ServiceDetailsOverlay } from './ServiceDetailsOverlay';
import {
  getServiceStatus,
  ICON_BOX_COMPACT,
  ICON_BOX_PRIMARY,
  ICON_STROKE_WIDTH,
} from './servicePresentation';
import { SERVICE_CATEGORIES, type ServiceNode } from './serviceData';
import type { UserProfile } from './Types';
import { createServiceTreeLayout } from './treeLayout';
import { useIsMobile } from './useIsMobile';

export interface ServiceNavigatorProps {
  profile: UserProfile;
  className?: string;
}

export function ServiceNavigator({ profile, className }: ServiceNavigatorProps) {
  const [selectedCategoryId, setSelectedCategoryId] = useState<string | null>(
    () => SERVICE_CATEGORIES[0]?.id ?? null,
  );
  const [selectedSubcategoryId, setSelectedSubcategoryId] = useState<string | null>(
    () => SERVICE_CATEGORIES[0]?.subcategories[0]?.id ?? null,
  );
  const [selectedNodeId, setSelectedNodeId] = useState<string | null>(null);
  const [completedStepIds, setCompletedStepIds] = useState<ReadonlySet<string>>(
    () => new Set(profile.completedSteps),
  );
  const isMobile = useIsMobile();
  const prefersReducedMotion = useReducedMotion();
  const selectedCategory =
    SERVICE_CATEGORIES.find((category) => category.id === selectedCategoryId) ?? null;
  const selectedSubcategory =
    selectedCategory?.subcategories.find((sub) => sub.id === selectedSubcategoryId) ??
    null;
  const treeLayout = useMemo(
    () =>
      selectedSubcategory && selectedSubcategory.nodes.length > 0
        ? createServiceTreeLayout(selectedSubcategory.nodes)
        : null,
    [selectedSubcategory],
  );
  const selectedNode =
    selectedSubcategory?.nodes.find((node) => node.id === selectedNodeId) ?? null;
  const selectedStatus = selectedNode
    ? getServiceStatus(selectedNode, completedStepIds)
    : null;

  const totalServiceCount = useMemo(
    () =>
      SERVICE_CATEGORIES.reduce(
        (sum, category) => sum + category.serviceCount,
        0,
      ),
    [],
  );

  const overallProgressPercent =
    totalServiceCount > 0
      ? Math.round((completedStepIds.size / totalServiceCount) * 100)
      : 0;

  useEffect(() => {
    if (!selectedNodeId) return;
    const previousOverflow = document.body.style.overflow;
    if (isMobile) {
      document.body.style.overflow = 'hidden';
    }
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setSelectedNodeId(null);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => {
      if (isMobile) {
        document.body.style.overflow = previousOverflow;
      }
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [selectedNodeId, isMobile]);

  const selectCategory = (categoryId: string) => {
    const nextCategory =
      SERVICE_CATEGORIES.find((category) => category.id === categoryId) ?? null;
    setSelectedCategoryId(categoryId);
    setSelectedSubcategoryId(nextCategory?.subcategories[0]?.id ?? null);
    setSelectedNodeId(null);
  };

  const selectSubcategory = (subcategoryId: string) => {
    setSelectedSubcategoryId(subcategoryId);
    setSelectedNodeId(null);
  };

  const toggleCompleted = (node: ServiceNode) => {
    setCompletedStepIds((current) => {
      const next = new Set(current);
      if (next.has(node.id)) next.delete(node.id);
      else next.add(node.id);
      return next;
    });
  };

  const subcategoryCompleteCount = (nodes: readonly ServiceNode[]) =>
    nodes.filter(
      (node) =>
        node.kind === 'service' &&
        getServiceStatus(node, completedStepIds) === 'completed',
    ).length;

  const categoryCompleteCount = (categoryId: string) => {
    const category = SERVICE_CATEGORIES.find((item) => item.id === categoryId);
    return (
      category?.subcategories.reduce(
        (sum, sub) => sum + subcategoryCompleteCount(sub.nodes),
        0,
      ) ?? 0
    );
  };

  return (
    <main
      className={`relative isolate min-h-dvh overflow-x-hidden bg-background-soft text-foreground ${className ?? ''}`}
    >
      <div className="mx-auto flex min-h-dvh w-full max-w-[98vw] flex-col px-4 pb-8 pt-4 sm:px-6 lg:px-8">
        <header className="flex h-14 shrink-0 items-center justify-between border-b border-foreground/10 pb-3.5 md:h-16">
          <div className="flex items-center gap-3" aria-label="dkompass">
            <span className={`${ICON_BOX_COMPACT} border-teal-ink bg-teal-ink text-mint`}>
              <Compass
                className="h-[18px] w-[18px]"
                strokeWidth={ICON_STROKE_WIDTH}
                aria-hidden="true"
              />
            </span>
            <span className="text-base font-extrabold tracking-[-0.03em] text-emerald-ink">
              dkompass<span className="text-teal-ink">.</span>
            </span>
            <span className="hidden h-4 w-px bg-foreground/15 sm:block" />
            <span className="hidden text-sm font-medium text-foreground/60 sm:block">
              Service map
            </span>
          </div>

          <div className="flex items-center gap-2.5">
            <span className="hidden items-center gap-1.5 rounded-full border border-teal-ink/15 bg-mint/30 px-3 py-1.5 text-xs font-semibold text-emerald-ink sm:inline-flex">
              <Check
                className="h-3.5 w-3.5 text-teal-ink"
                strokeWidth={ICON_STROKE_WIDTH}
                aria-hidden="true"
              />
              {completedStepIds.size} / {totalServiceCount} done
            </span>
            <span className="inline-flex items-center gap-1.5 rounded-full border border-foreground/12 bg-surface px-3 py-1.5 text-xs font-semibold text-foreground shadow-[0_1px_2px_color-mix(in_srgb,var(--foreground)_6%,transparent)]">
              <MapPin
                className="h-3.5 w-3.5 text-teal-ink"
                strokeWidth={ICON_STROKE_WIDTH}
                aria-hidden="true"
              />
              {profile.city}
            </span>
            <span
              className="flex h-9 w-9 items-center justify-center rounded-xl border border-peach bg-peach/45 text-xs font-bold text-emerald-ink"
              aria-label="Your profile"
            >
              JD
            </span>
          </div>
        </header>

        {/* Desktop split-screen layout */}
        <div className="hidden md:flex md:flex-1 md:gap-7 md:pt-6">
          <aside className="w-76 shrink-0 border-r border-foreground/10 pr-6 lg:w-84">
            <p className="mb-3 px-1 text-[11px] font-bold uppercase tracking-[0.14em] text-foreground/50">
              Navigation
            </p>
            <nav aria-label="Service categories" className="space-y-2">
              {SERVICE_CATEGORIES.map((category, index) => {
                const Icon = category.icon;
                const active = selectedCategoryId === category.id;
                const doneCount = categoryCompleteCount(category.id);
                const progressPct =
                  category.serviceCount > 0
                    ? Math.round((doneCount / category.serviceCount) * 100)
                    : 0;

                return (
                  <div
                    key={category.id}
                    className={`rounded-2xl p-2 transition-all duration-200 ${
                      active
                        ? 'border border-foreground/10 bg-surface/85 shadow-[0_6px_18px_-10px_color-mix(in_srgb,var(--foreground)_14%,transparent)]'
                        : 'border border-transparent hover:bg-surface/65'
                    }`}
                  >
                    <button
                      type="button"
                      onClick={() => selectCategory(category.id)}
                      aria-expanded={active}
                      className="group flex w-full items-center gap-3 rounded-xl p-1 text-left transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-ink"
                    >
                      <span
                        className={`${ICON_BOX_COMPACT} ${
                          active
                            ? 'border-teal-ink bg-teal-ink text-mint'
                            : 'border-foreground/12 bg-surface text-teal-ink group-hover:border-teal-ink/40'
                        }`}
                      >
                        <Icon
                          className="h-[18px] w-[18px]"
                          strokeWidth={ICON_STROKE_WIDTH}
                          aria-hidden="true"
                        />
                      </span>
                      <span className="min-w-0 flex-1">
                        <span className="block truncate text-sm font-bold text-emerald-ink">
                          {category.title}
                        </span>
                        {category.serviceCount > 0 ? (
                          <span className="mt-1 block">
                            <span className="flex items-center justify-between text-xs font-medium text-foreground/55">
                              <span>
                                {doneCount} / {category.serviceCount} complete
                              </span>
                            </span>
                            <span className="mt-1.5 block h-1 w-full overflow-hidden rounded-full bg-foreground/8">
                              <span
                                className="block h-full rounded-full bg-teal-ink transition-all duration-300"
                                style={{ width: `${progressPct}%` }}
                              />
                            </span>
                          </span>
                        ) : (
                          <span className="mt-0.5 block text-xs text-foreground/45">
                            Coming soon
                          </span>
                        )}
                      </span>
                      <span className="sr-only">
                        Category {index + 1} of {SERVICE_CATEGORIES.length}
                      </span>
                    </button>

                    {active && category.subcategories.length > 0 && (
                      <div className="ml-4 mt-2.5 flex flex-col gap-2 border-l-2 border-foreground/10 pl-3.5">
                        {category.subcategories.map((subcategory) => {
                          const activeSub = selectedSubcategoryId === subcategory.id;
                          const completedCount = subcategoryCompleteCount(
                            subcategory.nodes,
                          );
                          const allComplete =
                            subcategory.serviceCount > 0 &&
                            completedCount === subcategory.serviceCount;

                          return (
                            <button
                              type="button"
                              key={subcategory.id}
                              onClick={() => selectSubcategory(subcategory.id)}
                              aria-pressed={activeSub}
                              className={`flex w-full items-center justify-between gap-2 rounded-xl px-3.5 py-2.5 text-left transition-all duration-150 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-ink ${
                                activeSub
                                  ? 'border-[1.5px] border-teal-ink bg-surface shadow-[0_6px_16px_-8px_color-mix(in_srgb,var(--teal-ink)_24%,transparent)]'
                                  : 'border border-foreground/10 bg-surface/60 hover:border-teal-ink/35 hover:bg-surface'
                              }`}
                            >
                              <span className="min-w-0 flex-1">
                                <span className="block truncate text-sm font-semibold leading-5 text-emerald-ink">
                                  {subcategory.title}
                                </span>
                                <span className="mt-0.5 block text-xs font-normal text-foreground/55">
                                  {completedCount} / {subcategory.serviceCount} complete
                                </span>
                              </span>
                              <span
                                className={`shrink-0 rounded-full px-2 py-0.5 text-[11px] font-bold ${
                                  allComplete
                                    ? 'bg-peach text-emerald-ink'
                                    : activeSub
                                      ? 'bg-mint/45 text-emerald-ink'
                                      : 'bg-background-soft text-foreground/60'
                                }`}
                              >
                                {completedCount}/{subcategory.serviceCount}
                              </span>
                            </button>
                          );
                        })}
                      </div>
                    )}
                  </div>
                );
              })}
            </nav>
          </aside>

          <section
            className="min-w-0 flex-1"
            aria-labelledby="desktop-pathway-heading"
          >
            {selectedSubcategory && treeLayout ? (
              <div className="flex flex-col">
                <div className="mb-4 flex flex-wrap items-end justify-between gap-4">
                  <div className="min-w-0">
                    <div className="mb-1 flex items-center gap-1.5 text-xs font-semibold text-teal-ink">
                      <span>{selectedCategory?.title}</span>
                      <ChevronRight
                        className="h-3.5 w-3.5 text-foreground/45"
                        strokeWidth={ICON_STROKE_WIDTH}
                        aria-hidden="true"
                      />
                      <span className="rounded-full border border-foreground/10 bg-surface px-2.5 py-0.5 text-[11px] font-semibold text-teal-ink">
                        {selectedSubcategory.serviceCount} Dienste
                      </span>
                    </div>
                    <h1
                      id="desktop-pathway-heading"
                      className="text-xl font-bold tracking-[-0.025em] text-emerald-ink"
                    >
                      {selectedSubcategory.title}
                    </h1>
                    <p className="mt-1 line-clamp-1 text-sm font-normal text-foreground/70">
                      {selectedSubcategory.description}
                    </p>
                  </div>

                  <div
                    className="inline-flex items-center gap-4 rounded-full border border-foreground/10 bg-surface px-4 py-1.5 text-xs font-medium text-foreground/80 shadow-[0_2px_8px_-4px_color-mix(in_srgb,var(--foreground)_10%,transparent)]"
                    aria-label="Path status legend"
                  >
                    <span className="inline-flex items-center gap-1.5">
                      <span className="h-2 w-2 rounded-full bg-teal-ink" />
                      Complete
                    </span>
                    <span className="inline-flex items-center gap-1.5">
                      <span className="h-2 w-2 rounded-full bg-mint ring-1 ring-teal-ink/40" />
                      In progress
                    </span>
                    <span className="inline-flex items-center gap-1.5">
                      <span className="h-2 w-2 rounded-full bg-foreground/30" />
                      Up next
                    </span>
                  </div>
                </div>

                <div className="relative">
                  <DesktopServiceTree
                    category={selectedSubcategory}
                    layout={treeLayout}
                    completedStepIds={completedStepIds}
                    onSelectNode={setSelectedNodeId}
                  />
                  {!isMobile && (
                    <ServiceDetailsOverlay
                      contained
                      categoryTitle={
                        selectedSubcategory?.title ?? selectedCategory?.title ?? ''
                      }
                      categoryDocuments={selectedCategory?.documents}
                      isMobile={isMobile}
                      node={selectedNode}
                      status={selectedStatus}
                      onClose={() => setSelectedNodeId(null)}
                      onToggleCompleted={toggleCompleted}
                    />
                  )}
                </div>
              </div>
            ) : selectedCategory ? (
              <div className="rounded-2xl border border-foreground/12 bg-surface p-6 text-sm text-foreground/75 shadow-[0_6px_20px_-10px_color-mix(in_srgb,var(--foreground)_12%,transparent)]">
                Für „{selectedCategory.title}“ sind in den Beispieldaten noch keine
                Dienste hinterlegt.
              </div>
            ) : null}
          </section>
        </div>

        {/* Mobile native-app layout */}
        <div className="pb-10 md:hidden">
          <section className="pb-4 pt-5">
            <p className="mb-1.5 text-[11px] font-bold uppercase tracking-[0.16em] text-teal-ink">
              Your personal roadmap
            </p>
            <h1 className="text-2xl font-extrabold leading-tight tracking-[-0.03em] text-emerald-ink">
              A new start, made simpler.
            </h1>
            <p className="mt-1.5 text-sm font-normal leading-relaxed text-foreground/70">
              Your essential services in {profile.city}, organised one step at a time.
            </p>

            <div className="mt-4 flex items-center gap-3.5 rounded-2xl border border-foreground/12 bg-surface p-4 shadow-[0_6px_20px_-10px_color-mix(in_srgb,var(--foreground)_14%,transparent)]">
              <span
                className={`${ICON_BOX_PRIMARY} border-teal-ink/20 bg-mint/35 text-emerald-ink`}
              >
                <Check
                  className="h-5 w-5"
                  strokeWidth={ICON_STROKE_WIDTH}
                  aria-hidden="true"
                />
              </span>
              <div className="min-w-0 flex-1">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-sm font-bold text-emerald-ink">
                    {completedStepIds.size} of {totalServiceCount} steps
                  </span>
                  <span className="rounded-full bg-peach/55 px-2.5 py-0.5 text-xs font-bold text-emerald-ink">
                    {overallProgressPercent}%
                  </span>
                </div>
                <div className="mt-2 h-2 w-full overflow-hidden rounded-full bg-background-soft">
                  <div
                    className="h-full rounded-full bg-teal-ink transition-all duration-300"
                    style={{ width: `${overallProgressPercent}%` }}
                  />
                </div>
              </div>
            </div>
          </section>

          <section aria-labelledby="categories-heading" className="mt-2">
            <div className="flex items-center justify-between">
              <h2
                id="categories-heading"
                className="text-xs font-bold uppercase tracking-[0.14em] text-foreground/55"
              >
                Categories
              </h2>
              <span className="text-xs font-medium text-foreground/55">
                {SERVICE_CATEGORIES.length} areas
              </span>
            </div>

            <div className="no-scrollbar -mx-4 mt-2.5 flex snap-x gap-2.5 overflow-x-auto px-4 pb-2">
              {SERVICE_CATEGORIES.map((category, index) => {
                const Icon = category.icon;
                const active = selectedCategoryId === category.id;
                const hasServices = category.serviceCount > 0;
                const doneCount = categoryCompleteCount(category.id);

                return (
                  <button
                    type="button"
                    key={category.id}
                    onClick={() => selectCategory(category.id)}
                    aria-pressed={active}
                    className={`flex min-w-[120px] shrink-0 snap-start flex-col items-start rounded-2xl border p-3 text-left transition-all duration-150 active:scale-[0.98] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-ink ${
                      active
                        ? 'border-[1.5px] border-teal-ink bg-surface shadow-[0_8px_20px_-10px_color-mix(in_srgb,var(--teal-ink)_26%,transparent)]'
                        : 'border-foreground/10 bg-surface/80 hover:border-teal-ink/30'
                    } ${hasServices ? '' : 'opacity-55'}`}
                  >
                    <span
                      className={`${ICON_BOX_PRIMARY} ${
                        active
                          ? 'border-teal-ink bg-teal-ink text-mint'
                          : 'border-foreground/10 bg-background-soft text-teal-ink'
                      }`}
                    >
                      <Icon
                        className="h-5 w-5"
                        strokeWidth={ICON_STROKE_WIDTH}
                        aria-hidden="true"
                      />
                    </span>
                    <span className="mt-2.5 line-clamp-2 text-xs font-bold leading-snug text-emerald-ink">
                      {category.title}
                    </span>
                    <span className="mt-1 text-[11px] font-medium text-foreground/55">
                      {hasServices
                        ? `${doneCount}/${category.serviceCount} done`
                        : 'Soon'}
                    </span>
                    <span className="sr-only">
                      Category {index + 1} of {SERVICE_CATEGORIES.length}
                    </span>
                  </button>
                );
              })}
            </div>
          </section>

          <AnimatePresence initial={false} mode="wait">
            {selectedCategory && (
              <motion.section
                key={selectedCategory.id}
                initial={prefersReducedMotion ? false : { opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                exit={prefersReducedMotion ? undefined : { opacity: 0, y: -8 }}
                transition={{
                  duration: prefersReducedMotion ? 0 : 0.24,
                  ease: 'easeOut',
                }}
                className="mt-4 flex flex-col"
                aria-labelledby="subcategory-heading"
              >
                <div className="mb-3">
                  <div className="flex flex-wrap items-center gap-2">
                    <h2
                      id="subcategory-heading"
                      className="text-lg font-bold tracking-[-0.02em] text-emerald-ink"
                    >
                      {selectedCategory.title}
                    </h2>
                    <span className="rounded-full border border-foreground/10 bg-surface px-2.5 py-0.5 text-xs font-medium text-foreground/70">
                      {selectedCategory.subtitle}
                    </span>
                  </div>
                  <p className="mt-1 text-sm font-normal leading-relaxed text-foreground/70">
                    {selectedCategory.description}
                  </p>
                </div>

                {selectedCategory.subcategories.length > 0 ? (
                  <div className="grid grid-cols-2 gap-3">
                    {selectedCategory.subcategories.map((subcategory) => {
                      const SubIcon = subcategory.icon;
                      const activeSub = selectedSubcategoryId === subcategory.id;
                      const completedCount = subcategoryCompleteCount(
                        subcategory.nodes,
                      );
                      const isCompleted =
                        subcategory.serviceCount > 0 &&
                        completedCount === subcategory.serviceCount;
                      const subProgressPct =
                        subcategory.serviceCount > 0
                          ? Math.round(
                              (completedCount / subcategory.serviceCount) * 100,
                            )
                          : 0;

                      return (
                        <button
                          type="button"
                          key={subcategory.id}
                          onClick={() => selectSubcategory(subcategory.id)}
                          aria-pressed={activeSub}
                          className={`flex flex-col justify-between rounded-2xl border p-3.5 text-left transition-all duration-150 active:scale-[0.98] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-ink ${
                            activeSub
                              ? 'border-[1.5px] border-teal-ink bg-surface shadow-[0_8px_22px_-10px_color-mix(in_srgb,var(--teal-ink)_25%,transparent)]'
                              : 'border-foreground/10 bg-surface/80 hover:border-teal-ink/30'
                          }`}
                        >
                          <div className="flex items-start justify-between gap-2">
                            <span
                              className={`${ICON_BOX_PRIMARY} ${
                                isCompleted
                                  ? 'border-teal-ink bg-teal-ink text-surface'
                                  : activeSub
                                    ? 'border-teal-ink/25 bg-mint/35 text-emerald-ink'
                                    : 'border-foreground/10 bg-background-soft text-teal-ink'
                              }`}
                            >
                              <SubIcon
                                className="h-5 w-5"
                                strokeWidth={ICON_STROKE_WIDTH}
                                aria-hidden="true"
                              />
                            </span>
                            {isCompleted ? (
                              <span className="inline-flex h-6 w-6 items-center justify-center rounded-lg bg-peach text-emerald-ink">
                                <Check
                                  className="h-3.5 w-3.5"
                                  strokeWidth={ICON_STROKE_WIDTH}
                                  aria-hidden="true"
                                />
                              </span>
                            ) : (
                              <span
                                className={`rounded-full px-2 py-0.5 text-[11px] font-bold ${
                                  activeSub
                                    ? 'bg-mint/45 text-emerald-ink'
                                    : 'bg-background-soft text-foreground/60'
                                }`}
                              >
                                {completedCount}/{subcategory.serviceCount}
                              </span>
                            )}
                          </div>

                          <div className="mt-3">
                            <span className="line-clamp-2 block text-sm font-bold leading-snug text-emerald-ink">
                              {subcategory.title}
                            </span>
                            <span className="mt-2 block h-1 w-full overflow-hidden rounded-full bg-background-soft">
                              <span
                                className="block h-full rounded-full bg-teal-ink transition-all duration-300"
                                style={{ width: `${subProgressPct}%` }}
                              />
                            </span>
                          </div>
                        </button>
                      );
                    })}
                  </div>
                ) : (
                  <div className="rounded-2xl border border-foreground/12 bg-surface p-6 text-sm text-foreground/75">
                    Für diese Lebenslage sind in den Beispieldaten noch keine Dienste
                    hinterlegt.
                  </div>
                )}

                <AnimatePresence initial={false} mode="wait">
                  {selectedSubcategory && treeLayout && (
                    <motion.div
                      key={selectedSubcategory.id}
                      initial={prefersReducedMotion ? false : { opacity: 0, y: 12 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={
                        prefersReducedMotion ? undefined : { opacity: 0, y: -8 }
                      }
                      transition={{
                        duration: prefersReducedMotion ? 0 : 0.24,
                        ease: 'easeOut',
                      }}
                      className="mt-6 flex flex-col border-t border-foreground/10 pt-5"
                      aria-labelledby="mobile-pathway-heading"
                    >
                      <div className="mb-3.5">
                        <div className="flex items-center gap-1.5 text-xs font-semibold text-teal-ink">
                          <span>Your path</span>
                          <ChevronRight
                            className="h-3.5 w-3.5 text-foreground/45"
                            strokeWidth={ICON_STROKE_WIDTH}
                            aria-hidden="true"
                          />
                          <span className="text-foreground/65">
                            {selectedSubcategory.serviceCount} services
                          </span>
                        </div>
                        <h3
                          id="mobile-pathway-heading"
                          className="mt-0.5 text-lg font-bold tracking-[-0.02em] text-emerald-ink"
                        >
                          {selectedSubcategory.title}
                        </h3>
                        <p className="mt-1 text-sm font-normal leading-relaxed text-foreground/70">
                          {selectedSubcategory.description}
                        </p>
                      </div>

                      <MobileServiceTree
                        category={selectedSubcategory}
                        layout={treeLayout}
                        completedStepIds={completedStepIds}
                        onSelectNode={setSelectedNodeId}
                      />

                      <p className="mt-3 text-center text-xs font-medium text-foreground/55">
                        Tap any step to view documents, links, and status
                      </p>
                    </motion.div>
                  )}
                </AnimatePresence>
              </motion.section>
            )}
          </AnimatePresence>
        </div>
      </div>

      {isMobile && (
        <ServiceDetailsOverlay
          categoryTitle={selectedSubcategory?.title ?? selectedCategory?.title ?? ''}
          categoryDocuments={selectedCategory?.documents}
          isMobile={isMobile}
          node={selectedNode}
          status={selectedStatus}
          onClose={() => setSelectedNodeId(null)}
          onToggleCompleted={toggleCompleted}
        />
      )}
    </main>
  );
}
