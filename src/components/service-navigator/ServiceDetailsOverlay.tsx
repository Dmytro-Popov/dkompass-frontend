'use client';

import {
  AnimatePresence,
  motion,
  useDragControls,
  useReducedMotion,
} from 'framer-motion';
import {
  Check,
  ExternalLink,
  FileText,
  Maximize2,
  Minimize2,
  X,
} from 'lucide-react';
import {
  useEffect,
  useRef,
  useState,
  type PointerEvent as ReactPointerEvent,
} from 'react';
import type { ServiceNode, ServiceStatus } from './serviceData';
import {
  getServiceDocuments,
  ICON_BOX_PRIMARY,
  ICON_STROKE_WIDTH,
  SERVICE_STATUS_STYLES,
} from './servicePresentation';

interface ServiceDetailsOverlayProps {
  categoryTitle: string;
  categoryDocuments?: readonly string[];
  contained?: boolean;
  isMobile: boolean;
  node: ServiceNode | null;
  status: ServiceStatus | null;
  onClose: () => void;
  onToggleCompleted: (node: ServiceNode) => void;
}

export function ServiceDetailsOverlay({
  categoryTitle,
  categoryDocuments,
  contained = false,
  isMobile,
  node,
  status,
  onClose,
  onToggleCompleted,
}: ServiceDetailsOverlayProps) {
  const closeButtonRef = useRef<HTMLButtonElement>(null);
  const constraintsRef = useRef<HTMLDivElement>(null);
  const sectionRef = useRef<HTMLElement>(null);
  const dragControls = useDragControls();
  const prefersReducedMotion = useReducedMotion();
  const [size, setSize] = useState<{ width: number; height: number } | null>(null);
  const [isExpanded, setIsExpanded] = useState(false);
  const [isResizing, setIsResizing] = useState(false);
  const [dragConstraints, setDragConstraints] = useState({
    left: 0,
    right: 0,
    top: 0,
    bottom: 0,
  });

  const updateDragConstraints = () => {
    if (isMobile || !constraintsRef.current || !sectionRef.current) return;
    const containerRect = constraintsRef.current.getBoundingClientRect();
    const panelWidth = size?.width ?? sectionRef.current.offsetWidth;
    const panelHeight = size?.height ?? sectionRef.current.offsetHeight;
    const padding = 24;

    const horizontalTravel = Math.max(
      0,
      (containerRect.width - panelWidth) / 2 - padding,
    );
    const restingTop = containerRect.top + padding;
    const maxVisibleBottom = Math.min(containerRect.bottom, window.innerHeight);
    const verticalTravel = Math.max(
      0,
      maxVisibleBottom - padding - panelHeight - restingTop,
    );

    setDragConstraints({
      left: -horizontalTravel,
      right: horizontalTravel,
      top: 0,
      bottom: verticalTravel,
    });
  };

  const getSizeBounds = () => {
    const viewportMaxW = Math.floor(window.innerWidth * 0.85);
    const viewportMaxH = Math.floor(window.innerHeight * 0.9);
    const containerW = constraintsRef.current
      ? constraintsRef.current.clientWidth - 48
      : viewportMaxW;
    const containerH = constraintsRef.current
      ? constraintsRef.current.clientHeight - 48
      : viewportMaxH;
    return {
      minW: 380,
      maxW: Math.max(380, Math.min(viewportMaxW, containerW)),
      minH: 400,
      maxH: Math.max(400, Math.min(viewportMaxH, containerH)),
    };
  };

  const getDefaultSize = () => {
    const { minW, maxW, minH, maxH } = getSizeBounds();
    return {
      width: Math.max(minW, Math.min(720, maxW)),
      height: Math.max(minH, Math.min(Math.floor(window.innerHeight * 0.8), maxH)),
    };
  };

  const getFullContainerSize = () => {
    const padding = 48;
    const containerW = constraintsRef.current
      ? constraintsRef.current.clientWidth - padding
      : Math.floor(window.innerWidth * 0.85);
    const containerH = constraintsRef.current
      ? constraintsRef.current.clientHeight - padding
      : Math.floor(window.innerHeight * 0.9);
    const viewportMaxH = Math.floor(window.innerHeight * 0.86);
    return {
      width: Math.max(380, containerW),
      height: Math.max(400, Math.min(containerH, viewportMaxH)),
    };
  };

  useEffect(() => {
    setIsExpanded(false);
    setIsResizing(false);
    if (!node || isMobile) {
      setSize(null);
      return;
    }
    setSize(getDefaultSize());
  }, [node?.id, isMobile]);

  useEffect(() => {
    if (!node || isMobile) return;
    const frameId = requestAnimationFrame(updateDragConstraints);
    window.addEventListener('resize', updateDragConstraints);
    return () => {
      cancelAnimationFrame(frameId);
      window.removeEventListener('resize', updateDragConstraints);
    };
  }, [node?.id, size?.width, size?.height, isMobile]);

  useEffect(() => {
    if (node) closeButtonRef.current?.focus();
  }, [node, isMobile]);

  const handleToggleExpand = () => {
    if (isMobile) return;
    if (isExpanded) {
      setSize(getDefaultSize());
      setIsExpanded(false);
      return;
    }
    setSize(getFullContainerSize());
    setIsExpanded(true);
  };

  const handleResizePointerDown = (event: ReactPointerEvent<HTMLDivElement>) => {
    if (isMobile || !sectionRef.current) return;
    event.stopPropagation();
    event.preventDefault();

    const rect = sectionRef.current.getBoundingClientRect();
    const startX = event.clientX;
    const startY = event.clientY;
    const startWidth = rect.width;
    const startHeight = rect.height;
    const { minW, maxW, minH, maxH } = getSizeBounds();

    setIsResizing(true);
    setIsExpanded(false);

    const onPointerMove = (moveEvent: PointerEvent) => {
      const nextWidth = Math.round(
        Math.min(maxW, Math.max(minW, startWidth + (moveEvent.clientX - startX))),
      );
      const nextHeight = Math.round(
        Math.min(maxH, Math.max(minH, startHeight + (moveEvent.clientY - startY))),
      );
      setSize({ width: nextWidth, height: nextHeight });
    };

    const onPointerUp = () => {
      setIsResizing(false);
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('pointerup', onPointerUp);
      window.removeEventListener('pointercancel', onPointerUp);
    };

    window.addEventListener('pointermove', onPointerMove);
    window.addEventListener('pointerup', onPointerUp);
    window.addEventListener('pointercancel', onPointerUp);
  };

  return (
    <AnimatePresence>
      {node && status && (
        <motion.div
          ref={constraintsRef}
          key={isMobile ? 'mobile-service-details' : 'desktop-service-details'}
          className={
            contained
              ? 'absolute inset-0 z-30 flex items-start justify-center overflow-hidden px-6 pb-6 pt-6'
              : 'fixed inset-0 z-50 flex items-end justify-center overflow-hidden md:items-start md:justify-center md:px-6 md:pt-10'
          }
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{
            duration: prefersReducedMotion ? 0 : isMobile ? 0.18 : 0.45,
            ease: [0.16, 1, 0.3, 1],
          }}
        >
          <motion.button
            type="button"
            aria-label="Close service details"
            onClick={onClose}
            initial={prefersReducedMotion || isMobile ? false : { opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={prefersReducedMotion || isMobile ? undefined : { opacity: 0 }}
            transition={{
              duration: prefersReducedMotion ? 0 : 0.45,
              ease: [0.16, 1, 0.3, 1],
            }}
            className="absolute inset-0 bg-emerald-ink/25 backdrop-blur-[3px] md:rounded-3xl md:bg-emerald-ink/22"
          />
          <motion.section
            ref={sectionRef}
            key={isMobile ? 'mobile-panel' : `desktop-panel-${node.id}`}
            role="dialog"
            aria-modal="true"
            aria-labelledby="service-details-title"
            drag={!isMobile}
            dragControls={dragControls}
            dragListener={false}
            dragConstraints={dragConstraints}
            dragElastic={0}
            dragMomentum={false}
            initial={
              prefersReducedMotion
                ? false
                : isMobile
                  ? { y: '100%' }
                  : { x: '100%', opacity: 0 }
            }
            animate={isMobile ? { y: 0 } : { x: 0, opacity: 1 }}
            exit={
              prefersReducedMotion
                ? undefined
                : isMobile
                  ? { y: '100%' }
                  : { x: '100%', opacity: 0 }
            }
            transition={
              prefersReducedMotion
                ? { duration: 0 }
                : isMobile
                  ? { type: 'spring', stiffness: 340, damping: 34 }
                  : { duration: 0.55, ease: [0.16, 1, 0.3, 1] }
            }
            style={{
              backfaceVisibility: 'hidden',
              WebkitFontSmoothing: 'antialiased',
              ...(!isMobile && size
                ? {
                    width: size.width,
                    height: size.height,
                    maxWidth: isExpanded ? '100%' : '85vw',
                    maxHeight: isExpanded ? '100%' : '90vh',
                  }
                : {}),
            }}
            className={
              isMobile
                ? 'relative z-10 flex max-h-[92dvh] w-full flex-col overflow-hidden rounded-t-[28px] border-t border-foreground/15 bg-surface text-foreground shadow-[0_-20px_50px_-14px_color-mix(in_srgb,var(--emerald-ink)_30%,transparent)]'
                : `relative z-10 flex w-full flex-col overflow-hidden rounded-2xl border border-foreground/15 bg-surface text-foreground shadow-[0_24px_64px_-16px_color-mix(in_srgb,var(--emerald-ink)_32%,transparent)] ${
                    size ? '' : 'h-[min(80vh,760px)] max-w-[min(720px,85vw)]'
                  } ${
                    !isResizing && !prefersReducedMotion
                      ? 'transition-[width,height] duration-300 ease-out'
                      : ''
                  }`
            }
          >
            {isMobile && (
              <div
                className="flex justify-center bg-background-soft/85 pb-1 pt-3"
                aria-hidden="true"
              >
                <span className="h-1.5 w-11 rounded-full bg-foreground/20" />
              </div>
            )}

            <header
              onPointerDown={
                !isMobile
                  ? (event) => {
                      updateDragConstraints();
                      dragControls.start(event);
                    }
                  : undefined
              }
              style={!isMobile ? { touchAction: 'none' } : undefined}
              className={`relative flex items-center justify-between gap-4 border-b border-foreground/10 bg-background-soft/85 px-5 py-4 sm:px-6 ${
                !isMobile ? 'cursor-grab select-none active:cursor-grabbing' : ''
              }`}
            >
              {!isMobile && (
                <span
                  aria-hidden="true"
                  className="pointer-events-none absolute left-1/2 top-1.5 hidden h-1 w-9 -translate-x-1/2 rounded-full bg-foreground/15 md:block"
                />
              )}
              <div className="flex min-w-0 items-center gap-3.5">
                <span
                  className={`${ICON_BOX_PRIMARY} border-foreground/12 bg-surface text-teal-ink shadow-[0_2px_6px_-2px_color-mix(in_srgb,var(--foreground)_10%,transparent)]`}
                >
                  <node.icon
                    className="h-5 w-5"
                    strokeWidth={ICON_STROKE_WIDTH}
                    aria-hidden="true"
                  />
                </span>
                <div className="min-w-0">
                  <p className="truncate text-[11px] font-bold uppercase tracking-[0.14em] text-teal-ink">
                    {categoryTitle}
                  </p>
                  <p className="mt-0.5 text-xs font-medium text-foreground/60">
                    Service details
                  </p>
                </div>
              </div>
              <div className="flex shrink-0 items-center gap-2">
                {!isMobile && (
                  <button
                    type="button"
                    aria-label={isExpanded ? 'Restore window size' : 'Expand window size'}
                    onPointerDown={(event) => event.stopPropagation()}
                    onClick={handleToggleExpand}
                    className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-foreground/12 bg-surface text-foreground/75 transition-colors hover:border-teal-ink/40 hover:bg-cream hover:text-emerald-ink focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-ink"
                  >
                    {isExpanded ? (
                      <Minimize2
                        className="h-4 w-4"
                        strokeWidth={ICON_STROKE_WIDTH}
                        aria-hidden="true"
                      />
                    ) : (
                      <Maximize2
                        className="h-4 w-4"
                        strokeWidth={ICON_STROKE_WIDTH}
                        aria-hidden="true"
                      />
                    )}
                  </button>
                )}
                <button
                  ref={closeButtonRef}
                  type="button"
                  aria-label="Close service details"
                  onPointerDown={(event) => event.stopPropagation()}
                  onClick={onClose}
                  className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-foreground/12 bg-surface text-emerald-ink transition-colors hover:border-teal-ink/40 hover:bg-cream active:scale-95 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-ink md:h-9 md:w-9"
                >
                  <X
                    className="h-5 w-5 md:h-4 md:w-4"
                    strokeWidth={ICON_STROKE_WIDTH}
                    aria-hidden="true"
                  />
                </button>
              </div>
            </header>

            <div className="min-h-0 flex-1 overflow-y-auto px-5 py-5 sm:px-6 sm:py-6">
              {node.kind === 'service' && (
                <span
                  className={`inline-flex items-center gap-2 rounded-full border px-3 py-1 text-xs font-semibold ${SERVICE_STATUS_STYLES[status].badge}`}
                >
                  <span
                    className={`h-2 w-2 rounded-full ${SERVICE_STATUS_STYLES[status].dot}`}
                    aria-hidden="true"
                  />
                  {SERVICE_STATUS_STYLES[status].label}
                </span>
              )}
              <h2
                id="service-details-title"
                className={`${
                  node.kind === 'service' ? 'mt-4' : ''
                } text-xl font-bold leading-snug tracking-[-0.025em] text-emerald-ink sm:text-2xl`}
              >
                {node.title}
              </h2>
              {node.details && (
                <p className="mt-3.5 max-w-[62ch] text-[15px] font-normal leading-[1.7] text-foreground/80">
                  {node.details}
                </p>
              )}

              {node.onlineLinks && node.onlineLinks.length > 0 && (
                <div className="mt-5 space-y-2.5">
                  {node.onlineLinks.map((link) => (
                    <a
                      key={link.uri}
                      href={link.uri}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="flex min-h-[48px] w-full items-center justify-between gap-3 rounded-xl border border-teal-ink bg-teal-ink px-4 py-3 text-sm font-semibold text-surface shadow-[0_6px_16px_-6px_color-mix(in_srgb,var(--teal-ink)_40%,transparent)] transition-all hover:bg-emerald-ink active:scale-[0.99] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-ink"
                    >
                      <span className="truncate">{link.title}</span>
                      <ExternalLink
                        className="h-4 w-4 shrink-0 text-mint"
                        strokeWidth={ICON_STROKE_WIDTH}
                        aria-hidden="true"
                      />
                    </a>
                  ))}
                </div>
              )}

              {getServiceDocuments(node, categoryDocuments).length > 0 && (
                <div className="mt-6 rounded-2xl border border-foreground/10 bg-background-soft p-4 sm:p-5">
                  <h3 className="mb-3.5 flex items-center gap-2.5 text-sm font-bold text-emerald-ink">
                    <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl border border-foreground/10 bg-surface text-teal-ink">
                      <FileText
                        className="h-4 w-4"
                        strokeWidth={ICON_STROKE_WIDTH}
                        aria-hidden="true"
                      />
                    </span>
                    Erforderliche Unterlagen
                  </h3>
                  <ul className="space-y-2.5">
                    {getServiceDocuments(node, categoryDocuments).map((document) => (
                      <li
                        key={document}
                        className="flex items-start gap-2.5 text-sm font-normal leading-relaxed text-foreground/85"
                      >
                        <span
                          className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-teal-ink"
                          aria-hidden="true"
                        />
                        {document}
                      </li>
                    ))}
                  </ul>
                </div>
              )}

              {node.extraSections && node.extraSections.length > 0 && (
                <div className="mt-6 space-y-4 border-t border-foreground/10 pt-5">
                  {node.extraSections.map((section) => (
                    <div key={section.title}>
                      <h3 className="text-sm font-bold text-emerald-ink">
                        {section.title}
                      </h3>
                      <p className="mt-1.5 text-sm font-normal leading-[1.65] text-foreground/75">
                        {section.content}
                      </p>
                    </div>
                  ))}
                </div>
              )}

              {node.intentExamples && node.intentExamples.length > 0 && (
                <div className="mt-6">
                  <h3 className="mb-2.5 text-sm font-bold text-emerald-ink">
                    Typische Fragen
                  </h3>
                  <ul className="space-y-2">
                    {node.intentExamples.map((example) => (
                      <li
                        key={example}
                        className="rounded-xl border border-foreground/10 bg-background-soft px-3.5 py-2.5 text-sm font-normal leading-relaxed text-foreground/85"
                      >
                        „{example}“
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </div>

            {node.kind === 'service' && (
              <footer className="border-t border-foreground/10 bg-background-soft/90 px-5 pb-[calc(1rem+env(safe-area-inset-bottom))] pt-4 sm:px-6 sm:py-4">
                <button
                  type="button"
                  onClick={() => onToggleCompleted(node)}
                  className={`flex min-h-[52px] w-full items-center justify-center gap-2 rounded-xl px-4 py-3 text-sm font-bold transition-all focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-ink sm:text-base md:min-h-[46px] ${
                    status === 'completed'
                      ? 'border border-teal-ink/25 bg-surface text-teal-ink hover:border-peach hover:bg-peach/20 hover:text-emerald-ink active:scale-[0.99]'
                      : 'border-[1.5px] border-teal-ink bg-mint text-emerald-ink shadow-[0_3px_0_var(--teal-ink)] hover:-translate-y-0.5 hover:shadow-[0_4px_0_var(--teal-ink)] active:translate-y-0.5 active:shadow-[0_1px_0_var(--teal-ink)]'
                  }`}
                >
                  <Check
                    className="h-4 w-4"
                    strokeWidth={ICON_STROKE_WIDTH}
                    aria-hidden="true"
                  />
                  {status === 'completed' ? 'Mark as not completed' : 'Mark as completed'}
                </button>
              </footer>
            )}

            {!isMobile && (
              <div
                role="separator"
                aria-label="Resize service details window"
                onPointerDown={handleResizePointerDown}
                style={{ touchAction: 'none' }}
                className="absolute bottom-0 right-0 z-20 flex h-5 w-5 cursor-nwse-resize items-end justify-end p-1 text-foreground/30 transition-colors hover:text-teal-ink"
              >
                <svg
                  viewBox="0 0 12 12"
                  className="h-3 w-3"
                  fill="none"
                  aria-hidden="true"
                >
                  <path
                    d="M11 3L3 11M11 7L7 11"
                    stroke="currentColor"
                    strokeWidth="1.5"
                    strokeLinecap="round"
                  />
                </svg>
              </div>
            )}
          </motion.section>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
