"use client";

import { useEffect } from "react";
import Lenis from "lenis";

/**
 * Lenis smooth scroll — the single biggest contributor to how the reference
 * site *feels*. Native scroll is instant and jerky; Lenis interpolates it, so
 * every scroll-driven reveal on the page lands on a curve instead of a step.
 *
 * Two things that are easy to get wrong:
 *
 * 1. Anyone who asks for reduced motion gets native scroll. Hijacking the
 *    scroll wheel is exactly the kind of motion that makes people ill, so
 *    Lenis is never instantiated for them — not merely slowed down.
 *
 * 2. Lenis takes over anchor jumps too, otherwise `#chapter-03` teleports
 *    while everything else glides.
 */
export function SmoothScroll() {
  useEffect(() => {
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)");
    if (reduced.matches) return;

    const lenis = new Lenis({
      duration: 1.15,
      // Mild exponential ease-out: quick to respond, long to settle.
      easing: (t: number) => Math.min(1, 1.001 - Math.pow(2, -10 * t)),
      smoothWheel: true,
      // Touch devices already have momentum scrolling; adding ours fights it.
      syncTouch: false,
    });

    let frame = 0;
    const raf = (time: number) => {
      lenis.raf(time);
      frame = requestAnimationFrame(raf);
    };
    frame = requestAnimationFrame(raf);

    const onClick = (e: MouseEvent) => {
      const anchor = (e.target as HTMLElement)?.closest?.('a[href^="#"]');
      if (!anchor) return;
      const id = anchor.getAttribute("href");
      if (!id || id === "#") return;
      const target = document.querySelector(id);
      if (!target) return;
      e.preventDefault();
      lenis.scrollTo(target as HTMLElement, { offset: -80 });
    };

    document.addEventListener("click", onClick);

    return () => {
      document.removeEventListener("click", onClick);
      cancelAnimationFrame(frame);
      lenis.destroy();
    };
  }, []);

  return null;
}
