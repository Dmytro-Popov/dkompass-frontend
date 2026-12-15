import Lenis from 'lenis';
import { useCallback, useEffect, useRef, useState } from 'react';

/**
 * Enables Lenis smooth wheel scrolling strictly while the landing page is mounted,
 * automatically disabling itself when `prefers-reduced-motion: reduce` is active.
 */
export function useLandingLenis() {
  const lenisRef = useRef<Lenis | null>(null);
  const [isLenisActive, setIsLenisActive] = useState(false);

  useEffect(() => {
    const motionQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
    let rafId = 0;

    const teardown = () => {
      if (rafId) {
        cancelAnimationFrame(rafId);
        rafId = 0;
      }
      if (lenisRef.current) {
        lenisRef.current.destroy();
        lenisRef.current = null;
      }
      document.documentElement.classList.remove('lenis-active');
      setIsLenisActive(false);
    };

    const setup = () => {
      teardown();
      if (motionQuery.matches) return;

      const lenis = new Lenis({
        lerp: 0.085,
        smoothWheel: true,
        wheelMultiplier: 1,
        touchMultiplier: 1.5,
      });

      lenisRef.current = lenis;
      document.documentElement.classList.add('lenis-active');
      setIsLenisActive(true);

      const tick = (time: number) => {
        lenis.raf(time);
        rafId = requestAnimationFrame(tick);
      };
      rafId = requestAnimationFrame(tick);
    };

    setup();
    motionQuery.addEventListener('change', setup);

    return () => {
      motionQuery.removeEventListener('change', setup);
      teardown();
    };
  }, []);

  const scrollTo = useCallback(
    (target: number | string | HTMLElement, options?: { offset?: number }) => {
      const lenis = lenisRef.current;
      if (lenis) {
        lenis.scrollTo(target, { offset: options?.offset ?? 0 });
        return;
      }

      if (typeof target === 'number') {
        window.scrollTo({ top: target, behavior: 'auto' });
      } else if (typeof target === 'string') {
        document.querySelector(target)?.scrollIntoView({ behavior: 'auto' });
      } else {
        target.scrollIntoView({ behavior: 'auto' });
      }
    },
    [],
  );

  return { scrollTo, isLenisActive };
}
