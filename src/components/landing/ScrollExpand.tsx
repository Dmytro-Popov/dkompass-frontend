'use client';

import { useCallback, useEffect, useRef } from 'react';
import type { CSSProperties, ReactNode } from 'react';

const clamp = (v: number, a: number, b: number): number =>
  v < a ? a : v > b ? b : v;

const smoothstep = (edge0: number, edge1: number, x: number): number => {
  const t = clamp((x - edge0) / (edge1 - edge0 || 1e-6), 0, 1);
  return t * t * (3 - 2 * t);
};

type ConfigKey =
  | 'startWidth'
  | 'startHeight'
  | 'endWidth'
  | 'endHeight'
  | 'startRadius'
  | 'endRadius'
  | 'mediaZoom'
  | 'scrollDistance'
  | 'holdDistance'
  | 'smoothing'
  | 'overlayScrim'
  | 'scrimMode'
  | 'topOffset'
  | 'useWindowScroll'
  | 'enabled';

export interface ScrollExpandProps {
  src?: string;
  mediaType?: 'image' | 'video';
  poster?: string;
  alt?: string;
  title?: string;
  scrollHint?: string;
  startWidth?: number;
  startHeight?: number;
  endWidth?: number;
  endHeight?: number;
  startRadius?: number;
  endRadius?: number;
  mediaZoom?: number;
  scrollDistance?: number;
  holdDistance?: number;
  smoothing?: number;
  overlayScrim?: number;
  scrimMode?: 'reveal' | 'fadeOut';
  scrimTone?: 'dark' | 'light';
  overlayAlign?: 'center' | 'bottom';
  stageFrameClassName?: string;
  titleClassName?: string;
  topOffset?: number;
  useWindowScroll?: boolean;
  enabled?: boolean;
  imageFit?: 'cover' | 'contain';
  mediaFallback?: ReactNode;
  children?: ReactNode;
  className?: string;
  style?: CSSProperties;
}

