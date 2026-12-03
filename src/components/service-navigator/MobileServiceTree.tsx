'use client';

import { motion, useReducedMotion } from 'framer-motion';
import {
  AlertTriangle,
  Check,
  ChevronRight,
  GitBranch,
  ListTree,
  Minus,
  Plus,
  RotateCcw,
} from 'lucide-react';
import { useEffect, useMemo, useRef, useState } from 'react';
import {
  TransformComponent,
  TransformWrapper,
  type ReactZoomPanPinchRef,
} from 'react-zoom-pan-pinch';
import type { ServiceCategory, ServiceSubcategory } from './serviceData';
import {
  getServiceStatus,
  getShortServiceTitle,
  ICON_BOX_PRIMARY,
  ICON_STROKE_WIDTH,
  SERVICE_STATUS_STYLES,
} from './servicePresentation';
import { getTreeNodeMotionProps, ServiceTreeEdges } from './ServiceTreeEdges';
import type { PositionedServiceNode, ServiceTreeLayout } from './treeLayout';
import { getLeafCenter, TREE_TOP_PADDING } from './treeLayout';

const MOBILE_LEVEL_GAP = 164;
const MOBILE_NODE_SIZE = 72;
const MOBILE_BUTTON_SIZE = 64;
const MOBILE_COLUMN_WIDTH = 122;
const MOBILE_BOTTOM_PADDING = 56;

interface MobileServiceTreeProps {
  category: ServiceCategory | ServiceSubcategory;
  layout: ServiceTreeLayout;
  completedStepIds: ReadonlySet<string>;
  onSelectNode: (nodeId: string) => void;
}

function getOrderedNodes(nodes: PositionedServiceNode[]): PositionedServiceNode[] {
  const childrenByParent = new Map<string, PositionedServiceNode[]>();
  const roots: PositionedServiceNode[] = [];

  for (const item of nodes) {
    if (!item.node.parentId) {
      roots.push(item);
    } else {
      const list = childrenByParent.get(item.node.parentId) ?? [];
      list.push(item);
      childrenByParent.set(item.node.parentId, list);
    }
  }

  const ordered: PositionedServiceNode[] = [];
  const visit = (item: PositionedServiceNode) => {
    ordered.push(item);
    const children = childrenByParent.get(item.node.id) ?? [];
    for (const child of children) {
      visit(child);
    }
  };

  for (const root of roots) {
    visit(root);
  }

  return ordered.length === nodes.length ? ordered : nodes;
}

