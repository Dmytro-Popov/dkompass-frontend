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
      className={`relative isolate min-h-dvh overflow-x-hidden bg-background-soft text-teal-ink ${className ?? ''}`}
    >
      <div className="mx-auto flex min-h-dvh w-full max-w-[98vw] flex-col px-4 pb-8 pt-4 sm:px-6 lg:px-8">
        <header className="flex h-14 shrink-0 items-center justify-between border-b-2 border-teal-ink pb-4 md:h-16">
          <div className="flex items-center gap-3" aria-label="dkompass">
            <span
              className={`${ICON_BOX_COMPACT} bg-teal-ink text-mint shadow-[2px_2px_0_var(--emerald-ink)]`}
            >
              <Compass
                className="h-[18px] w-[18px]"
                strokeWidth={ICON_STROKE_WIDTH}
                aria-hidden="true"
              />
            </span>
            <span className="font-display-brutal text-base uppercase tracking-tight text-teal-ink sm:text-lg">
              dkompass<span className="text-foreground">.</span>
            </span>
            <span className="hidden rounded-full border-[1.5px] border-teal-ink bg-butter px-3 py-1 text-[11px] font-extrabold uppercase tracking-[0.05em] text-teal-ink shadow-[2px_2px_0_var(--teal-ink)] sm:inline-flex">
              Service map
            </span>
          </div>

          <div className="flex items-center gap-2.5">
            <span className="hidden items-center gap-1.5 rounded-full border-[1.5px] border-teal-ink bg-mint px-3.5 py-1.5 text-[11px] font-extrabold uppercase tracking-[0.04em] text-teal-ink shadow-[2px_2px_0_var(--teal-ink)] sm:inline-flex">
              <Check
                className="h-3.5 w-3.5 text-teal-ink"
                strokeWidth={ICON_STROKE_WIDTH}
                aria-hidden="true"
              />
              {completedStepIds.size} / {totalServiceCount} done
            </span>
            <span className="inline-flex items-center gap-1.5 rounded-full border-[1.5px] border-teal-ink bg-sky-pill px-3.5 py-1.5 text-[11px] font-extrabold uppercase tracking-[0.04em] text-teal-ink shadow-[2px_2px_0_var(--teal-ink)]">
              <MapPin
                className="h-3.5 w-3.5 text-teal-ink"
                strokeWidth={ICON_STROKE_WIDTH}
                aria-hidden="true"
              />
              {profile.city}
            </span>
            <span
              className="flex h-9 w-9 items-center justify-center rounded-full border-[1.5px] border-teal-ink bg-peach text-xs font-black text-teal-ink shadow-[2px_2px_0_var(--teal-ink)]"
              aria-label="Your profile"
            >
              JD
            </span>
          </div>
        </header>

        {/* Desktop split-screen layout */}
        <div className="hidden md:flex md:flex-1 md:gap-7 md:pt-6">
          <aside className="w-76 shrink-0 border-r-2 border-teal-ink pr-6 lg:w-84">
            <p className="mb-3 px-1 text-xs font-black uppercase tracking-[0.14em] text-teal-ink">
              Navigation
            </p>
            <nav aria-label="Service categories" className="space-y-2.5">
              {SERVICE_CATEGORIES.map((category, index) => {
                const Icon = category.icon;
                const active = selectedCategoryId === category.id;
                const doneCount = categoryCompleteCount(category.id);
                const hasServices = category.serviceCount > 0;
                const progressPct = hasServices
                  ? Math.round((doneCount / category.serviceCount) * 100)
                  : 0;

                return (
                  <div
                    key={category.id}
                    className={`rounded-2xl p-2.5 transition-[transform,box-shadow,background-color,border-color] duration-150 ${
                      active
                        ? 'border-2 border-teal-ink bg-surface shadow-[3px_3px_0_var(--teal-ink)]'
                        : 'border-[1.5px] border-teal-ink/80 bg-background-soft shadow-[2px_2px_0_var(--teal-ink)] hover:-translate-x-[2px] hover:-translate-y-[2px] hover:border-teal-ink hover:bg-surface hover:shadow-[4px_4px_0_var(--teal-ink)]'
                    } ${hasServices ? '' : 'opacity-65'}`}
                  >
                    <button
                      type="button"
                      onClick={() => selectCategory(category.id)}
                      aria-expanded={active}
                      className="group flex w-full items-center gap-3 rounded-xl p-0.5 text-left focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-ink"
                    >
                      <span
                        className={`${ICON_BOX_COMPACT} ${
                          active
                            ? 'bg-teal-ink text-mint shadow-[2px_2px_0_var(--emerald-ink)]'
                            : hasServices
                              ? 'bg-butter text-teal-ink'
                              : 'bg-surface text-teal-ink'
                        }`}
                      >
                        <Icon
                          className="h-[18px] w-[18px]"
                          strokeWidth={ICON_STROKE_WIDTH}
                          aria-hidden="true"
                        />
                      </span>
                      <span className="min-w-0 flex-1">
                        <span className="block truncate text-sm font-extrabold tracking-[-0.015em] text-teal-ink">
                          {category.title}
                        </span>
                        {hasServices ? (
                          <span className="mt-1 block">
                            <span className="block text-[11px] font-bold uppercase tracking-[0.03em] text-teal-ink/75">
                              {doneCount} / {category.serviceCount} complete
                            </span>
                            <span className="mt-1.5 block h-2 w-full overflow-hidden rounded-full border border-teal-ink bg-background-soft">
                              <span
                                className="block h-full rounded-full bg-mint transition-[width] duration-300"
                                style={{ width: `${progressPct}%` }}
                              />
                            </span>
                          </span>
                        ) : (
                          <span className="mt-0.5 block text-[11px] font-bold uppercase tracking-[0.04em] text-teal-ink/60">
                            Coming soon
                          </span>
                        )}
                      </span>
                      <span className="sr-only">
                        Category {index + 1} of {SERVICE_CATEGORIES.length}
                      </span>
                    </button>

                    {active && category.subcategories.length > 0 && (
                      <div className="ml-3.5 mt-3 flex flex-col gap-2.5 border-l-2 border-teal-ink pl-3.5">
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
                              className={`flex w-full items-center justify-between gap-2 rounded-xl px-3.5 py-2.5 text-left transition-[transform,box-shadow,background-color] duration-150 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-ink ${
                                activeSub
                                  ? 'border-2 border-teal-ink bg-butter shadow-[3px_3px_0_var(--teal-ink)]'
                                  : 'border-[1.5px] border-teal-ink bg-surface shadow-[2px_2px_0_var(--teal-ink)] hover:-translate-x-[2px] hover:-translate-y-[2px] hover:bg-cream hover:shadow-[4px_4px_0_var(--teal-ink)]'
                              }`}
                            >
                              <span className="min-w-0 flex-1">
                                <span className="block truncate text-sm font-extrabold leading-5 text-teal-ink">
                                  {subcategory.title}
                                </span>
                                <span className="mt-0.5 block text-[11px] font-bold text-teal-ink/75">
                                  {completedCount} / {subcategory.serviceCount} complete
                                </span>
                              </span>
                              <span
                                className={`shrink-0 rounded-full border-[1.5px] border-teal-ink px-2.5 py-0.5 text-[11px] font-extrabold text-teal-ink ${
                                  allComplete
                                    ? 'bg-peach'
                                    : activeSub
                                      ? 'bg-mint'
                                      : 'bg-background-soft'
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
                  <div className="min-w-0 flex-1">
                    <div className="mb-1.5 flex flex-wrap items-center gap-2">
                      <span className="rounded-full border-[1.5px] border-teal-ink bg-peach px-3 py-0.5 text-[11px] font-extrabold uppercase tracking-[0.05em] text-teal-ink shadow-[2px_2px_0_var(--teal-ink)]">
                        {selectedCategory?.title}
                      </span>
                      <ChevronRight
                        className="h-4 w-4 text-teal-ink"
                        strokeWidth={ICON_STROKE_WIDTH}
                        aria-hidden="true"
                      />
                      <span className="rounded-full border-[1.5px] border-teal-ink bg-sky-pill px-3 py-0.5 text-[11px] font-extrabold uppercase tracking-[0.05em] text-teal-ink shadow-[2px_2px_0_var(--teal-ink)]">
                        {selectedSubcategory.serviceCount} Dienste
                      </span>
                    </div>
                    <h1
                      id="desktop-pathway-heading"
                      className="font-display-brutal mt-2 text-2xl uppercase leading-tight tracking-[-0.02em] text-teal-ink lg:text-3xl"
                    >
                      {selectedSubcategory.title}
                    </h1>
                    <p className="mt-1.5 line-clamp-1 text-sm font-semibold text-teal-ink/80">
                      {selectedSubcategory.description}
                    </p>
                  </div>

                  <div
                    className="inline-flex shrink-0 items-center gap-3.5 rounded-full border-2 border-teal-ink bg-surface px-4 py-1.5 text-[11px] font-extrabold uppercase tracking-[0.04em] text-teal-ink shadow-[3px_3px_0_var(--teal-ink)]"
                    aria-label="Path status legend"
                  >
                    <span className="inline-flex items-center gap-1.5">
                      <span className="h-2.5 w-2.5 rounded-full border border-teal-ink bg-peach" />
                      Complete
                    </span>
                    <span className="inline-flex items-center gap-1.5">
                      <span className="h-2.5 w-2.5 rounded-full border border-teal-ink bg-acid-yellow" />
                      In progress
                    </span>
                    <span className="inline-flex items-center gap-1.5">
                      <span className="h-2.5 w-2.5 rounded-full border border-teal-ink bg-surface" />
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
              <div className="rounded-2xl border-2 border-teal-ink bg-surface p-6 text-sm font-semibold text-teal-ink shadow-[3px_3px_0_var(--teal-ink)]">
                Für „{selectedCategory.title}“ sind in den Beispieldaten noch keine
                Dienste hinterlegt.
              </div>
            ) : null}
          </section>
        </div>

        {/* Mobile layout */}
        <div className="pb-10 md:hidden">
          <section className="pb-4 pt-5">
            <p className="font-script-brutal -rotate-1 text-2xl font-bold text-teal-ink">
              your personal roadmap
            </p>
            <h1 className="font-display-brutal mt-1 text-3xl uppercase leading-[0.98] tracking-[-0.02em] text-teal-ink">
              A new start, made simpler.
            </h1>
            <p className="mt-2 text-sm font-semibold leading-relaxed text-teal-ink/80">
              Your essential services in {profile.city}, organised one step at a time.
            </p>

            <div className="mt-4 flex items-center gap-3.5 rounded-2xl border-2 border-teal-ink bg-butter p-4 shadow-[3px_3px_0_var(--teal-ink)]">
              <span
                className={`${ICON_BOX_PRIMARY} bg-mint text-teal-ink shadow-[2px_2px_0_var(--teal-ink)]`}
              >
                <Check
                  className="h-5 w-5"
                  strokeWidth={ICON_STROKE_WIDTH}
                  aria-hidden="true"
                />
              </span>
              <div className="min-w-0 flex-1">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-sm font-extrabold uppercase tracking-[0.02em] text-teal-ink">
                    {completedStepIds.size} of {totalServiceCount} steps
                  </span>
                  <span className="rounded-full border-[1.5px] border-teal-ink bg-surface px-2.5 py-0.5 text-xs font-extrabold text-teal-ink">
                    {overallProgressPercent}%
                  </span>
                </div>
                <div className="mt-2 h-2.5 w-full overflow-hidden rounded-full border-[1.5px] border-teal-ink bg-surface">
                  <div
                    className="h-full rounded-full bg-teal-ink transition-[width] duration-300"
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
                className="text-xs font-black uppercase tracking-[0.14em] text-teal-ink"
              >
                Categories
              </h2>
              <span className="rounded-full border-[1.5px] border-teal-ink bg-surface px-2.5 py-0.5 text-[11px] font-extrabold uppercase tracking-[0.04em] text-teal-ink">
                {SERVICE_CATEGORIES.length} areas
              </span>
            </div>

            <div className="no-scrollbar -mx-4 mt-2.5 flex snap-x gap-3 overflow-x-auto px-4 pb-2">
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
                    className={`flex min-w-[124px] shrink-0 snap-start flex-col items-start rounded-2xl border-2 border-teal-ink p-3 text-left shadow-[3px_3px_0_var(--teal-ink)] transition-[transform,box-shadow,background-color] duration-150 active:translate-x-[2px] active:translate-y-[2px] active:shadow-[1px_1px_0_var(--teal-ink)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-ink ${
                      active ? 'bg-peach' : 'bg-surface hover:bg-cream'
                    } ${hasServices ? '' : 'opacity-60'}`}
                  >
                    <span
                      className={`${ICON_BOX_PRIMARY} ${
                        active
                          ? 'bg-teal-ink text-mint shadow-[2px_2px_0_var(--emerald-ink)]'
                          : 'bg-background-soft text-teal-ink'
                      }`}
                    >
                      <Icon
                        className="h-5 w-5"
                        strokeWidth={ICON_STROKE_WIDTH}
                        aria-hidden="true"
                      />
                    </span>
                    <span className="mt-2.5 line-clamp-2 text-xs font-extrabold leading-snug text-teal-ink">
                      {category.title}
                    </span>
                    <span className="mt-1 text-[11px] font-bold uppercase tracking-[0.03em] text-teal-ink/75">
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
                className="mt-5 flex flex-col"
                aria-labelledby="subcategory-heading"
              >
                <div className="mb-3">
                  <div className="flex flex-wrap items-center gap-2">
                    <h2
                      id="subcategory-heading"
                      className="font-display-brutal text-xl uppercase tracking-[-0.02em] text-teal-ink"
                    >
                      {selectedCategory.title}
                    </h2>
                    <span className="rounded-full border-[1.5px] border-teal-ink bg-sky-pill px-2.5 py-0.5 text-[11px] font-extrabold uppercase tracking-[0.04em] text-teal-ink">
                      {selectedCategory.subtitle}
                    </span>
                  </div>
                  <p className="mt-1.5 text-sm font-medium leading-relaxed text-teal-ink/80">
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
                          className={`flex flex-col justify-between rounded-2xl border-2 border-teal-ink p-3.5 text-left shadow-[3px_3px_0_var(--teal-ink)] transition-[transform,box-shadow,background-color] duration-150 active:translate-x-[2px] active:translate-y-[2px] active:shadow-[1px_1px_0_var(--teal-ink)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-ink ${
                            activeSub ? 'bg-butter' : 'bg-surface hover:bg-cream'
                          }`}
                        >
                          <div className="flex items-start justify-between gap-2">
                            <span
                              className={`${ICON_BOX_PRIMARY} ${
                                isCompleted
                                  ? 'bg-teal-ink text-mint shadow-[2px_2px_0_var(--emerald-ink)]'
                                  : activeSub
                                    ? 'bg-mint text-teal-ink shadow-[2px_2px_0_var(--teal-ink)]'
                                    : 'bg-background-soft text-teal-ink'
                              }`}
                            >
                              <SubIcon
                                className="h-5 w-5"
                                strokeWidth={ICON_STROKE_WIDTH}
                                aria-hidden="true"
                              />
                            </span>
                            {isCompleted ? (
                              <span className="inline-flex h-7 w-7 items-center justify-center rounded-full border-[1.5px] border-teal-ink bg-peach text-teal-ink">
                                <Check
                                  className="h-3.5 w-3.5"
                                  strokeWidth={ICON_STROKE_WIDTH}
                                  aria-hidden="true"
                                />
                              </span>
                            ) : (
                              <span
                                className={`rounded-full border-[1.5px] border-teal-ink px-2 py-0.5 text-[11px] font-extrabold text-teal-ink ${
                                  activeSub ? 'bg-mint' : 'bg-background-soft'
                                }`}
                              >
                                {completedCount}/{subcategory.serviceCount}
                              </span>
                            )}
                          </div>

                          <div className="mt-3">
                            <span className="line-clamp-2 block text-sm font-extrabold leading-snug text-teal-ink">
                              {subcategory.title}
                            </span>
                            <span className="mt-2 block h-2 w-full overflow-hidden rounded-full border border-teal-ink bg-surface">
                              <span
                                className="block h-full rounded-full bg-teal-ink transition-[width] duration-300"
                                style={{ width: `${subProgressPct}%` }}
                              />
                            </span>
                          </div>
                        </button>
                      );
                    })}
                  </div>
                ) : (
                  <div className="rounded-2xl border-2 border-teal-ink bg-surface p-6 text-sm font-semibold text-teal-ink shadow-[3px_3px_0_var(--teal-ink)]">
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
                      className="mt-6 flex flex-col border-t-2 border-teal-ink pt-5"
                      aria-labelledby="mobile-pathway-heading"
                    >
                      <div className="mb-3.5">
                        <div className="flex items-center gap-1.5">
                          <span className="rounded-full border-[1.5px] border-teal-ink bg-peach px-2.5 py-0.5 text-[10px] font-extrabold uppercase tracking-[0.05em] text-teal-ink">
                            Your path
                          </span>
                          <ChevronRight
                            className="h-3.5 w-3.5 text-teal-ink"
                            strokeWidth={ICON_STROKE_WIDTH}
                            aria-hidden="true"
                          />
                          <span className="text-xs font-bold uppercase tracking-[0.04em] text-teal-ink/75">
                            {selectedSubcategory.serviceCount} services
                          </span>
                        </div>
                        <h3
                          id="mobile-pathway-heading"
                          className="font-display-brutal mt-1.5 text-xl uppercase tracking-[-0.02em] text-teal-ink"
                        >
                          {selectedSubcategory.title}
                        </h3>
                        <p className="mt-1 text-sm font-medium leading-relaxed text-teal-ink/80">
                          {selectedSubcategory.description}
                        </p>
                      </div>

                      <MobileServiceTree
                        category={selectedSubcategory}
                        layout={treeLayout}
                        completedStepIds={completedStepIds}
                        onSelectNode={setSelectedNodeId}
                      />

                      <p className="mt-3 text-center text-xs font-bold uppercase tracking-[0.04em] text-teal-ink/70">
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
