'use client';

import { motion, useReducedMotion } from 'framer-motion';
import { Minus, Plus, RotateCcw, type LucideIcon } from 'lucide-react';
import { useEffect, useMemo, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import {
  TransformComponent,
  TransformWrapper,
  type ReactZoomPanPinchRef,
} from 'react-zoom-pan-pinch';
import type {
  ServiceCategory,
  ServiceSubcategory,
} from '../service-navigator/serviceData';
import {
  getServiceStatus,
  ICON_SIZE,
  ICON_STROKE,
  SERVICE_STATUS_STYLES,
} from '../service-navigator/servicePresentation';
import {
  getTreeNodeMotionProps,
  ServiceTreeEdges,
} from '../service-navigator/ServiceTreeEdges';
import type { ServiceTreeLayout } from '../service-navigator/treeLayout';
import {
  getLeafCenter,
  getPanTransformForNodeInView,
  TREE_CARD_HEIGHT,
  TREE_LEVEL_GAP,
  TREE_TOP_PADDING,
} from '../service-navigator/treeLayout';

import { getDescriptionClamp } from '../service-navigator/treeCardText';

const CARD_WIDTH = 276;
const COLUMN_WIDTH = 304;
const FIT_MIN_SCALE = 0.35;
const FIT_MAX_SCALE = 0.9;
const MIN_SCALE = 0.3;
const MAX_SCALE = 1.4;

export interface ProgressServiceTreeProps {
  category: ServiceCategory | ServiceSubcategory;
  layout: ServiceTreeLayout;
  completedStepIds: ReadonlySet<string>;
  inProgressStepIds: ReadonlySet<string>;
  selectedNodeId?: string | null;
  onSelectNode: (nodeId: string) => void;
  /** The parent draws the backdrop (see TreeBackdrop), so the tree stays transparent. */
  externalBackdrop?: boolean;
  /** Shows a scenario instead of the category on the first card (title, icon, colour dot). */
  rootOverride?: {
    title: string;
    description: string;
    icon: LucideIcon;
    iconClass: string; // colour of the icon
    barClass: string; // colour of the progress bar
    progress: { done: number; total: number };
  };
}

/** Workbench surface (mint glow, dot grid, inner shadow). Can also be placed on a parent so the dots reach a header above the tree. */
export function TreeBackdrop() {
  return (
    <>
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 z-0"
        style={{
          backgroundImage:
            'radial-gradient(ellipse 68% 56% at 50% 28%, color-mix(in srgb, var(--mint-soft) 45%, transparent) 0%, transparent 72%)',
        }}
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 z-0"
        style={{
          backgroundImage:
            'radial-gradient(circle, color-mix(in srgb, var(--teal-ink) 16%, transparent) 1px, transparent 1.35px)',
          backgroundSize: '24px 24px',
          maskImage:
            'radial-gradient(ellipse 94% 92% at 50% 50%, var(--emerald-ink) 64%, transparent 100%)',
          WebkitMaskImage:
            'radial-gradient(ellipse 94% 92% at 50% 50%, var(--emerald-ink) 64%, transparent 100%)',
        }}
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 z-0 shadow-[inset_0_2px_12px_color-mix(in_srgb,var(--shadow-ink)_6%,transparent),inset_0_0_0_1px_color-mix(in_srgb,var(--teal-ink)_4%,transparent)]"
      />
    </>
  );
}

export function ProgressServiceTree({
  category,
  layout,
  completedStepIds,
  inProgressStepIds,
  selectedNodeId,
  onSelectNode,
  externalBackdrop = false,
  rootOverride,
}: ProgressServiceTreeProps) {
  const { t } = useTranslation();
  const prefersReducedMotion = useReducedMotion();
  const containerRef = useRef<HTMLDivElement>(null);
  const transformRef = useRef<ReactZoomPanPinchRef | null>(null);
  const pointerDownPosRef = useRef<{ x: number; y: number } | null>(null);
  const didPanRef = useRef(false);
  const prevViewportRef = useRef<{ width: number; height: number } | null>(null);
  const hasMeasuredViewportRef = useRef(false);
  const lastFittedCategoryIdRef = useRef<string | null>(null);
  const hasFittedMeasuredViewportRef = useRef(false);
  const followSelectedUntilRef = useRef(0);

  const [viewportSize, setViewportSize] = useState({ width: 640, height: 520 });
  const [hoveredNodeId, setHoveredNodeId] = useState<string | null>(null);
  const [isPanning, setIsPanning] = useState(false);

  const graphWidth = Math.max(COLUMN_WIDTH, layout.leafCount * COLUMN_WIDTH);
  const graphHeight =
    TREE_TOP_PADDING * 2 + layout.maxDepth * TREE_LEVEL_GAP + TREE_CARD_HEIGHT;
  const prevGraphWidthRef = useRef(graphWidth);
  const animMs = prefersReducedMotion ? 0 : 200;
  const viewContextRef = useRef({
    categoryId: category.id,
    selectedNodeId,
    layout,
    graphWidth,
  });

  useEffect(() => {
    viewContextRef.current = {
      categoryId: category.id,
      selectedNodeId,
      layout,
      graphWidth,
    };
  }, [category.id, selectedNodeId, layout, graphWidth]);

  useEffect(() => {
    const element = containerRef.current;
    if (!element) return;

    const updateSize = () => {
      const width = element.clientWidth;
      const height = element.clientHeight;
      if (width <= 0 || height <= 0) return;

      const prev = prevViewportRef.current;
      hasMeasuredViewportRef.current = true;

      if (!prev) {
        prevViewportRef.current = { width, height };
        setViewportSize((current) =>
          current.width === width && current.height === height
            ? current
            : { width, height },
        );
        return;
      }

      if (prev.width === width && prev.height === height) return;

      const dx = (width - prev.width) / 2;
      prevViewportRef.current = { width, height };

      const ref = transformRef.current;
      const ctx = viewContextRef.current;
      if (
        ref &&
        hasFittedMeasuredViewportRef.current &&
        lastFittedCategoryIdRef.current === ctx.categoryId
      ) {
        const { positionX, positionY, scale } = ref.state;
        let nextX = positionX + dx;
        let nextY = positionY;

        if (
          ctx.selectedNodeId &&
          performance.now() < followSelectedUntilRef.current
        ) {
          const adjusted = getPanTransformForNodeInView({
            nodeId: ctx.selectedNodeId,
            layout: ctx.layout,
            graphWidth: ctx.graphWidth,
            cardWidth: CARD_WIDTH,
            viewportWidth: width,
            viewportHeight: height,
            positionX: nextX,
            positionY: nextY,
            scale,
          });
          if (adjusted) {
            nextX = adjusted.x;
            nextY = adjusted.y;
          }
        }

        ref.setTransform(nextX, nextY, scale, 0);
      }

      setViewportSize({ width, height });
    };

    updateSize();

    if (typeof ResizeObserver === 'undefined') return;
    const observer = new ResizeObserver(updateSize);
    observer.observe(element);
    return () => observer.disconnect();
  }, []);

  const fittedTransform = useMemo(() => {
    const availWidth = Math.max(120, viewportSize.width - 48);
    const availHeight = Math.max(160, viewportSize.height - 64);
    const scale =
      Math.round(
        Math.max(
          FIT_MIN_SCALE,
          Math.min(
            FIT_MAX_SCALE,
            availWidth / graphWidth,
            availHeight / graphHeight,
          ),
        ) * 100,
      ) / 100;
    const x = (viewportSize.width - graphWidth * scale) / 2;
    const y = Math.round(Math.max(12, 52 - TREE_TOP_PADDING * scale));
    return { scale, x, y };
  }, [viewportSize.width, viewportSize.height, graphWidth, graphHeight]);

  const fitKey = category.id;
  const [zoomState, setZoomState] = useState<{ key: string; scale: number } | null>(
    null,
  );

  // Only reset pan/zoom when switching subcategories or completing initial DOM measurement.
  useEffect(() => {
    const categoryChanged = lastFittedCategoryIdRef.current !== category.id;
    const matchesMeasuredViewport =
      hasMeasuredViewportRef.current &&
      prevViewportRef.current?.width === viewportSize.width &&
      prevViewportRef.current?.height === viewportSize.height;
    const needsInitialMeasuredFit =
      matchesMeasuredViewport && !hasFittedMeasuredViewportRef.current;

    if (categoryChanged || needsInitialMeasuredFit) {
      lastFittedCategoryIdRef.current = category.id;
      hasFittedMeasuredViewportRef.current = matchesMeasuredViewport;
      prevGraphWidthRef.current = graphWidth;
      transformRef.current?.setTransform(
        fittedTransform.x,
        fittedTransform.y,
        fittedTransform.scale,
        0,
      );
      return;
    }

    if (prevGraphWidthRef.current !== graphWidth) {
      const ref = transformRef.current;
      if (ref) {
        const { positionX, positionY, scale } = ref.state;
        const deltaGraphX =
          ((graphWidth - prevGraphWidthRef.current) * scale) / 2;
        ref.setTransform(positionX - deltaGraphX, positionY, scale, 0);
      }
      prevGraphWidthRef.current = graphWidth;
    }
  }, [
    category.id,
    graphWidth,
    viewportSize.width,
    viewportSize.height,
    fittedTransform.x,
    fittedTransform.y,
    fittedTransform.scale,
  ]);

  // Gently pan the selected card into view if it falls outside the visible canvas.
  useEffect(() => {
    if (!selectedNodeId) return;
    followSelectedUntilRef.current = performance.now() + 650;

    const frameId = requestAnimationFrame(() => {
      const ref = transformRef.current;
      const element = containerRef.current;
      if (!ref || !element) return;
      const { positionX, positionY, scale } = ref.state;
      const adjusted = getPanTransformForNodeInView({
        nodeId: selectedNodeId,
        layout,
        graphWidth,
        cardWidth: CARD_WIDTH,
        viewportWidth: element.clientWidth,
        viewportHeight: element.clientHeight,
        positionX,
        positionY,
        scale,
      });
      if (adjusted) {
        ref.setTransform(adjusted.x, adjusted.y, scale, animMs);
      }
    });

    return () => cancelAnimationFrame(frameId);
  }, [selectedNodeId, layout, graphWidth, animMs]);

  const currentScale =
    zoomState?.key === fitKey ? zoomState.scale : fittedTransform.scale;
  const zoomPercent = Math.round(currentScale * 100);
  const activeNodeId = hoveredNodeId ?? selectedNodeId ?? null;
  const isDenseTree = layout.leafCount > 6;

  const allServiceNodes = useMemo(
    () =>
      'nodes' in category
        ? category.nodes.filter((item) => item.kind === 'service')
        : layout.nodes
            .map((item) => item.node)
            .filter((item) => item.kind === 'service'),
    [category, layout.nodes],
  );

  const rootStatus = useMemo(
    () =>
      allServiceNodes.length > 0 &&
      allServiceNodes.every((item) => completedStepIds.has(item.id))
        ? 'completed'
        : allServiceNodes.some(
              (item) =>
                completedStepIds.has(item.id) || inProgressStepIds.has(item.id),
            )
          ? 'in_progress'
          : 'pending',
    [allServiceNodes, completedStepIds, inProgressStepIds],
  );

  return (
    <div
      ref={containerRef}
      role="region"
      aria-label={t('map.tree.desktopTreeLabel', { title: category.title })}
      onPointerDownCapture={(event) => {
        pointerDownPosRef.current = { x: event.clientX, y: event.clientY };
        didPanRef.current = false;
      }}
      onPointerMoveCapture={(event) => {
        const start = pointerDownPosRef.current;
        if (!start) return;
        const dx = event.clientX - start.x;
        const dy = event.clientY - start.y;
        if (Math.hypot(dx, dy) > 6) {
          didPanRef.current = true;
        }
      }}
      className={`relative h-full w-full overflow-hidden ${
        externalBackdrop ? '' : 'bg-[color-mix(in_srgb,var(--background-soft)_72%,var(--surface))]'
      } ${
        isPanning ? 'cursor-grabbing select-none' : 'cursor-grab'
      }`}
    >
      {!externalBackdrop && <TreeBackdrop />}

      <TransformWrapper
        ref={transformRef}
        key={category.id}
        initialScale={fittedTransform.scale}
        initialPositionX={fittedTransform.x}
        initialPositionY={fittedTransform.y}
        minScale={MIN_SCALE}
        maxScale={MAX_SCALE}
        centerOnInit={false}
        limitToBounds={false}
        panning={{ velocityDisabled: true }}
        wheel={{ step: 0.0012 }}
        doubleClick={{ disabled: true }}
        onInit={(ref) => {
          ref.setTransform(
            fittedTransform.x,
            fittedTransform.y,
            fittedTransform.scale,
            0,
          );
        }}
        onPanningStart={() => {
          followSelectedUntilRef.current = 0;
          setIsPanning(true);
        }}
        onPanningStop={() => setIsPanning(false)}
        onTransform={(_, state) => {
          setZoomState((prev) =>
            prev?.key === fitKey && Math.abs(prev.scale - state.scale) < 0.001
              ? prev
              : { key: fitKey, scale: state.scale },
          );
        }}
      >
        {({ zoomIn, zoomOut, setTransform }) => (
          <>
            <div className="pointer-events-none absolute right-3 top-3 z-25">
              <div
                role="group"
                aria-label={t('map.tree.treeZoomControls')}
                className="pointer-events-auto flex h-9 items-center gap-0.5 rounded-full border border-teal-ink/15 bg-surface/90 p-1 text-emerald-ink shadow-[0_2px_10px_color-mix(in_srgb,var(--shadow-ink)_8%,transparent)] backdrop-blur-md"
              >
                <button
                  type="button"
                  onClick={() => zoomOut(0.15, animMs)}
                  disabled={currentScale <= MIN_SCALE + 0.01}
                  aria-label={t('map.tree.zoomOut')}
                  title={t('map.tree.zoomOutTitle')}
                  className="flex h-7 w-7 cursor-pointer items-center justify-center rounded-full text-teal-ink transition-colors duration-150 hover:bg-background-soft hover:text-emerald-ink disabled:cursor-not-allowed disabled:opacity-35 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-ink"
                >
                  <Minus size={15} {...ICON_STROKE} aria-hidden="true" />
                </button>
                <button
                  type="button"
                  onClick={() =>
                    setTransform(
                      (viewportSize.width - graphWidth) / 2,
                      Math.round(Math.max(12, 52 - TREE_TOP_PADDING)),
                      1,
                      animMs,
                    )
                  }
                  aria-label={t('map.tree.resetZoomFrom', {
                    percent: zoomPercent,
                  })}
                  title={t('map.tree.resetZoomTitle')}
                  className="flex h-7 min-w-11.5 cursor-pointer items-center justify-center rounded-full px-1.5 text-xs font-semibold tabular-nums text-emerald-ink transition-colors duration-150 hover:bg-background-soft focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-ink"
                >
                  {zoomPercent}%
                </button>
                <button
                  type="button"
                  onClick={() => zoomIn(0.15, animMs)}
                  disabled={currentScale >= MAX_SCALE - 0.01}
                  aria-label={t('map.tree.zoomIn')}
                  title={t('map.tree.zoomInTitle')}
                  className="flex h-7 w-7 cursor-pointer items-center justify-center rounded-full text-teal-ink transition-colors duration-150 hover:bg-background-soft hover:text-emerald-ink disabled:cursor-not-allowed disabled:opacity-35 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-ink"
                >
                  <Plus size={15} {...ICON_STROKE} aria-hidden="true" />
                </button>
                <span
                  className="mx-0.5 h-4 w-px bg-teal-ink/15"
                  aria-hidden="true"
                />
                <button
                  type="button"
                  onClick={() =>
                    setTransform(
                      fittedTransform.x,
                      fittedTransform.y,
                      fittedTransform.scale,
                      animMs,
                    )
                  }
                  aria-label={t('map.tree.fitAria')}
                  title={t('map.tree.fitTitle')}
                  className="flex h-7 cursor-pointer items-center gap-1 rounded-full px-2 text-xs font-semibold text-teal-ink transition-colors duration-150 hover:bg-background-soft hover:text-emerald-ink focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-ink"
                >
                  <RotateCcw size={13} {...ICON_STROKE} aria-hidden="true" />
                  <span>{t('map.tree.fit')}</span>
                </button>
              </div>
            </div>

            <TransformComponent
              wrapperClass="relative z-10"
              wrapperStyle={{ width: '100%', height: '100%' }}
              contentStyle={{ width: graphWidth, height: graphHeight }}
            >
              <div
                className="relative"
                style={{ width: graphWidth, height: graphHeight }}
              >
                <ServiceTreeEdges
                  nodes={layout.nodes}
                  leafCount={layout.leafCount}
                  graphHeight={graphHeight}
                  width={graphWidth}
                  completedStepIds={completedStepIds}
                  inProgressStepIds={inProgressStepIds}
                  activeNodeId={activeNodeId}
                  levelGap={TREE_LEVEL_GAP}
                  nodeBottomOffset={TREE_CARD_HEIGHT}
                  strokeWidth={1.5}
                  dashPattern="4 6"
                  cornerRadius={14}
                  className="z-20"
                  prefersReducedMotion={prefersReducedMotion}
                />

                {layout.nodes.map((positionedNode) => {
                  const { node, depth } = positionedNode;
                  const isRoot = depth === 0;
                  const isSelected = selectedNodeId === node.id;
                  const status = isRoot
                    ? rootStatus
                    : getServiceStatus(node, completedStepIds, inProgressStepIds);
                  const centerX =
                    getLeafCenter(positionedNode, layout.leafCount) * graphWidth;
                  const statusStyle = SERVICE_STATUS_STYLES[status];
                  const rootOverrideHere = isRoot ? rootOverride : undefined;
                  const Icon = rootOverrideHere?.icon ?? node.icon;
                  const cardTitle = rootOverrideHere?.title ?? node.title;
                  const cardDescription =
                    rootOverrideHere?.description ?? node.description;

                  return (
                    <motion.div
                      key={node.id}
                      {...getTreeNodeMotionProps(depth, prefersReducedMotion)}
                      className="absolute z-10"
                      style={{
                        left: Math.round(centerX - CARD_WIDTH / 2),
                        top: TREE_TOP_PADDING + depth * TREE_LEVEL_GAP,
                        width: CARD_WIDTH,
                        height: TREE_CARD_HEIGHT,
                      }}
                    >
                      <button
                        type="button"
                        title={cardTitle}
                        onClick={() => {
                          if (didPanRef.current) {
                            didPanRef.current = false;
                            return;
                          }
                          onSelectNode(node.id);
                        }}
                        onMouseEnter={() => setHoveredNodeId(node.id)}
                        onMouseLeave={() =>
                          setHoveredNodeId((current) =>
                            current === node.id ? null : current,
                          )
                        }
                        onFocus={() => setHoveredNodeId(node.id)}
                        onBlur={() =>
                          setHoveredNodeId((current) =>
                            current === node.id ? null : current,
                          )
                        }
                        aria-pressed={isSelected}
                        aria-label={t('map.tree.viewService', {
                          title: cardTitle,
                          status: t(statusStyle.labelKey),
                        })}
                        className={`group relative flex h-full w-full cursor-pointer flex-col rounded-2xl border text-left transition-all duration-200 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-ink ${statusStyle.card} ${
                          isSelected
                            ? 'border-[var(--edge-active)]! ring-2 ring-[var(--edge-active)] ring-offset-2 ring-offset-surface'
                            : ''
                        } ${isDenseTree ? 'p-3' : 'p-4'}`}
                      >
                        <span
                          className={`flex min-w-0 items-start ${
                            isDenseTree ? 'gap-2.5' : 'gap-3'
                          }`}
                        >
                          <span
                            className={`shrink-0 items-center justify-center rounded-xl border ${statusStyle.cardIcon} ${
                              rootOverrideHere?.iconClass ?? ''
                            } ${
                              isDenseTree ? 'hidden h-8 w-8 xl:flex' : 'flex h-9 w-9'
                            }`}
                          >
                            <Icon
                              size={isDenseTree ? ICON_SIZE.sm : ICON_SIZE.md}
                              {...ICON_STROKE}
                              aria-hidden="true"
                            />
                          </span>
                          <span className="min-w-0 flex-1">
                            {isRoot && !rootOverrideHere && (
                              <span
                                className={`mb-0.5 block text-[11px] font-semibold tracking-[0.04em] ${
                                  status === 'completed'
                                    ? 'text-surface/75'
                                    : 'text-teal-ink/70'
                                }`}
                              >
                                {t('map.tree.start')}
                              </span>
                            )}
                            <span
                              className={`line-clamp-3 break-words font-semibold tracking-[-0.01em] ${statusStyle.cardTitle} ${
                                isDenseTree
                                  ? 'text-[13px] leading-snug'
                                  : 'text-[14.5px] leading-snug'
                              }`}
                            >
                              {cardTitle}
                            </span>
                          </span>
                        </span>

                        <span
                          className={`mt-1.5 font-normal leading-relaxed ${
                            getDescriptionClamp(cardTitle, isDenseTree, isRoot)
                          } ${statusStyle.cardDescription} ${
                            isDenseTree ? 'text-xs' : 'text-[12.5px]'
                          }`}
                        >
                          {cardDescription}
                        </span>

                        {rootOverrideHere ? (
                          <span className="mt-auto block w-full pt-2">
                            <span
                              className={`mb-1 block text-[11px] font-semibold ${statusStyle.cardDescription}`}
                            >
                              {t('progress.flowProgress', {
                                done: rootOverrideHere.progress.done,
                                total: rootOverrideHere.progress.total,
                              })}
                            </span>
                            <span
                              role="progressbar"
                              aria-valuemin={0}
                              aria-valuemax={rootOverrideHere.progress.total}
                              aria-valuenow={rootOverrideHere.progress.done}
                              className="block h-1.5 w-full overflow-hidden rounded-full bg-foreground/15"
                            >
                              <span
                                className={`block h-full rounded-full ${rootOverrideHere.barClass}`}
                                style={{
                                  width: `${
                                    rootOverrideHere.progress.total > 0
                                      ? Math.round(
                                          (rootOverrideHere.progress.done /
                                            rootOverrideHere.progress.total) *
                                            100,
                                        )
                                      : 0
                                  }%`,
                                }}
                              />
                            </span>
                          </span>
                        ) : (
                        <span className="mt-auto flex items-center justify-between gap-2 pt-2">
                          <span
                            className={`inline-flex items-center gap-1.5 whitespace-nowrap rounded-full border px-2.5 py-0.5 text-[11px] font-semibold ${
                              status === 'completed'
                                ? 'uppercase tracking-[0.06em]'
                                : ''
                            } ${statusStyle.chip}`}
                          >
                            {status === 'completed' ? (
                              <span
                                aria-hidden="true"
                                className="h-1.5 w-1.5 rounded-full bg-emerald-ink"
                              />
                            ) : status === 'in_progress' ? (
                              <span
                                aria-hidden="true"
                                className={`h-1.5 w-1.5 rounded-full bg-teal-ink ${
                                  prefersReducedMotion ? '' : 'animate-pulse'
                                }`}
                              />
                            ) : (
                              <span
                                aria-hidden="true"
                                className={`h-1.5 w-1.5 rounded-full ${statusStyle.dot}`}
                              />
                            )}
                            {t(statusStyle.labelKey)}
                          </span>
                        </span>
                        )}
                      </button>
                    </motion.div>
                  );
                })}
              </div>
            </TransformComponent>
          </>
        )}
      </TransformWrapper>
    </div>
  );
}