export function MobileServiceTree({
  category,
  layout,
  completedStepIds,
  onSelectNode,
}: MobileServiceTreeProps) {
  const prefersReducedMotion = useReducedMotion();
  const containerRef = useRef<HTMLDivElement>(null);
  const transformRef = useRef<ReactZoomPanPinchRef | null>(null);
  const [viewMode, setViewMode] = useState<'list' | 'map'>('list');
  const [viewportSize, setViewportSize] = useState({ width: 360, height: 440 });

  const orderedNodes = useMemo(() => getOrderedNodes(layout.nodes), [layout.nodes]);
  const serviceNodes = useMemo(
    () => orderedNodes.filter((item) => item.node.kind === 'service'),
    [orderedNodes],
  );
  const completedCount = useMemo(
    () =>
      serviceNodes.filter(
        (item) => getServiceStatus(item.node, completedStepIds) === 'completed',
      ).length,
    [serviceNodes, completedStepIds],
  );

  const graphWidth = Math.max(320, layout.leafCount * MOBILE_COLUMN_WIDTH);
  const graphHeight =
    TREE_TOP_PADDING +
    layout.maxDepth * MOBILE_LEVEL_GAP +
    MOBILE_NODE_SIZE +
    MOBILE_BOTTOM_PADDING;

  useEffect(() => {
    if (viewMode !== 'map') return;
    const element = containerRef.current;
    if (!element) return;

    const updateSize = () => {
      const rect = element.getBoundingClientRect();
      if (rect.width > 0 && rect.height > 0) {
        setViewportSize({ width: rect.width, height: rect.height });
      }
    };

    updateSize();

    if (typeof ResizeObserver === 'undefined') return;
    const observer = new ResizeObserver(updateSize);
    observer.observe(element);
    return () => observer.disconnect();
  }, [viewMode]);

  const fittedTransform = useMemo(() => {
    const padding = 20;
    const scaleX = (viewportSize.width - padding) / graphWidth;
    const scaleY = (viewportSize.height - padding) / graphHeight;
    const scale = Math.max(0.22, Math.min(1, scaleX, scaleY));
    const x = (viewportSize.width - graphWidth * scale) / 2;
    const y = Math.max(8, (viewportSize.height - graphHeight * scale) / 2);
    return { scale, x, y };
  }, [viewportSize.width, viewportSize.height, graphWidth, graphHeight]);

  useEffect(() => {
    if (viewMode !== 'map') return;
    transformRef.current?.setTransform(
      fittedTransform.x,
      fittedTransform.y,
      fittedTransform.scale,
      0,
    );
  }, [
    viewMode,
    category.id,
    fittedTransform.x,
    fittedTransform.y,
    fittedTransform.scale,
  ]);

  const handleReset = () => {
    transformRef.current?.setTransform(
      fittedTransform.x,
      fittedTransform.y,
      fittedTransform.scale,
      200,
    );
  };

  return (
    <div className="flex flex-col gap-3.5">
      <div className="flex items-center justify-between gap-3">
        <div className="inline-flex items-center gap-2 rounded-full border border-foreground/10 bg-surface px-3 py-1.5 text-xs font-semibold text-emerald-ink">
          <span className="h-2 w-2 rounded-full bg-teal-ink" aria-hidden="true" />
          <span>
            {completedCount} / {serviceNodes.length} done
          </span>
        </div>

        <div
          role="group"
          aria-label="Service pathway view mode"
          className="inline-flex items-center gap-1 rounded-2xl border border-foreground/10 bg-foreground/6 p-1"
        >
          <button
            type="button"
            onClick={() => setViewMode('list')}
            aria-pressed={viewMode === 'list'}
            className={`inline-flex min-h-[36px] items-center gap-1.5 rounded-xl px-3 text-xs font-semibold transition-all focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-ink ${
              viewMode === 'list'
                ? 'bg-surface text-emerald-ink shadow-[0_2px_8px_-3px_color-mix(in_srgb,var(--foreground)_18%,transparent)]'
                : 'text-foreground/65 hover:text-emerald-ink'
            }`}
          >
            <ListTree
              className="h-4 w-4"
              strokeWidth={ICON_STROKE_WIDTH}
              aria-hidden="true"
            />
            Steps
          </button>
          <button
            type="button"
            onClick={() => setViewMode('map')}
            aria-pressed={viewMode === 'map'}
            className={`inline-flex min-h-[36px] items-center gap-1.5 rounded-xl px-3 text-xs font-semibold transition-all focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-ink ${
              viewMode === 'map'
                ? 'bg-surface text-emerald-ink shadow-[0_2px_8px_-3px_color-mix(in_srgb,var(--foreground)_18%,transparent)]'
                : 'text-foreground/65 hover:text-emerald-ink'
            }`}
          >
            <GitBranch
              className="h-4 w-4"
              strokeWidth={ICON_STROKE_WIDTH}
              aria-hidden="true"
            />
            Map
          </button>
        </div>
      </div>

      {viewMode === 'list' ? (
        <div
          role="region"
          aria-label={`${category.title} steps list`}
          className="flex flex-col gap-2.5"
        >
          {orderedNodes.map((positionedNode, index) => {
            const { node, depth } = positionedNode;
            const status = getServiceStatus(node, completedStepIds);
            const statusStyle = SERVICE_STATUS_STYLES[status];
            const Icon = node.icon;
            const isNested = depth >= 2;
            const isOverview = node.kind !== 'service';

            return (
              <div
                key={node.id}
                className={`relative flex items-stretch ${isNested ? 'pl-5' : ''}`}
              >
                {isNested && (
                  <div
                    aria-hidden="true"
                    className="pointer-events-none absolute bottom-0 left-2 top-0 flex flex-col items-center"
                  >
                    <span
                      className={`h-8 w-0.5 rounded-full ${statusStyle.spine}`}
                    />
                    <span className="h-3 w-3 rounded-bl-lg border-b-2 border-l-2 border-foreground/20" />
                  </div>
                )}
                <button
                  type="button"
                  onClick={() => onSelectNode(node.id)}
                  aria-label={`View ${node.title}. Status: ${statusStyle.label}`}
                  className={`group flex min-h-[80px] w-full items-center gap-3.5 rounded-2xl border p-3.5 text-left transition-all duration-150 active:scale-[0.985] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-ink ${
                    isOverview
                      ? 'border-foreground/12 bg-cream text-emerald-ink shadow-[0_2px_10px_-6px_color-mix(in_srgb,var(--foreground)_12%,transparent)]'
                      : statusStyle.mobileCard
                  }`}
                >
                  <span
                    className={`${ICON_BOX_PRIMARY} ${
                      isOverview
                        ? 'border-teal-ink/15 bg-surface text-teal-ink'
                        : statusStyle.mobileIcon
                    }`}
                  >
                    <Icon
                      className="h-5 w-5"
                      strokeWidth={ICON_STROKE_WIDTH}
                      aria-hidden="true"
                    />
                  </span>

                  <span className="min-w-0 flex-1">
                    <span className="flex items-center gap-2">
                      {isOverview ? (
                        <span className="inline-flex items-center rounded-full border border-foreground/12 bg-surface px-2.5 py-0.5 text-[11px] font-semibold text-teal-ink">
                          Overview
                        </span>
                      ) : (
                        <span
                          className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${statusStyle.mobileBadge}`}
                        >
                          {status === 'completed' && (
                            <Check
                              className="h-3 w-3"
                              strokeWidth={ICON_STROKE_WIDTH}
                              aria-hidden="true"
                            />
                          )}
                          {status === 'attention_required' && (
                            <AlertTriangle
                              className="h-3 w-3"
                              strokeWidth={ICON_STROKE_WIDTH}
                              aria-hidden="true"
                            />
                          )}
                          {(status === 'in_progress' || status === 'pending') && (
                            <span
                              aria-hidden="true"
                              className={`h-1.5 w-1.5 rounded-full ${statusStyle.dot}`}
                            />
                          )}
                          {statusStyle.label}
                        </span>
                      )}
                      {!isOverview && (
                        <span
                          className={`text-[11px] font-medium ${
                            status === 'completed'
                              ? 'text-surface/75'
                              : 'text-foreground/45'
                          }`}
                        >
                          Step {index}
                        </span>
                      )}
                    </span>

                    <span
                      className={`mt-1.5 block text-[15px] font-bold leading-snug tracking-[-0.015em] ${
                        isOverview ? 'text-emerald-ink' : statusStyle.mobileTitle
                      }`}
                    >
                      {node.title}
                    </span>

                    <span
                      className={`mt-0.5 line-clamp-2 block text-xs font-normal leading-relaxed ${
                        isOverview
                          ? 'text-foreground/70'
                          : statusStyle.mobileDescription
                      }`}
                    >
                      {node.description}
                    </span>
                  </span>

                  <ChevronRight
                    className={`h-5 w-5 shrink-0 transition-transform duration-150 group-active:translate-x-0.5 ${
                      isOverview ? 'text-teal-ink' : statusStyle.cardChevron
                    }`}
                    strokeWidth={ICON_STROKE_WIDTH}
                    aria-hidden="true"
                  />
                </button>
              </div>
            );
          })}
        </div>
      ) : (
        <div
          ref={containerRef}
          role="region"
          aria-label={`${category.title} interactive service map`}
          className="relative h-[62dvh] min-h-[380px] max-h-[560px] w-full touch-none overflow-hidden rounded-2xl border border-foreground/12 bg-background-soft"
          style={{ touchAction: 'none' }}
        >
          <TransformWrapper
            ref={transformRef}
            key={category.id}
            initialScale={fittedTransform.scale}
            initialPositionX={fittedTransform.x}
            initialPositionY={fittedTransform.y}
            minScale={0.2}
            maxScale={2.2}
            centerOnInit={false}
            limitToBounds={false}
            panning={{ velocityDisabled: true }}
            pinch={{ step: 5 }}
            doubleClick={{ disabled: true }}
          >
            {({ zoomIn, zoomOut }) => (
              <>
                <TransformComponent
                  wrapperStyle={{ width: '100%', height: '100%', touchAction: 'none' }}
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
                      completedStepIds={completedStepIds}
                      levelGap={MOBILE_LEVEL_GAP}
                      nodeBottomOffset={MOBILE_BUTTON_SIZE}
                      strokeWidth={2.5}
                      dashPattern="5 7"
                      prefersReducedMotion={prefersReducedMotion}
                    />

                    {layout.nodes.map((positionedNode) => {
                      const { node, depth } = positionedNode;
                      const status = getServiceStatus(node, completedStepIds);
                      const statusStyle = SERVICE_STATUS_STYLES[status];
                      const centerX =
                        getLeafCenter(positionedNode, layout.leafCount) * 100;
                      const Icon = node.icon;

                      return (
                        <motion.div
                          key={node.id}
                          {...getTreeNodeMotionProps(depth, prefersReducedMotion)}
                          className="absolute z-10 flex w-[110px] -translate-x-1/2 flex-col items-center text-center"
                          style={{
                            left: `${centerX}%`,
                            top: TREE_TOP_PADDING + depth * MOBILE_LEVEL_GAP,
                          }}
                        >
                          {status === 'in_progress' && depth > 0 && (
                            <span className="absolute -top-7 left-1/2 -translate-x-1/2 whitespace-nowrap rounded-full border border-teal-ink/20 bg-mint px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-emerald-ink shadow-sm">
                              Next step
                            </span>
                          )}

                          <button
                            type="button"
                            onClick={() => onSelectNode(node.id)}
                            aria-label={`${node.title}. ${statusStyle.label}`}
                            aria-current={status === 'in_progress' ? 'step' : undefined}
                            className={`relative z-10 flex h-16 w-16 items-center justify-center rounded-2xl transition-transform duration-100 active:scale-95 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-teal-ink ${statusStyle.mapTile}`}
                          >
                            <Icon
                              className="h-6 w-6"
                              strokeWidth={ICON_STROKE_WIDTH}
                              aria-hidden="true"
                            />
                            {status === 'completed' && (
                              <span className="absolute -right-1.5 -top-1.5 flex h-6 w-6 items-center justify-center rounded-xl border border-teal-ink bg-peach text-emerald-ink shadow-xs">
                                <Check
                                  className="h-3.5 w-3.5"
                                  strokeWidth={ICON_STROKE_WIDTH}
                                  aria-hidden="true"
                                />
                              </span>
                            )}
                            {status === 'attention_required' && (
                              <span className="absolute -right-1.5 -top-1.5 flex h-6 w-6 items-center justify-center rounded-xl border border-foreground bg-amber-pill text-emerald-ink shadow-xs">
                                <AlertTriangle
                                  className="h-3.5 w-3.5"
                                  strokeWidth={ICON_STROKE_WIDTH}
                                  aria-hidden="true"
                                />
                              </span>
                            )}
                          </button>

                          <span className="mt-2.5 line-clamp-2 rounded-lg bg-background-soft/90 px-1.5 py-0.5 text-xs font-semibold leading-tight text-emerald-ink">
                            {getShortServiceTitle(node)}
                          </span>
                        </motion.div>
                      );
                    })}
                  </div>
                </TransformComponent>

                <div className="absolute bottom-3 right-3 z-20 flex items-center gap-1 rounded-2xl border border-foreground/12 bg-surface/95 p-1.5 shadow-[0_8px_20px_-8px_color-mix(in_srgb,var(--foreground)_20%,transparent)] backdrop-blur-sm">
                  <button
                    type="button"
                    onClick={() => zoomIn(0.35)}
                    aria-label="Zoom in"
                    className="flex h-10 w-10 items-center justify-center rounded-xl text-emerald-ink transition-colors hover:bg-background-soft active:bg-mint/30"
                  >
                    <Plus
                      className="h-4 w-4"
                      strokeWidth={ICON_STROKE_WIDTH}
                      aria-hidden="true"
                    />
                  </button>
                  <button
                    type="button"
                    onClick={() => zoomOut(0.35)}
                    aria-label="Zoom out"
                    className="flex h-10 w-10 items-center justify-center rounded-xl text-emerald-ink transition-colors hover:bg-background-soft active:bg-mint/30"
                  >
                    <Minus
                      className="h-4 w-4"
                      strokeWidth={ICON_STROKE_WIDTH}
                      aria-hidden="true"
                    />
                  </button>
                  <span className="h-5 w-px bg-foreground/12" aria-hidden="true" />
                  <button
                    type="button"
                    onClick={handleReset}
                    aria-label="Reset zoom"
                    className="flex h-10 items-center gap-1.5 rounded-xl px-3 text-xs font-semibold text-emerald-ink transition-colors hover:bg-background-soft active:bg-mint/30"
                  >
                    <RotateCcw
                      className="h-4 w-4"
                      strokeWidth={ICON_STROKE_WIDTH}
                      aria-hidden="true"
                    />
                    Reset
                  </button>
                </div>
              </>
            )}
          </TransformWrapper>
        </div>
      )}
    </div>
  );
}
