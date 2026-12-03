'use client';

import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import { AlertTriangle, Check, ChevronRight } from 'lucide-react';
import type { ServiceCategory, ServiceSubcategory } from './serviceData';
import {
  getServiceStatus,
  ICON_STROKE_WIDTH,
  SERVICE_STATUS_STYLES,
} from './servicePresentation';
import { getTreeNodeMotionProps, ServiceTreeEdges } from './ServiceTreeEdges';
import type { ServiceTreeLayout } from './treeLayout';
import {
  getLeafCenter,
  TREE_CARD_HEIGHT,
  TREE_LEVEL_GAP,
  TREE_TOP_PADDING,
} from './treeLayout';

interface DesktopServiceTreeProps {
  category: ServiceCategory | ServiceSubcategory;
  layout: ServiceTreeLayout;
  completedStepIds: ReadonlySet<string>;
  onSelectNode: (nodeId: string) => void;
}

export function DesktopServiceTree({
  category,
  layout,
  completedStepIds,
  onSelectNode,
}: DesktopServiceTreeProps) {
  const prefersReducedMotion = useReducedMotion();
  const isDenseTree = layout.leafCount > 6;
  const graphHeight =
    TREE_TOP_PADDING * 2 + layout.maxDepth * TREE_LEVEL_GAP + TREE_CARD_HEIGHT;

  return (
    <div
      role="region"
      aria-label={`${category.title} service tree`}
      className="relative w-full overflow-x-hidden rounded-3xl border border-foreground/10 bg-background-soft px-3 py-1 sm:px-5"
    >
      <AnimatePresence mode="wait">
        <motion.div
          key={category.id}
          exit={
            prefersReducedMotion
              ? undefined
              : { opacity: 0, transition: { duration: 0.15 } }
          }
          className="relative w-full"
          style={{
            height: graphHeight,
          }}
        >
          <ServiceTreeEdges
            nodes={layout.nodes}
            leafCount={layout.leafCount}
            graphHeight={graphHeight}
            completedStepIds={completedStepIds}
            levelGap={TREE_LEVEL_GAP}
            nodeBottomOffset={TREE_CARD_HEIGHT}
            strokeWidth={2.25}
            dashPattern="5 6"
            maxCurve={42}
            prefersReducedMotion={prefersReducedMotion}
          />

          {layout.nodes.map((positionedNode) => {
            const { node, depth } = positionedNode;
            const status = getServiceStatus(node, completedStepIds);
            const centerX = getLeafCenter(positionedNode, layout.leafCount) * 100;
            const statusStyle = SERVICE_STATUS_STYLES[status];
            const Icon = node.icon;

            return (
              <motion.div
                key={node.id}
                {...getTreeNodeMotionProps(depth, prefersReducedMotion)}
                className="absolute z-10 -translate-x-1/2"
                style={{
                  left: `${centerX}%`,
                  top: TREE_TOP_PADDING + depth * TREE_LEVEL_GAP,
                  height: TREE_CARD_HEIGHT,
                  width: `min(280px, calc(${100 / layout.leafCount}% - 12px))`,
                }}
              >
                <motion.button
                  type="button"
                  whileHover={prefersReducedMotion ? undefined : { y: -3 }}
                  whileTap={prefersReducedMotion ? undefined : { y: 0 }}
                  transition={{ type: 'spring', stiffness: 420, damping: 28 }}
                  onClick={() => onSelectNode(node.id)}
                  aria-label={`View ${node.title}. Status: ${statusStyle.label}`}
                  style={{
                    backfaceVisibility: 'hidden',
                    WebkitFontSmoothing: 'antialiased',
                  }}
                  className={`group relative flex h-full w-full items-start rounded-2xl text-left transition-[background-color,border-color,box-shadow] duration-250 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-ink ${statusStyle.card} ${
                    isDenseTree ? 'gap-2.5 p-3' : 'gap-3.5 p-4'
                  }`}
                >
                  {status === 'in_progress' && !prefersReducedMotion && (
                    <motion.span
                      aria-hidden="true"
                      className="pointer-events-none absolute -inset-[2px] rounded-2xl border-2 border-mint/85"
                      animate={{ opacity: [0.2, 0.8, 0.2] }}
                      transition={{
                        repeat: Infinity,
                        duration: 2.2,
                        ease: 'easeInOut',
                      }}
                    />
                  )}
                  <span
                    className={`flex shrink-0 items-center justify-center rounded-xl border transition-colors duration-250 ${statusStyle.cardIcon} ${
                      isDenseTree ? 'hidden xl:flex h-8 w-8' : 'h-10 w-10'
                    }`}
                  >
                    <Icon
                      className="h-[18px] w-[18px]"
                      strokeWidth={ICON_STROKE_WIDTH}
                      aria-hidden="true"
                    />
                  </span>
                  <span className="flex min-w-0 flex-1 flex-col self-stretch">
                    <span className="flex min-w-0 items-start justify-between gap-1.5">
                      <span
                        className={`line-clamp-2 font-bold tracking-[-0.015em] transition-colors duration-250 ${statusStyle.cardTitle} ${
                          isDenseTree ? 'text-sm leading-4' : 'text-[15px] leading-5'
                        }`}
                      >
                        {node.title}
                      </span>
                    </span>
                    <span
                      className={`mt-1.5 line-clamp-2 font-normal leading-relaxed transition-colors duration-250 ${statusStyle.cardDescription} ${
                        isDenseTree ? 'text-xs' : 'text-[13px]'
                      }`}
                    >
                      {node.description}
                    </span>
                    <span className="mt-auto flex items-center justify-between gap-2 pt-2.5">
                      <span className={`transition-all duration-250 ${statusStyle.cardStatus}`}>
                        {status === 'completed' && (
                          <Check
                            className="h-3.5 w-3.5"
                            strokeWidth={ICON_STROKE_WIDTH}
                            aria-hidden="true"
                          />
                        )}
                        {status === 'attention_required' && (
                          <AlertTriangle
                            className="h-3.5 w-3.5"
                            strokeWidth={ICON_STROKE_WIDTH}
                            aria-hidden="true"
                          />
                        )}
                        {status === 'in_progress' && (
                          <span
                            aria-hidden="true"
                            className={`h-1.5 w-1.5 rounded-full bg-mint ${
                              prefersReducedMotion ? '' : 'animate-pulse'
                            }`}
                          />
                        )}
                        {statusStyle.label}
                      </span>
                      <ChevronRight
                        className={`h-4 w-4 shrink-0 opacity-50 transition-transform duration-200 group-hover:translate-x-0.5 group-hover:opacity-100 ${statusStyle.cardChevron}`}
                        strokeWidth={ICON_STROKE_WIDTH}
                        aria-hidden="true"
                      />
                    </span>
                  </span>
                </motion.button>
              </motion.div>
            );
          })}
        </motion.div>
      </AnimatePresence>
    </div>
  );
}
