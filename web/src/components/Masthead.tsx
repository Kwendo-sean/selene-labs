"use client";

import { useEffect, useState } from "react";
import { motion, useScroll, useSpring } from "motion/react";
import { site } from "@/content/site";

/**
 * Fixed status bar.
 *
 * Reads as instrumentation rather than navigation: the studio name, the
 * location, a live entry counter, and a hairline progress rail along the
 * bottom edge. The counter is driven by IntersectionObserver rather than a
 * scroll handler, so no listener fires on every frame and the browser does
 * the geometry off the main thread.
 */
export function Masthead({ total }: { total: number }) {
  const [folio, setFolio] = useState(0);
  const [lifted, setLifted] = useState(false);

  const { scrollYProgress } = useScroll();
  // Spring the rail so it trails the scroll slightly, matching Lenis's easing
  // rather than snapping ahead of the content.
  const rail = useSpring(scrollYProgress, {
    stiffness: 120,
    damping: 30,
    restDelta: 0.001,
  });

  useEffect(() => {
    const chapters = Array.from(
      document.querySelectorAll<HTMLElement>("[data-chapter]"),
    );

    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) {
            const n = Number(entry.target.getAttribute("data-chapter"));
            if (!Number.isNaN(n)) setFolio(n);
          }
        }
      },
      // A band across the middle of the viewport, so the counter flips when a
      // chapter owns the screen rather than when its first pixel appears.
      { rootMargin: "-45% 0px -45% 0px" },
    );

    chapters.forEach((c) => observer.observe(c));

    const onScroll = () => setLifted(window.scrollY > 24);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });

    return () => {
      observer.disconnect();
      window.removeEventListener("scroll", onScroll);
    };
  }, []);

  return (
    <header
      className={`fixed inset-x-0 top-0 z-50 transition-all duration-500 ${
        lifted
          ? "translate-y-0 bg-page/85 opacity-100 backdrop-blur-md"
          : "-translate-y-full opacity-0"
      }`}
    >
      <div className="mx-auto flex max-w-[1800px] items-center justify-between px-6 py-4 md:px-12">
        <a href="#top" className="label link-rule inline-block py-3.5 !text-ink">
          {site.name}
        </a>

        <span className="label hidden md:inline">
          {site.city} — {site.country}
        </span>

        <span className="label tabular-nums !text-ink" aria-hidden="true">
          {folio > 0 ? String(folio).padStart(2, "0") : "--"}
          <span className="mx-1 text-ink-3">/</span>
          {String(total).padStart(2, "0")}
        </span>
      </div>

      {/* Progress rail. Hairline, accent, full bleed. */}
      <motion.div
        aria-hidden="true"
        style={{ scaleX: rail }}
        className="h-px origin-left bg-volt"
      />
    </header>
  );
}