const ScrollExpand = ({
  src = '',
  mediaType = 'image',
  poster = '',
  alt = '',
  title = '',
  scrollHint = '',
  startWidth = 42,
  startHeight = 58,
  endWidth = 100,
  endHeight = 100,
  startRadius = 24,
  endRadius = 0,
  mediaZoom = 1.35,
  scrollDistance = 1.2,
  holdDistance = 0.35,
  smoothing = 0.1,
  overlayScrim = 0.45,
  scrimMode = 'reveal',
  scrimTone = 'dark',
  overlayAlign = 'center',
  stageFrameClassName = '',
  titleClassName = '',
  topOffset = 0,
  useWindowScroll = false,
  enabled = true,
  imageFit = 'cover',
  mediaFallback,
  children,
  className = '',
  style,
}: ScrollExpandProps) => {
  const rootRef = useRef<HTMLDivElement | null>(null);
  const trackRef = useRef<HTMLDivElement | null>(null);
  const stageRef = useRef<HTMLDivElement | null>(null);
  const frameRef = useRef<HTMLDivElement | null>(null);
  const mediaWrapRef = useRef<HTMLDivElement | null>(null);
  const titleRef = useRef<HTMLDivElement | null>(null);
  const overlayRef = useRef<HTMLDivElement | null>(null);
  const scrimRef = useRef<HTMLDivElement | null>(null);
  const hintRef = useRef<HTMLDivElement | null>(null);

  const config: Required<Pick<ScrollExpandProps, ConfigKey>> = {
    startWidth,
    startHeight,
    endWidth,
    endHeight,
    startRadius,
    endRadius,
    mediaZoom,
    scrollDistance,
    holdDistance,
    smoothing,
    overlayScrim,
    scrimMode,
    topOffset,
    useWindowScroll,
    enabled,
  };

  const propsRef = useRef<Required<Pick<ScrollExpandProps, ConfigKey>>>(config);

  useEffect(() => {
    propsRef.current = {
      startWidth,
      startHeight,
      endWidth,
      endHeight,
      startRadius,
      endRadius,
      mediaZoom,
      scrollDistance,
      holdDistance,
      smoothing,
      overlayScrim,
      scrimMode,
      topOffset,
      useWindowScroll,
      enabled,
    };
  });

  const applyProgress = useCallback((p: number) => {
    const frame = frameRef.current;
    const mediaWrap = mediaWrapRef.current;
    if (!frame || !mediaWrap) return;
    const c = propsRef.current;

    const e = smoothstep(0, 1, p);

    const w = c.startWidth + (c.endWidth - c.startWidth) * e;
    const h = c.startHeight + (c.endHeight - c.startHeight) * e;
    const ix = Math.max(0, (100 - w) / 2);
    const iy = Math.max(0, (100 - h) / 2);
    const r = c.startRadius + (c.endRadius - c.startRadius) * e;
    frame.style.clipPath = `inset(${iy}% ${ix}% ${iy}% ${ix}% round ${r}px)`;

    mediaWrap.style.transform = `scale(${c.mediaZoom + (1 - c.mediaZoom) * e})`;

    if (scrimRef.current) {
      const scrimOpacity =
        c.scrimMode === 'fadeOut'
          ? c.overlayScrim * (1 - smoothstep(0.15, 0.75, p))
          : c.overlayScrim * e;
      scrimRef.current.style.opacity = `${scrimOpacity}`;
    }

    if (titleRef.current) {
      const out = smoothstep(0.28, 0.72, p);
      titleRef.current.style.opacity = `${1 - out}`;
      titleRef.current.style.transform = `translate3d(0, ${-28 * out}px, 0) scale(${1 + 0.06 * out})`;
    }

    if (hintRef.current) {
      const gone = smoothstep(0, 0.14, p);
      hintRef.current.style.opacity = `${1 - gone}`;
      hintRef.current.style.transform = `translate3d(0, ${8 * gone}px, 0)`;
    }

    if (overlayRef.current) {
      const inn = smoothstep(0.68, 1, p);
      overlayRef.current.style.opacity = `${inn}`;
      overlayRef.current.style.pointerEvents = inn > 0.5 ? 'auto' : 'none';
      overlayRef.current.style.transform = `translate3d(0, ${18 * (1 - inn)}px, 0)`;
    }
  }, []);

  useEffect(() => {
    const root = rootRef.current;
    const track = trackRef.current;
    const stage = stageRef.current;
    if (!root || !track || !stage) return;

    const motionQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
    let reduceMotion = motionQuery.matches;

    let raf = 0;
    let current = 0;
    let target = 0;
    let stageH = 0;
    let running = false;

    const measure = () => {
      if (root.offsetParent === null) return;
      const c = propsRef.current;
      stageH = c.useWindowScroll
        ? Math.max(320, window.innerHeight - c.topOffset)
        : root.clientHeight;
      if (stageH <= 0) return;
      stage.style.top = `${c.topOffset}px`;
      stage.style.height = `${stageH}px`;
      track.style.height = `${stageH * (1 + Math.max(0, c.scrollDistance) + Math.max(0, c.holdDistance))}px`;

      const w = root.clientWidth || stageH;
      stage.style.setProperty('--se-title-size', `${clamp(w * 0.056, 32, 86)}px`);
    };

    const readProgress = () => {
      if (root.offsetParent === null) return 0;
      const c = propsRef.current;
      if (!c.enabled || reduceMotion) return 1;
      const span = stageH * Math.max(0.01, c.scrollDistance);
      if (c.useWindowScroll) {
        const top = track.getBoundingClientRect().top - c.topOffset;
        return clamp(-top / span, 0, 1);
      }
      return clamp(root.scrollTop / span, 0, 1);
    };

    const tick = () => {
      const c = propsRef.current;
      const k = c.smoothing <= 0 ? 1 : 1 - Math.exp(-1 / (60 * c.smoothing));
      current += (target - current) * k;
      if (Math.abs(target - current) < 0.0004) {
        current = target;
        running = false;
      }
      applyProgress(current);
      raf = running ? requestAnimationFrame(tick) : 0;
    };

    const kick = () => {
      if (running) return;
      running = true;
      if (!raf) raf = requestAnimationFrame(tick);
    };

    const onScroll = () => {
      if (root.offsetParent === null) return;
      target = readProgress();
      if (propsRef.current.smoothing <= 0 || reduceMotion) {
        current = target;
        applyProgress(current);
        return;
      }
      kick();
    };

    const onResize = () => {
      measure();
      if (root.offsetParent === null) return;
      target = readProgress();
      current = target;
      applyProgress(current);
    };

    const onMotionChange = () => {
      reduceMotion = motionQuery.matches;
      onResize();
    };

    onResize();

    const scroller = useWindowScroll ? window : root;
    scroller.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onResize);
    motionQuery.addEventListener('change', onMotionChange);
    const ro = new ResizeObserver(onResize);
    ro.observe(root);

    return () => {
      if (raf) cancelAnimationFrame(raf);
      scroller.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', onResize);
      motionQuery.removeEventListener('change', onMotionChange);
      ro.disconnect();
    };
  }, [applyProgress, useWindowScroll]);

  const fitClass = imageFit === 'contain' ? 'object-contain' : 'object-cover';

  const mediaContent = src ? (
    mediaType === 'video' ? (
      <video
        className={`absolute inset-0 h-full w-full ${fitClass} select-none`}
        src={src}
        poster={poster}
        autoPlay
        muted
        loop
        playsInline
      />
    ) : (
      <img
        className={`absolute inset-0 h-full w-full ${fitClass} select-none`}
        src={src}
        alt={alt}
        draggable={false}
      />
    )
  ) : (
    (mediaFallback ?? null)
  );

  const overlayPositionClass =
    overlayAlign === 'bottom'
      ? 'items-end justify-center px-4 pb-5 sm:px-6 sm:pb-6'
      : 'flex-col items-center justify-center p-[6%] text-center';

  const scrimBackground =
    scrimTone === 'light'
      ? 'linear-gradient(to bottom, color-mix(in srgb, var(--background-soft) 72%, transparent), color-mix(in srgb, var(--mint-soft) 78%, transparent))'
      : 'linear-gradient(to top, color-mix(in srgb, var(--shadow-ink) 78%, transparent), color-mix(in srgb, var(--shadow-ink) 32%, transparent) 50%, color-mix(in srgb, var(--shadow-ink) 45%, transparent))';

  const framedViewport = (
    <div className="relative h-full w-full">
      <div className="absolute inset-0 drop-shadow-[0_22px_48px_color-mix(in_srgb,var(--shadow-ink)_25%,transparent)]">
        <div
          ref={frameRef}
          className="absolute inset-0 bg-background-soft [clip-path:inset(22%_29%_22%_29%_round_28px)] [will-change:clip-path]"
        >
          <div
            ref={mediaWrapRef}
            className="absolute inset-0 h-full w-full origin-center [will-change:transform]"
          >
            {mediaContent}
          </div>
          <div
            ref={scrimRef}
            className="pointer-events-none absolute inset-0 opacity-0"
            style={{ background: scrimBackground }}
          />
          {children ? (
            <div
              ref={overlayRef}
              className={`pointer-events-none absolute inset-0 flex opacity-0 [will-change:opacity,transform] ${overlayPositionClass}`}
            >
              {children}
            </div>
          ) : null}
        </div>
      </div>
    </div>
  );

  const innerStage = (
    <div
      className={
        stageFrameClassName
          ? `relative h-full w-full overflow-hidden ${stageFrameClassName}`
          : 'relative h-full w-full'
      }
    >
      {framedViewport}
      {title ? (
        <div
          ref={titleRef}
          className={`pointer-events-none absolute inset-0 m-0 flex items-center justify-center px-[4%] text-center [font-size:var(--se-title-size)] leading-none font-extrabold tracking-[-0.03em] whitespace-nowrap [will-change:opacity,transform] ${
            titleClassName || 'text-on-media'
          }`}
          style={
            scrimTone === 'light'
              ? {
                  paintOrder: 'stroke fill',
                  WebkitTextStroke: '5px var(--mint-soft)',
                  textShadow:
                    '0 6px 26px color-mix(in srgb, var(--shadow-ink) 45%, transparent)',
                }
              : {
                  textShadow:
                    '0 4px 28px color-mix(in srgb, var(--shadow-ink) 70%, transparent)',
                }
          }
        >
          {title}
        </div>
      ) : null}
      {scrollHint ? (
        <div
          ref={hintRef}
          className="pointer-events-none absolute inset-x-0 bottom-5 flex justify-center [will-change:opacity,transform]"
        >
          <span className="rounded-full border border-on-media/20 bg-on-media/15 px-4 py-1.5 text-xs font-bold tracking-wide text-on-media/90 shadow-sm backdrop-blur-sm">
            {scrollHint}
          </span>
        </div>
      ) : null}
    </div>
  );

  return (
    <div
      ref={rootRef}
      className={`relative w-full ${useWindowScroll ? '' : 'h-full overflow-x-hidden overflow-y-auto overscroll-contain [scrollbar-width:none] [-ms-overflow-style:none] [&::-webkit-scrollbar]:hidden'} ${className}`.trim()}
      style={style}
    >
      <div ref={trackRef} className="relative w-full">
        <div
          ref={stageRef}
          className="sticky top-0 w-full overflow-hidden [--se-title-size:4rem]"
        >
          {stageFrameClassName ? (
            <div className="h-full w-full px-3 py-3 sm:px-5 lg:px-8 lg:py-4">
              {innerStage}
            </div>
          ) : (
            innerStage
          )}
        </div>
      </div>
    </div>
  );
};

export default ScrollExpand;
