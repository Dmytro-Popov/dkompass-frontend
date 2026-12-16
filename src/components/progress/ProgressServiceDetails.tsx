import { motion, useDragControls, useReducedMotion } from 'framer-motion';
import {
  ArrowRight,
  ArrowUpRight,
  Check,
  ExternalLink,
  FileText,
  Info,
  Network,
  Play,
  RotateCcw,
  Sparkles,
  X,
} from 'lucide-react';
import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router-dom';
import { TrainerChat } from '../trainer/TrainerChat';
import {
  getDocumentChildren,
  getDocumentParents,
  getDocumentStates,
  getGroupLeaves,
  getMutedItems,
  getTickableLeaves,
  getRequiredProgress,
  getTickStates,
  splitCondition,
  type DocumentShape,
} from './documentTree';
import type { UserStepStatus } from '../../api/progressApi';
import type { ServiceNode, ServiceStatus } from '../service-navigator/serviceData';
import {
  getServiceDocuments,
  ICON_SIZE,
  ICON_STROKE,
} from '../service-navigator/servicePresentation';

const PANEL_EASE: [number, number, number, number] = [0.22, 1, 0.36, 1];
const MOBILE_SWIPE_CLOSE_OFFSET = 100;
const MOBILE_SWIPE_CLOSE_VELOCITY = 500;
const MOBILE_SWIPE_VELOCITY_MIN_OFFSET = 24;

function formatDate(value: string | null | undefined, locale: string): string | null {
  if (!value) return null;
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return null;
  return new Intl.DateTimeFormat(locale, { dateStyle: 'medium' }).format(date);
}

export interface ProgressServiceDetailsProps {
  node: ServiceNode;
  subcategoryTitle: string;
  status: ServiceStatus;
  updatedAt: string | null;
  isLoadingDetails: boolean;
  detailsError: string | null;
  isMobile?: boolean;
  onRetryDetails: () => void;
  onClose: () => void;
  onChangeStepStatus: (stepId: string, nextStatus: UserStepStatus) => void;
  // Keys look like "<service id>:<document index>".
  checkedDocumentKeys: ReadonlySet<string>;
  // Ticks or unticks several documents at once (a group ticks its sub-items).
  onToggleDocuments: (serviceId: string, indexes: number[], checked: boolean) => void;
  // Situational documents the user confirmed "applies to me" (same key format).
  appliedDocumentKeys: ReadonlySet<string>;
  onToggleDocumentApplies: (serviceId: string, index: number, applies: boolean) => void;
  isTrainerOpen: boolean;
  onOpenTrainer: () => void;
  onCloseTrainer: () => void;
}

