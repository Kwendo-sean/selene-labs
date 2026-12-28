"use client";

import { motion, useInView, useReducedMotion } from "motion/react";
import { useRef, type ReactNode } from "react";

type Props = {
  children: ReactNode;
  /** Seconds. Stagger siblings by passing 0, 0.08, 0.16 … */
  delay?: number;
  /** "mask" wipes up from behind a clip edge; "fade" just rises. */
  variant?: "mask" | "fade";
  className?: string;
  as?: "div" | "span" | "li" | "section";
};

/**
 * Scroll reveal.
 *
 * Three deliberate choices:
 *
 * 1. `once: true`. Content that re-animates every time it re-enters the
 *    viewport is irritating on a long editorial page and makes the reader
 *    feel the mechanism instead of the writing.
 *
 * 2. Under prefers-reduced-motion the element renders plainly with no
 *    animation at all — not a faster animation. The global CSS rule collapses
 *    durations, but a transform-based reveal that never fires would leave
 *    content invisible, so the opt-out has to happen here in JS too.
 *
 * 3. The mask variant watches the CLIP, not the thing inside it. This is the
 *    whole reason it uses useInView instead of whileInView: an
 *    IntersectionObserver clips its intersection rectangle against every
 *    ancestor with overflow:hidden, and a masked line begins translated 110%
 *    below its own clip. The observer therefore measures an empty rect, never
 *    reports the element in view, and the line stays parked offstage forever
 *    while still occupying its full height — a column of invisible type.
 *    Observing the wrapper, which is never transformed, avoids this entirely.
 */
export function Reveal({
  children,
  delay = 0,
  variant = "fade",
  className,
  as = "div",
}: Props) {
  const reduced = useReducedMotion();
  const clip = useRef<HTMLSpanElement>(null);
  const inView = useInView(clip, {
    once: true,
    margin: "0px 0px -12% 0px",
  });

  if (reduced) {
    const Tag = as;
    return <Tag className={className}>{children}</Tag>;
  }

  const MotionTag = motion[as];

  if (variant === "mask") {
    return (
      <span ref={clip} className="block overflow-hidden">
        <MotionTag
          className={className}
          initial={{ y: "110%" }}
          animate={inView ? { y: "0%" } : { y: "110%" }}
          transition={{ duration: 1.1, delay, ease: [0.16, 1, 0.3, 1] }}
        >
          {children}
        </MotionTag>
      </span>
    );
  }

  return (
    <MotionTag
      className={className}
      initial={{ opacity: 0, y: 24 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, margin: "0px 0px -12% 0px" }}
      transition={{ duration: 0.9, delay, ease: [0.16, 1, 0.3, 1] }}
    >
      {children}
    </MotionTag>
  );
}
