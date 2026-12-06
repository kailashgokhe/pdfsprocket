import { useEffect } from 'react';

const REDUCED_MOTION = '(prefers-reduced-motion: reduce)';

function prefersReducedMotion(): boolean {
  return (
    typeof window !== 'undefined' &&
    typeof window.matchMedia === 'function' &&
    window.matchMedia(REDUCED_MOTION).matches
  );
}

/**
 * Progressive scroll reveal.
 *
 * Only elements that are still below the fold are hidden and observed. That
 * keeps everything visible when JavaScript is unavailable, and it means the
 * first screen never flashes from hidden to visible. Reduced-motion users are
 * left with the fully static page.
 */
export function ScrollReveal({ routeKey }: { routeKey: string }) {
  useEffect(() => {
    if (typeof window === 'undefined' || typeof IntersectionObserver === 'undefined') return;
    if (prefersReducedMotion()) return;

    const elements = Array.from(document.querySelectorAll<HTMLElement>('[data-reveal]'));
    if (elements.length === 0) return;

    const viewportCutoff = window.innerHeight * 0.92;
    const observed: HTMLElement[] = [];

    for (const element of elements) {
      if (element.classList.contains('is-revealed')) continue;

      const rect = element.getBoundingClientRect();
      // Anything already on screen (or above it) stays visible immediately.
      if (rect.top < viewportCutoff && rect.bottom > 0) {
        element.classList.add('is-revealed');
        continue;
      }

      element.classList.add('reveal-pending');
      observed.push(element);
    }

    if (observed.length === 0) return;

    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (!entry.isIntersecting) continue;
          const target = entry.target as HTMLElement;
          target.classList.add('is-revealed');
          observer.unobserve(target);
        }
      },
      { rootMargin: '0px 0px -6% 0px', threshold: 0.08 },
    );

    for (const element of observed) observer.observe(element);
    return () => observer.disconnect();
  }, [routeKey]);

  return null;
}