export function ProgressServiceDetails({
  node,
  subcategoryTitle,
  status,
  isLoadingDetails,
  detailsError,
  isMobile = false,
  onRetryDetails,
  onClose,
  onChangeStepStatus,
  checkedDocumentKeys,
  onToggleDocuments,
  appliedDocumentKeys,
  onToggleDocumentApplies,
  isTrainerOpen,
  onOpenTrainer,
  onCloseTrainer,
}: ProgressServiceDetailsProps) {
  const { t, i18n } = useTranslation();
  const prefersReducedMotion = Boolean(useReducedMotion());
  const dragControls = useDragControls();
  const [questionOverrides, setQuestionOverrides] = useState<
    Record<string, boolean>
  >({});
  const [shownHiddenFor, setShownHiddenFor] = useState<ReadonlySet<string>>(
    new Set(),
  );
  const documents = getServiceDocuments(node);
  const documentShapes: DocumentShape[] = documents.map((_, index) => ({
    level: node.documentLevels?.[index] ?? 0,
    anyOf: node.documentAnyOf?.[index] ?? false,
    optional: node.documentOptional?.[index] ?? false,
    note: node.documentNotes?.[index] ?? false,
  }));
  const documentChildren = getDocumentChildren(documentShapes);
  const documentStates = getDocumentStates(
    documentShapes,
    documentChildren,
    (index) => checkedDocumentKeys.has(`${node.id}:${index}`),
  );
  // What the boxes show (plain tree rules). The counter uses the "is it satisfied" states above.
  const tickStates = getTickStates(
    documentChildren,
    (index) => checkedDocumentKeys.has(`${node.id}:${index}`),
    (index) => documentShapes[index]!.anyOf,
  );
  // Alternatives of an "one of these" group that the user did not pick (shown grey).
  const mutedItems = getMutedItems(documentShapes, documentChildren, tickStates);
  const documentParents = getDocumentParents(documentChildren);
  const appliedIndexes = new Set(
    documents.flatMap((_, index) =>
      appliedDocumentKeys.has(`${node.id}:${index}`) ? [index] : [],
    ),
  );
  const documentProgress = getRequiredProgress(
    documentShapes,
    documentChildren,
    documentStates,
    appliedIndexes,
  );
  // The outermost optional item that contains this one (or the item itself), if any.
  // The inner items belong to it: the user answers once, for the whole situation.
  const getOptionalRoot = (index: number): number | null => {
    let root = documentShapes[index]!.optional ? index : null;
    for (
      let parent = documentParents[index];
      parent !== null && parent !== undefined;
      parent = documentParents[parent]
    ) {
      if (documentShapes[parent]!.optional) root = parent;
    }
    return root;
  };
  // "Applies to me": confirmed in the questionnaire, or the user ticked something inside.
  const hasTicksInside = (index: number) => documentStates[index] !== 'open';
  const doesApply = (index: number) =>
    appliedIndexes.has(index) || hasTicksInside(index);
  const situationRoots = documentShapes.flatMap((shape, index) =>
    shape.optional && !shape.note && getOptionalRoot(index) === index ? [index] : [],
  );
  const appliedSituationCount = situationRoots.filter(doesApply).length;
  const hiddenSituationCount = situationRoots.length - appliedSituationCount;
  // The questionnaire is open while nothing is chosen yet; after that it is folded,
  // until the user opens it. Only this screen remembers it, nothing is saved.
  const isQuestionOpen =
    questionOverrides[node.id] ?? appliedSituationCount === 0;
  const areHiddenShown = shownHiddenFor.has(node.id);
  // "Tick all" works on the real documents (the lowest level) that count for this user now:
  // no remarks and no situational documents that are folded away.
  const countedLeaves = documents.flatMap((_, index) => {
    if (documentShapes[index]!.note || documentChildren[index]!.length > 0) return [];
    const root = getOptionalRoot(index);
    return root === null || doesApply(root) ? [index] : [];
  });
  const isLeafTicked = (index: number) =>
    checkedDocumentKeys.has(`${node.id}:${index}`);
  // The alternatives of a "one of these is enough" group are not ticked by "tick all":
  // the user picks one of them. (Unticking all clears them too.)
  const isInsideAnyOf = (index: number): boolean => {
    for (
      let parent = documentParents[index];
      parent !== null && parent !== undefined;
      parent = documentParents[parent]
    ) {
      if (documentShapes[parent]!.anyOf) return true;
    }
    return false;
  };
  const tickableCountedLeaves = countedLeaves.filter(
    (index) => !isInsideAnyOf(index),
  );
  const areAllTicked =
    tickableCountedLeaves.length > 0 && tickableCountedLeaves.every(isLeafTicked);
  const areSomeTicked = !areAllTicked && countedLeaves.some(isLeafTicked);
  // A click on a group ticks its sub-items, or unticks them if they are all ticked.
  // A "one of these is enough" group is the exception: only the alternative the user
  // really ticks is saved, so such a group is ticked by its alternatives and a click on
  // it can only clear them. The alternatives that were not chosen are shown muted.
  const handleDocumentChange = (index: number) => {
    const isLeaf = documentChildren[index]!.length === 0;
    if (isLeaf) {
      onToggleDocuments(node.id, [index], !isLeafTicked(index));
      return;
    }
    const allLeaves = getGroupLeaves(documentChildren, index);
    if (documentShapes[index]!.anyOf) {
      if (tickStates[index] !== 'open') onToggleDocuments(node.id, allLeaves, false);
      return;
    }
    const tickable = getTickableLeaves(documentShapes, documentChildren, index);
    if (tickStates[index] === 'done' || tickable.every(isLeafTicked)) {
      onToggleDocuments(node.id, allLeaves, false);
    } else {
      onToggleDocuments(node.id, tickable, true);
    }
  };
  const Icon = node.icon;
  const fetchedAtLabel = formatDate(node.fetchedAt, i18n.language);
  // Only the mobile sheet shows the chat inside the details. On wide screens
  // the chat has its own panel next to the details (see Dashboard).
  const trainerButton = (
    <button
      type="button"
      onClick={onOpenTrainer}
      className="inline-flex min-h-10 min-w-0 flex-1 cursor-pointer items-center justify-center gap-1.5 rounded-full border border-teal-ink/20 bg-surface px-4 py-2 text-xs font-semibold text-teal-ink transition-colors duration-150 hover:border-teal-ink/40 hover:bg-background-soft focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-ink"
    >
      <Sparkles size={14} {...ICON_STROKE} aria-hidden="true" />
      <span>{t('trainer.title')}</span>
      <ArrowRight size={14} {...ICON_STROKE} aria-hidden="true" />
    </button>
  );

  const showTrainer = isMobile && isTrainerOpen;

  useEffect(() => {
    if (!isMobile) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);

    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [isMobile, onClose]);

  const cardInner = (
    <>
      {isMobile && (
        <div
          onPointerDown={(event) => dragControls.start(event)}
          style={{ touchAction: 'none' }}
          className="flex shrink-0 cursor-grab select-none justify-center bg-surface pb-1 pt-3 active:cursor-grabbing"
          aria-hidden="true"
        >
          <span className="h-1 w-10 rounded-full bg-teal-ink/20" />
        </div>
      )}

      {/* ───────────── Header ───────────── */}
      <div
        onPointerDown={isMobile ? (event) => dragControls.start(event) : undefined}
        style={isMobile ? { touchAction: 'none' } : undefined}
        className={`flex shrink-0 items-center justify-between gap-3 px-5 py-4 sm:px-6 ${
          isMobile ? 'cursor-grab select-none active:cursor-grabbing' : ''
        }`}
      >
        <div className="flex min-w-0 items-center gap-3">
          <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-teal-ink/15 bg-background/35 text-teal-ink">
            <Icon size={19} {...ICON_STROKE} aria-hidden="true" />
          </span>
          <div className="min-w-0">
            <p className="truncate text-[11px] font-medium text-foreground/60">
              {subcategoryTitle}
            </p>
            <p className="truncate text-sm font-bold tracking-[-0.015em] text-emerald-ink">
              {showTrainer ? t('trainer.title') : t('map.details.title')}
            </p>
          </div>
        </div>

        <div className="flex shrink-0 items-center gap-2">
        <Link
          to={`/map?service=${encodeURIComponent(node.id)}`}
          aria-label={t('progress.actions.openOnMapAria', { title: node.title })}
          title={t('progress.actions.openOnMapAria', { title: node.title })}
          className="inline-flex h-9 shrink-0 items-center justify-center gap-1.5 rounded-full border border-teal-ink/15 bg-background-soft px-3 text-xs font-semibold text-teal-ink transition-colors hover:border-teal-ink/30 hover:bg-surface focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-ink"
        >
          <Network size={15} {...ICON_STROKE} aria-hidden="true" />
          <span className="hidden sm:inline">{t('progress.actions.openOnMap')}</span>
          <ArrowUpRight size={13} {...ICON_STROKE} aria-hidden="true" />
        </Link>
        <button
          type="button"
          onPointerDown={isMobile ? (event) => event.stopPropagation() : undefined}
          onClick={onClose}
          aria-label={t('progress.details.close')}
          className="flex h-9 w-9 shrink-0 cursor-pointer items-center justify-center rounded-full border border-teal-ink/15 bg-background-soft text-teal-ink transition-colors hover:border-teal-ink/30 hover:bg-surface hover:text-emerald-ink focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-ink"
        >
          <X size={16} {...ICON_STROKE} aria-hidden="true" />
        </button>
        </div>
      </div>

      <div className="mx-5 h-px shrink-0 bg-teal-ink/10 sm:mx-6" aria-hidden="true" />

      {showTrainer ? (
        <TrainerChat key={node.id} node={node} onBack={onCloseTrainer} />
      ) : (
        <>
      {/* ───────────── Scrollable body ───────────── */}
      <div
        className={`min-h-0 flex-1 overflow-y-auto px-5 pt-5 [scrollbar-width:thin] sm:px-6 ${
          isMobile ? 'overscroll-contain' : ''
        }`}
      >
        <h2
          id="progress-details-title"
          // On desktop the page heading already shows the title: keep it for screen readers only.
          className={
            isMobile
              ? 'text-xl font-bold leading-snug tracking-[-0.02em] text-emerald-ink text-balance'
              : 'sr-only'
          }
        >
          {node.title}
        </h2>

        {node.details && (
          <p className="mt-2.5 text-sm font-normal leading-relaxed text-foreground/80">
            {node.details}
          </p>
        )}

        {isLoadingDetails && (
          <div
            aria-live="polite"
            aria-busy="true"
            className="mt-5 space-y-3 rounded-2xl border border-teal-ink/15 bg-background-soft p-4"
          >
            <p className="text-xs font-semibold text-teal-ink">
              {t('map.details.loading')}
            </p>
            <div className="h-3.5 w-3/4 animate-pulse rounded-full bg-teal-ink/10" />
            <div className="h-3.5 w-1/2 animate-pulse rounded-full bg-teal-ink/10" />
          </div>
        )}

        {detailsError && !isLoadingDetails && (
          <div
            role="alert"
            className="mt-5 rounded-2xl border border-teal-ink/15 bg-amber-soft/40 p-4"
          >
            <p className="text-sm font-semibold text-emerald-ink">
              {t('map.details.loadError')}
            </p>
            <p className="mt-1 text-xs font-normal text-foreground/75">
              {detailsError}
            </p>
            <button
              type="button"
              onClick={onRetryDetails}
              className="mt-3 inline-flex min-h-9 cursor-pointer items-center gap-1.5 rounded-full border border-teal-ink/20 bg-surface px-3.5 py-1.5 text-xs font-semibold text-emerald-ink transition-colors duration-150 hover:bg-background-soft focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-ink"
            >
              <RotateCcw size={14} {...ICON_STROKE} aria-hidden="true" />
              <span>{t('map.details.retry')}</span>
            </button>
          </div>
        )}

        {node.onlineLinks && node.onlineLinks.length > 0 && (
          <div className="mt-5 space-y-2.5">
            {node.onlineLinks.map((link) => (
              <a
                key={link.uri}
                href={link.uri}
                target="_blank"
                rel="noopener noreferrer"
                className="flex min-h-11 w-full items-center justify-between gap-3 rounded-2xl border border-teal-ink/15 bg-background-soft px-4 py-3 text-sm font-semibold text-emerald-ink transition-all duration-150 hover:border-teal-ink/30 hover:bg-background/25 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-ink"
              >
                <span className="truncate">{link.title}</span>
                <ExternalLink
                  size={ICON_SIZE.sm}
                  {...ICON_STROKE}
                  aria-hidden="true"
                  className="shrink-0 text-teal-ink"
                />
              </a>
            ))}
          </div>
        )}

        {documents.length > 0 && (
          <div className="mt-5 rounded-2xl border border-teal-ink/10 bg-background-soft/80 p-4">
            <div className="mb-3 flex items-center justify-between gap-2">
              <h3 className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wide text-teal-ink/70">
                <FileText
                  size={ICON_SIZE.sm}
                  {...ICON_STROKE}
                  className="text-teal-ink"
                  aria-hidden="true"
                />
                <span>{t('map.details.documents')}</span>
              </h3>
              {documentProgress.total > 0 && (
              <span className="rounded-full border border-teal-ink/15 bg-surface px-2.5 py-0.5 text-xs font-semibold tabular-nums text-teal-ink">
                {documentProgress.done} / {documentProgress.total}
              </span>
              )}
            </div>
            {situationRoots.length > 0 && (
              <div className="mb-3 rounded-xl border border-teal-ink/15 bg-surface p-3">
                {isQuestionOpen ? (
                  <>
                    <p className="text-sm font-semibold text-teal-ink">
                      {t('progress.documents.questionTitle')}
                    </p>
                    <p className="mt-0.5 text-xs leading-snug text-foreground/65">
                      {t('progress.documents.questionHint')}
                    </p>
                    <ul className="mt-2 space-y-0.5">
                      {situationRoots.map((rootIndex) => {
                        const { condition, rest } = splitCondition(
                          documents[rootIndex]!,
                          true,
                        );
                        // A group heading alone ("if needed:") says little, so the documents
                        // inside the group are listed under it.
                        const includedDocuments = getGroupLeaves(
                          documentChildren,
                          rootIndex,
                        ).filter((leaf) => leaf !== rootIndex);
                        const hasTicks = hasTicksInside(rootIndex);
                        return (
                          <li key={`${node.id}:q:${rootIndex}`}>
                            <label
                              className={`flex items-start gap-2.5 rounded-lg px-1 py-1 text-sm leading-snug text-foreground/80 hover:bg-background-soft/70 has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-teal-ink ${hasTicks ? 'cursor-default' : 'cursor-pointer'}`}
                            >
                              <input
                                type="checkbox"
                                checked={doesApply(rootIndex)}
                                // Something inside is ticked, so it applies: it cannot be switched off.
                                disabled={hasTicks}
                                onChange={() => {
                                  setQuestionOverrides((current) => ({
                                    ...current,
                                    [node.id]: true,
                                  }));
                                  onToggleDocumentApplies(
                                    node.id,
                                    rootIndex,
                                    !doesApply(rootIndex),
                                  );
                                }}
                                className="mt-0.5 h-4 w-4 shrink-0 cursor-pointer accent-teal-ink disabled:cursor-default"
                              />
                              <span className="min-w-0">
                                <span className="font-medium">
                                  {condition && (
                                    <span className="font-semibold">{condition}</span>
                                  )}
                                  {rest}
                                </span>
                                {includedDocuments.length > 0 && (
                                  <ul className="mt-0.5 list-disc space-y-0.5 pl-4 text-xs font-normal text-foreground/65">
                                    {includedDocuments.slice(0, 5).map((leaf) => (
                                      <li key={leaf}>
                                        {documents[leaf]!.length > 120
                                          ? `${documents[leaf]!.slice(0, 117).trimEnd()}…`
                                          : documents[leaf]}
                                      </li>
                                    ))}
                                    {includedDocuments.length > 5 && <li>…</li>}
                                  </ul>
                                )}
                              </span>
                            </label>
                          </li>
                        );
                      })}
                    </ul>
                    <button
                      type="button"
                      onClick={() =>
                        setQuestionOverrides((current) => ({
                          ...current,
                          [node.id]: false,
                        }))
                      }
                      className="mt-2 cursor-pointer rounded-full border border-teal-ink/30 px-3 py-1 text-xs font-semibold text-teal-ink transition-colors hover:bg-teal-ink/10 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-ink"
                    >
                      {t('progress.documents.questionDone')}
                    </button>
                  </>
                ) : (
                  <div className="flex items-center justify-between gap-2 text-xs text-foreground/75">
                    <span>
                      {appliedSituationCount > 0
                        ? t('progress.documents.questionSummary', {
                            count: appliedSituationCount,
                          })
                        : t('progress.documents.questionNone')}
                    </span>
                    <button
                      type="button"
                      onClick={() =>
                        setQuestionOverrides((current) => ({
                          ...current,
                          [node.id]: true,
                        }))
                      }
                      className="shrink-0 cursor-pointer font-semibold text-teal-ink underline-offset-2 hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-ink"
                    >
                      {t('progress.documents.questionChange')}
                    </button>
                  </div>
                )}
              </div>
            )}
            {tickableCountedLeaves.length > 1 && (
              <label className="mb-1 flex w-fit cursor-pointer items-center gap-2.5 rounded-lg px-1 py-1 text-xs font-semibold text-teal-ink hover:bg-surface/70 has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-teal-ink">
                <input
                  type="checkbox"
                  checked={areAllTicked}
                  ref={(element) => {
                    if (element) element.indeterminate = areSomeTicked;
                  }}
                  onChange={() =>
                    areAllTicked
                      ? onToggleDocuments(node.id, countedLeaves, false)
                      : onToggleDocuments(node.id, tickableCountedLeaves, true)
                  }
                  className="h-4 w-4 shrink-0 cursor-pointer accent-teal-ink"
                />
                {areAllTicked
                  ? t('progress.documents.untickAll')
                  : t('progress.documents.tickAll')}
              </label>
            )}
            <ul className="space-y-1">
              {documents.map((doc, index) => {
                const key = `${node.id}:${index}`;
                const state = tickStates[index];
                const isDone = state === 'done';
                const shape = documentShapes[index]!;
                // A remark of the office, not a document: shown as information, with no checkbox.
                if (shape.note) {
                  return (
                    <li key={key} style={{ marginLeft: `${shape.level * 1.25}rem` }}>
                    <p className="flex items-start gap-2 rounded-lg bg-amber-soft/30 px-2 py-1.5 text-xs leading-relaxed text-foreground/70">
                      <Info
                        size={14}
                        {...ICON_STROKE}
                        aria-hidden="true"
                        className="mt-0.5 shrink-0 text-teal-ink"
                      />
                      <span>{doc}</span>
                    </p>
                  </li>
                  );
                }
                const isGroup = documentChildren[index]!.length > 0;
                const isMuted = mutedItems[index]!;
                // An "one of these" group has no box of its own to tick: pick an alternative.
                const isPickOnly = isGroup && shape.anyOf && state === 'open';
                const { condition, rest } = splitCondition(doc, shape.optional);
                // Situational documents the user has not confirmed are folded away (see the
                // questionnaire above); "show" opens them again, with a mark and no commitment.
                const rootIndex = getOptionalRoot(index);
                const isRootApplied = rootIndex === null || doesApply(rootIndex);
                if (!isRootApplied && !areHiddenShown) return null;
                return (
                  <li
                    key={key}
                    // Documents listed inside another one ("for example: ...") are indented.
                    style={{ marginLeft: `${shape.level * 1.25}rem` }}
                  >
                    <label
                      className={`flex items-start gap-2.5 rounded-lg px-1 py-1.5 text-sm leading-relaxed text-foreground/80 transition-colors has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-teal-ink cursor-pointer hover:bg-surface/70 ${isGroup ? 'font-medium' : 'font-normal'} ${isMuted ? 'opacity-45' : ''}`}
                    >
                      <input
                        type="checkbox"
                        checked={isDone}
                        ref={(element) => {
                          if (element) element.indeterminate = state === 'partial';
                        }}
                        onChange={() => handleDocumentChange(index)}
                        disabled={isPickOnly}
                        className="mt-1 h-4 w-4 shrink-0 cursor-pointer accent-teal-ink disabled:cursor-default"
                      />
                      <span className="min-w-0">
                        {shape.optional && !isRootApplied && (
                          <span className="mb-1 block">
                            <span className="inline-block rounded-full border border-teal-ink/25 bg-amber-soft/50 px-2 py-0.5 text-[11px] font-semibold uppercase tracking-wide text-emerald-ink">
                              {t('progress.documents.optional')}
                            </span>
                          </span>
                        )}
                        <span
                          className={
                            isDone ? 'text-foreground/50 line-through' : ''
                          }
                        >
                          {condition && (
                            <span className="font-semibold">{condition}</span>
                          )}
                          {rest}
                        </span>
                        {isGroup && shape.anyOf && (
                          <span className="ml-1.5 text-xs font-semibold text-teal-ink/80">
                            {t('progress.documents.anyOf')}
                          </span>
                        )}
                      </span>
                    </label>
                  </li>
                );
              })}
            </ul>
            {hiddenSituationCount > 0 && (
              <p className="mt-2 text-xs text-foreground/65">
                {t('progress.documents.hiddenLine', {
                  count: hiddenSituationCount,
                })}{' '}
                <button
                  type="button"
                  onClick={() =>
                    setShownHiddenFor((current) => {
                      const next = new Set(current);
                      if (next.has(node.id)) next.delete(node.id);
                      else next.add(node.id);
                      return next;
                    })
                  }
                  className="cursor-pointer font-semibold text-teal-ink underline-offset-2 hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-ink"
                >
                  {areHiddenShown
                    ? t('progress.documents.hiddenHide')
                    : t('progress.documents.hiddenShow')}
                </button>
              </p>
            )}
          </div>
        )}

        {node.extraSections && node.extraSections.length > 0 && (
          <div className="mt-5 space-y-4 border-t border-teal-ink/10 pt-4">
            {node.extraSections.map((section) => (
              <div key={section.title}>
                <h3 className="text-xs font-semibold uppercase tracking-wide text-teal-ink/70">
                  {section.title}
                </h3>
                <p className="mt-1.5 text-sm font-normal leading-relaxed text-foreground/75">
                  {section.content}
                </p>
              </div>
            ))}
          </div>
        )}

        {node.intentExamples && node.intentExamples.length > 0 && (
          <div className="mt-5 border-t border-teal-ink/10 pt-4">
            <h3 className="mb-3 text-xs font-semibold uppercase tracking-wide text-teal-ink/70">
              {t('map.details.questions')}
            </h3>
            <ul className="space-y-2">
              {node.intentExamples.map((example) => (
                <li
                  key={example}
                  className="rounded-xl border border-teal-ink/10 bg-background-soft/80 px-3.5 py-2.5 text-sm font-normal leading-snug text-foreground/80"
                >
                  „{example}“
                </li>
              ))}
            </ul>
          </div>
        )}

        {fetchedAtLabel && (
          <p className="mt-5 border-t border-teal-ink/10 py-6 text-xs font-medium text-foreground/55">
            {t('map.details.dataAsOf', { date: fetchedAtLabel })}
          </p>
        )}
      </div>

      {/* ───────────── Footer actions ───────────── */}
      <footer className="sticky bottom-0 z-10 relative mt-auto shrink-0 overflow-hidden rounded-b-3xl bg-surface/95 before:absolute before:inset-x-5 before:top-0 sm:before:inset-x-6 before:h-px before:bg-teal-ink/10 before:content-[''] px-5 pt-3.5 pb-[max(0.875rem,env(safe-area-inset-bottom))] backdrop-blur-md sm:px-6 sm:pb-3.5">
        <div className="flex flex-wrap items-center gap-2">
          {status === 'pending' && (
            <>
              <button
                type="button"
                onClick={() => onChangeStepStatus(node.id, 'in_progress')}
                className="inline-flex min-h-10 flex-1 cursor-pointer items-center justify-center gap-2 rounded-full border border-teal-ink/20 bg-teal-ink px-4 py-2 text-xs font-semibold text-surface shadow-[0_2px_10px_color-mix(in_srgb,var(--teal-ink)_25%,transparent)] transition-all duration-150 hover:bg-emerald-ink focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-ink sm:text-sm"
              >
                <Play size={14} {...ICON_STROKE} aria-hidden="true" />
                <span>{t('map.details.startWorking')}</span>
              </button>
              <button
                type="button"
                onClick={() => onChangeStepStatus(node.id, 'completed')}
                className="inline-flex min-h-10 flex-1 cursor-pointer items-center justify-center gap-2 rounded-full border border-teal-ink/20 bg-background/25 px-4 py-2 text-xs font-semibold text-emerald-ink transition-colors duration-150 hover:bg-background/40 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-ink sm:text-sm"
              >
                <Check size={14} {...ICON_STROKE} aria-hidden="true" />
                <span>{t('map.details.markCompleted')}</span>
              </button>
            </>
          )}

          {status === 'in_progress' && (
            <>
              <button
                type="button"
                onClick={() => onChangeStepStatus(node.id, 'completed')}
                className="inline-flex min-h-10 flex-1 cursor-pointer items-center justify-center gap-2 rounded-full border border-teal-ink/20 bg-teal-ink px-4 py-2 text-xs font-semibold text-surface shadow-[0_2px_10px_color-mix(in_srgb,var(--teal-ink)_25%,transparent)] transition-all duration-150 hover:bg-emerald-ink focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-ink sm:text-sm"
              >
                <Check size={14} {...ICON_STROKE} aria-hidden="true" />
                <span>{t('map.details.markCompleted')}</span>
              </button>
              {!isMobile && trainerButton}
            </>
          )}

          {status === 'completed' && (
            <>
              <button
                type="button"
                onClick={() => onChangeStepStatus(node.id, 'in_progress')}
                className="inline-flex min-h-10 flex-1 cursor-pointer items-center justify-center gap-2 rounded-full border border-teal-ink/20 bg-background/25 px-4 py-2 text-xs font-semibold text-emerald-ink transition-colors duration-150 hover:bg-background/40 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-ink sm:text-sm"
              >
                <Play size={14} {...ICON_STROKE} aria-hidden="true" />
                <span>{t('map.details.moveToInProgress')}</span>
              </button>
              {!isMobile && trainerButton}
            </>
          )}

        </div>
          {/* On desktop this button lives in the left panel; here only on mobile. */}
          {isMobile && (
            <div className="-mx-5 -mb-3.5 mt-3.5 flex items-center gap-3 border-t border-teal-ink/10 bg-background-soft/60 px-5 py-3 sm:-mx-6 sm:px-6">
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-teal-ink/10 text-teal-ink">
                <Sparkles size={19} {...ICON_STROKE} aria-hidden="true" />
              </span>
              <div className="min-w-0 flex-1">
                <p className="text-sm font-semibold leading-snug text-emerald-ink">
                  {t('trainer.cta.title')}
                </p>
                <p className="mt-0.5 text-[13px] leading-snug text-foreground/70">
                  {t('trainer.cta.text')}
                </p>
              </div>
              <button
                type="button"
                onClick={onOpenTrainer}
                className="inline-flex min-h-10 w-[clamp(7.5rem,34%,12rem)] shrink-0 cursor-pointer items-center justify-center gap-2 rounded-full border border-teal-ink/20 bg-teal-ink px-4 py-2 text-sm font-semibold text-surface transition-colors duration-150 hover:bg-emerald-ink focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-ink"
              >
                {t('trainer.cta.button')}
                <ArrowRight size={16} {...ICON_STROKE} aria-hidden="true" />
              </button>
            </div>
          )}
      </footer>
        </>
      )}
    </>
  );

  if (isMobile) {
    return (
      <motion.div
        key="mobile-progress-details-backdrop"
        className="fixed inset-0 z-50 flex items-end justify-center overflow-hidden md:hidden"
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{
          opacity: 0,
          pointerEvents: 'none',
          transition: {
            duration: prefersReducedMotion ? 0 : 0.18,
            ease: PANEL_EASE,
          },
        }}
        transition={{
          duration: prefersReducedMotion ? 0 : 0.18,
          ease: PANEL_EASE,
        }}
      >
        <button
          type="button"
          aria-label={t('progress.details.close')}
          onClick={onClose}
          className="absolute inset-0 cursor-pointer bg-emerald-ink/20 backdrop-blur-[3px]"
        />

        <motion.section
          key={node.id}
          role="dialog"
          aria-modal="true"
          aria-labelledby="progress-details-title"
          drag="y"
          dragControls={dragControls}
          dragListener={false}
          dragConstraints={{ top: 0 }}
          dragElastic={{ top: 0.08, bottom: 0 }}
          dragMomentum={false}
          dragSnapToOrigin
          onDragEnd={(_event, info) => {
            const shouldClose =
              info.offset.y > MOBILE_SWIPE_CLOSE_OFFSET ||
              (info.velocity.y > MOBILE_SWIPE_CLOSE_VELOCITY &&
                info.offset.y > MOBILE_SWIPE_VELOCITY_MIN_OFFSET);
            if (shouldClose) {
              onClose();
            }
          }}
          initial={prefersReducedMotion ? false : { y: '100%' }}
          animate={{ y: 0 }}
          exit={prefersReducedMotion ? undefined : { y: '100%' }}
          transition={
            prefersReducedMotion
              ? { duration: 0 }
              : { type: 'spring', stiffness: 360, damping: 34 }
          }
          style={{
            backfaceVisibility: 'hidden',
            WebkitFontSmoothing: 'antialiased',
          }}
          className="relative z-10 flex max-h-[90dvh] w-full flex-col overflow-hidden rounded-t-3xl border-x border-t border-teal-ink/15 bg-surface text-foreground shadow-[0_-8px_32px_color-mix(in_srgb,var(--shadow-ink)_12%,transparent)]"
        >
          {cardInner}
        </motion.section>
      </motion.div>
    );
  }

  return (
    <motion.section
      key={node.id}
      aria-labelledby="progress-details-title"
      initial={prefersReducedMotion ? false : { opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={
        prefersReducedMotion
          ? undefined
          : { opacity: 0, transition: { duration: 0.16 } }
      }
      transition={{ duration: prefersReducedMotion ? 0 : 0.24, ease: PANEL_EASE }}
      className="flex h-full flex-col overflow-x-clip rounded-3xl border border-teal-ink/15 bg-surface shadow-[0_1px_2px_color-mix(in_srgb,var(--shadow-ink)_4%,transparent),0_12px_32px_-12px_color-mix(in_srgb,var(--shadow-ink)_8%,transparent)]"
    >
      {cardInner}
    </motion.section>
  );
}
