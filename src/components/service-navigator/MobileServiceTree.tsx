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
        <div className="inline-flex items-center gap-2 rounded-full border-[1.5px] border-teal-ink bg-surface px-3 py-1.5 text-[11px] font-extrabold uppercase tracking-[0.04em] text-teal-ink shadow-[2px_2px_0_var(--teal-ink)]">
          <span className="h-2 w-2 rounded-full bg-teal-ink" aria-hidden="true" />
          <span>
            {completedCount} / {serviceNodes.length} done
          </span>
        </div>

        <div
          role="group"
          aria-label="Service pathway view mode"
          className="inline-flex items-center gap-1 rounded-full border-2 border-teal-ink bg-surface p-1 shadow-[2px_2px_0_var(--teal-ink)]"
        >
          <button
            type="button"
            onClick={() => setViewMode('list')}
            aria-pressed={viewMode === 'list'}
            className={`inline-flex min-h-[34px] items-center gap-1.5 rounded-full px-3 text-[11px] uppercase tracking-[0.04em] transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-ink ${
              viewMode === 'list'
                ? 'border-[1.5px] border-teal-ink bg-acid-yellow font-extrabold text-teal-ink'
                : 'border-[1.5px] border-transparent font-bold text-teal-ink/75 hover:text-teal-ink'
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
            className={`inline-flex min-h-[34px] items-center gap-1.5 rounded-full px-3 text-[11px] uppercase tracking-[0.04em] transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-ink ${
              viewMode === 'map'
                ? 'border-[1.5px] border-teal-ink bg-acid-yellow font-extrabold text-teal-ink'
                : 'border-[1.5px] border-transparent font-bold text-teal-ink/75 hover:text-teal-ink'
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
          className="flex flex-col gap-3"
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
                    <span className="h-3 w-3 rounded-bl-lg border-b-2 border-l-2 border-teal-ink/40" />
                  </div>
                )}
                <button
                  type="button"
                  onClick={() => onSelectNode(node.id)}
                  aria-label={`View ${node.title}. Status: ${statusStyle.label}`}
                  className={`group flex min-h-[82px] w-full items-center gap-3.5 rounded-2xl p-3.5 text-left transition-[transform,box-shadow,background-color] duration-150 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-ink ${
                    isOverview
                      ? 'border-2 border-teal-ink bg-butter text-teal-ink shadow-[3px_3px_0_var(--teal-ink)] active:translate-x-[2px] active:translate-y-[2px] active:shadow-[1px_1px_0_var(--teal-ink)]'
                      : statusStyle.mobileCard
                  }`}
                >
                  <span
                    className={`${ICON_BOX_PRIMARY} ${
                      isOverview
                        ? 'bg-surface text-teal-ink shadow-[2px_2px_0_var(--teal-ink)]'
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
                    <span className="flex flex-wrap items-center gap-2">
                      {isOverview ? (
                        <span className="inline-flex items-center rounded-full border-[1.5px] border-teal-ink bg-surface px-2.5 py-0.5 text-[10px] font-extrabold uppercase tracking-[0.04em] text-teal-ink">
                          Overview
                        </span>
                      ) : (
                        <span
                          className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-[10px] font-extrabold uppercase tracking-[0.04em] ${statusStyle.mobileBadge}`}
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
                          className={`text-[11px] font-bold uppercase tracking-[0.04em] ${
                            status === 'completed'
                              ? 'text-surface/80'
                              : 'text-teal-ink/60'
                          }`}
                        >
                          Step {index}
                        </span>
                      )}
                    </span>

                    <span
                      className={`mt-1.5 block text-[15px] font-extrabold leading-snug tracking-[-0.02em] ${
                        isOverview ? 'text-teal-ink' : statusStyle.mobileTitle
                      }`}
                    >
                      {node.title}
                    </span>

                    <span
                      className={`mt-0.5 line-clamp-2 block text-xs font-medium leading-snug ${
                        isOverview
                          ? 'text-teal-ink/80'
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
          className="relative h-[62dvh] min-h-[380px] max-h-[560px] w-full touch-none overflow-hidden rounded-2xl border-2 border-teal-ink bg-background-soft shadow-[3px_3px_0_var(--teal-ink)]"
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
                      dashPattern="6 6"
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
                            <span className="absolute -top-7 left-1/2 -translate-x-1/2 whitespace-nowrap rounded-full border-[1.5px] border-teal-ink bg-acid-yellow px-2.5 py-0.5 text-[10px] font-extrabold uppercase tracking-[0.04em] text-teal-ink shadow-[2px_2px_0_var(--teal-ink)]">
                              Next step
                            </span>
                          )}

                          <button
                            type="button"
                            onClick={() => onSelectNode(node.id)}
                            aria-label={`${node.title}. ${statusStyle.label}`}
                            aria-current={status === 'in_progress' ? 'step' : undefined}
                            className={`relative z-10 flex h-16 w-16 items-center justify-center rounded-2xl transition-transform duration-100 active:translate-x-[2px] active:translate-y-[2px] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-teal-ink ${statusStyle.mapTile}`}
                          >
                            <Icon
                              className="h-6 w-6"
                              strokeWidth={ICON_STROKE_WIDTH}
                              aria-hidden="true"
                            />
                            {status === 'completed' && (
                              <span className="absolute -right-1.5 -top-1.5 flex h-6 w-6 items-center justify-center rounded-lg border-[1.5px] border-teal-ink bg-peach text-teal-ink">
                                <Check
                                  className="h-3.5 w-3.5"
                                  strokeWidth={ICON_STROKE_WIDTH}
                                  aria-hidden="true"
                                />
                              </span>
                            )}
                            {status === 'attention_required' && (
                              <span className="absolute -right-1.5 -top-1.5 flex h-6 w-6 items-center justify-center rounded-lg border-[1.5px] border-teal-ink bg-amber-pill text-teal-ink">
                                <AlertTriangle
                                  className="h-3.5 w-3.5"
                                  strokeWidth={ICON_STROKE_WIDTH}
                                  aria-hidden="true"
                                />
                              </span>
                            )}
                          </button>

                          <span className="mt-2.5 line-clamp-2 rounded-lg bg-background-soft px-1.5 py-0.5 text-xs font-bold leading-tight text-teal-ink">
                            {getShortServiceTitle(node)}
                          </span>
                        </motion.div>
                      );
                    })}
                  </div>
                </TransformComponent>

                <div className="absolute bottom-3 right-3 z-20 flex items-center gap-1 rounded-full border-2 border-teal-ink bg-surface p-1 shadow-[3px_3px_0_var(--teal-ink)]">
                  <button
                    type="button"
                    onClick={() => zoomIn(0.35)}
                    aria-label="Zoom in"
                    className="flex h-10 w-10 items-center justify-center rounded-full text-teal-ink transition-colors hover:bg-acid-yellow active:bg-mint"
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
                    className="flex h-10 w-10 items-center justify-center rounded-full text-teal-ink transition-colors hover:bg-acid-yellow active:bg-mint"
                  >
                    <Minus
                      className="h-4 w-4"
                      strokeWidth={ICON_STROKE_WIDTH}
                      aria-hidden="true"
                    />
                  </button>
                  <span className="h-5 w-0.5 bg-teal-ink/25" aria-hidden="true" />
                  <button
                    type="button"
                    onClick={handleReset}
                    aria-label="Reset zoom"
                    className="flex h-10 items-center gap-1.5 rounded-full px-3 text-[11px] font-extrabold uppercase tracking-[0.04em] text-teal-ink transition-colors hover:bg-acid-yellow active:bg-mint"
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
