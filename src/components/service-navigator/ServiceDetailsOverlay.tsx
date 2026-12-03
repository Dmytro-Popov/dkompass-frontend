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
            className="absolute inset-0 bg-emerald-ink/30 md:rounded-[1.5rem]"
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
                ? 'relative z-10 flex max-h-[92dvh] w-full flex-col overflow-hidden rounded-t-[28px] border-x-2 border-t-2 border-teal-ink bg-surface text-teal-ink shadow-[0_-4px_0_var(--teal-ink)]'
                : `relative z-10 flex w-full flex-col overflow-hidden rounded-2xl border-2 border-teal-ink bg-surface text-teal-ink shadow-[6px_6px_0_var(--teal-ink)] ${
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
                className="flex justify-center bg-background-soft pb-1 pt-3"
                aria-hidden="true"
              >
                <span className="h-1.5 w-12 rounded-full bg-teal-ink" />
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
              className={`relative flex items-center justify-between gap-4 border-b-2 border-teal-ink bg-background-soft px-5 py-4 sm:px-6 ${
                !isMobile ? 'cursor-grab select-none active:cursor-grabbing' : ''
              }`}
            >
              {!isMobile && (
                <span
                  aria-hidden="true"
                  className="pointer-events-none absolute left-1/2 top-1.5 hidden h-1 w-10 -translate-x-1/2 rounded-full bg-teal-ink/30 md:block"
                />
              )}
              <div className="flex min-w-0 items-center gap-3.5">
                <span
                  className={`${ICON_BOX_PRIMARY} bg-mint text-teal-ink shadow-[2px_2px_0_var(--teal-ink)]`}
                >
                  <node.icon
                    className="h-5 w-5"
                    strokeWidth={ICON_STROKE_WIDTH}
                    aria-hidden="true"
                  />
                </span>
                <div className="min-w-0">
                  <span className="inline-block max-w-full truncate rounded-full border-[1.5px] border-teal-ink bg-peach px-2.5 py-0.5 text-[10px] font-extrabold uppercase tracking-[0.06em] text-teal-ink">
                    {categoryTitle}
                  </span>
                  <p className="mt-1 text-xs font-bold text-teal-ink/75">
                    Service details
                  </p>
                </div>
              </div>
              <div className="flex shrink-0 items-center gap-2.5">
                {!isMobile && (
                  <button
                    type="button"
                    aria-label={isExpanded ? 'Restore window size' : 'Expand window size'}
                    onPointerDown={(event) => event.stopPropagation()}
                    onClick={handleToggleExpand}
                    className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full border-[1.5px] border-teal-ink bg-sky-pill text-teal-ink shadow-[2px_2px_0_var(--teal-ink)] transition-[transform,box-shadow] duration-150 hover:-translate-x-[1px] hover:-translate-y-[1px] hover:shadow-[3px_3px_0_var(--teal-ink)] active:translate-x-[1px] active:translate-y-[1px] active:shadow-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-ink"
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
                  className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full border-[1.5px] border-teal-ink bg-surface text-teal-ink shadow-[2px_2px_0_var(--teal-ink)] transition-[transform,box-shadow,background-color] duration-150 hover:-translate-x-[1px] hover:-translate-y-[1px] hover:bg-peach hover:shadow-[3px_3px_0_var(--teal-ink)] active:translate-x-[1px] active:translate-y-[1px] active:shadow-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-ink md:h-10 md:w-10"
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
                  className={`inline-flex items-center gap-2 rounded-full border-[1.5px] px-3.5 py-1 text-[11px] font-extrabold uppercase tracking-[0.05em] ${SERVICE_STATUS_STYLES[status].badge}`}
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
                } text-xl font-black leading-tight tracking-[-0.03em] text-teal-ink sm:text-2xl`}
              >
                {node.title}
              </h2>
              {node.details && (
                <p className="mt-3.5 max-w-[64ch] text-[15px] font-medium leading-[1.68] text-foreground">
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
                      className="flex min-h-[48px] w-full items-center justify-between gap-3 rounded-full border-2 border-teal-ink bg-acid-yellow px-5 py-3 text-xs font-extrabold uppercase tracking-[0.03em] text-teal-ink shadow-[3px_3px_0_var(--teal-ink)] transition-[transform,box-shadow] duration-150 hover:-translate-x-[2px] hover:-translate-y-[2px] hover:shadow-[5px_5px_0_var(--teal-ink)] active:translate-x-[1px] active:translate-y-[1px] active:shadow-[1px_1px_0_var(--teal-ink)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-ink sm:text-sm"
                    >
                      <span className="truncate">{link.title}</span>
                      <ExternalLink
                        className="h-4 w-4 shrink-0 text-teal-ink"
                        strokeWidth={ICON_STROKE_WIDTH}
                        aria-hidden="true"
                      />
                    </a>
                  ))}
                </div>
              )}

              {getServiceDocuments(node, categoryDocuments).length > 0 && (
                <div className="mt-6 rounded-2xl border-2 border-teal-ink bg-background-soft p-4 shadow-[3px_3px_0_var(--teal-ink)] sm:p-5">
                  <h3 className="mb-3.5 flex items-center gap-2.5 text-xs font-black uppercase tracking-[0.08em] text-teal-ink">
                    <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border-[1.5px] border-teal-ink bg-butter text-teal-ink">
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
                        className="flex items-start gap-2.5 text-sm font-medium leading-relaxed text-foreground"
                      >
                        <span
                          className="mt-2 h-2 w-2 shrink-0 rounded-full border border-teal-ink bg-mint"
                          aria-hidden="true"
                        />
                        {document}
                      </li>
                    ))}
                  </ul>
                </div>
              )}

              {node.extraSections && node.extraSections.length > 0 && (
                <div className="mt-6 space-y-4 border-t-2 border-teal-ink/20 pt-5">
                  {node.extraSections.map((section) => (
                    <div key={section.title}>
                      <h3 className="text-xs font-black uppercase tracking-[0.08em] text-teal-ink">
                        {section.title}
                      </h3>
                      <p className="mt-1.5 text-sm font-medium leading-[1.65] text-foreground">
                        {section.content}
                      </p>
                    </div>
                  ))}
                </div>
              )}

              {node.intentExamples && node.intentExamples.length > 0 && (
                <div className="mt-6">
                  <h3 className="mb-2.5 text-xs font-black uppercase tracking-[0.08em] text-teal-ink">
                    Typische Fragen
                  </h3>
                  <ul className="space-y-2">
                    {node.intentExamples.map((example) => (
                      <li
                        key={example}
                        className="rounded-xl border-[1.5px] border-teal-ink bg-background-soft px-3.5 py-2.5 text-sm font-semibold text-teal-ink shadow-[2px_2px_0_var(--teal-ink)]"
                      >
                        „{example}“
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </div>

            {node.kind === 'service' && (
              <footer className="border-t-2 border-teal-ink bg-background-soft px-5 pb-[calc(1rem+env(safe-area-inset-bottom))] pt-4 sm:px-6 sm:py-4">
                <button
                  type="button"
                  onClick={() => onToggleCompleted(node)}
                  className={`flex min-h-[52px] w-full items-center justify-center gap-2 rounded-full border-2 border-teal-ink px-5 py-3 text-xs font-extrabold uppercase tracking-[0.05em] text-teal-ink shadow-[3px_3px_0_var(--teal-ink)] transition-[transform,box-shadow,background-color] duration-150 hover:-translate-x-[2px] hover:-translate-y-[2px] hover:shadow-[5px_5px_0_var(--teal-ink)] active:translate-x-[2px] active:translate-y-[2px] active:shadow-[1px_1px_0_var(--teal-ink)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-ink sm:text-sm md:min-h-[48px] ${
                    status === 'completed' ? 'bg-peach' : 'bg-mint'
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
                className="absolute bottom-0 right-0 z-20 flex h-5 w-5 cursor-nwse-resize items-end justify-end p-1 text-teal-ink/60 transition-colors hover:text-teal-ink"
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
                    strokeWidth="1.75"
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
