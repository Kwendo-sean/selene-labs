"use client";

import { useCallback, useLayoutEffect, useRef, useState } from "react";

/**
 * Server-side first guess at a viewport-fitted font size.
 *
 * This is ONLY the pre-hydration estimate. It assumes an average character
 * advance, which is wrong for every string by a different amount — "SELENE
 * LABS" is mostly wide caps and under-fills, "that works" over-fills. Getting
 * it right by constant-tuning is not possible: the error depends on which
 * letters you typed.
 *
 * useFitText replaces this with a real measurement as soon as the font is
 * ready. The estimate exists only so the first paint is roughly the right
 * size instead of jumping.
 */
const ADVANCE = 0.54; // Bricolage Grotesque at wdth 75, averaged

export function fitVw(
  text: string,
  { fill = 1, min = 4, max = 30 }: { fill?: number; min?: number; max?: number } = {},
) {
  const weighted =
    text.replace(/\s/g, "").length + text.split(/\s/).length * 0.35;
  const vw = (100 * fill) / (weighted * ADVANCE);
  const clamped = Math.max(min, Math.min(max, vw));
  return `clamp(1.75rem, ${clamped.toFixed(2)}vw, 24rem)`;
}

/**
 * Fit a single line of text to the width of its container, by measuring it.
 *
 * The element is measured once at a known size, then scaled by the ratio of
 * available width to measured width. One measurement is enough because text
 * width is linear in font size — there is no need to binary-search.
 *
 * Three things this has to get right:
 *
 *  1. Re-measure after the webfont loads. Measuring against the fallback and
 *     stopping there is the classic way to end up with a line that misses the
 *     margin by 15%.
 *  2. Watch the container's WIDTH only. Observing its size naively feeds the
 *     element's own height change back in and the observer loops forever.
 *  3. Never wrap. The measurement assumes one line; `white-space: nowrap`
 *     comes from the `.bleed` utility on the span.
 */
/**
 * `max` is a backstop against absurdity, not a design constraint. Capping it
 * low makes short strings ("LocBot") stop well short of the margin while long
 * ones reach it, so a column of supposedly full-bleed headings comes out
 * ragged. Everything should touch both margins; only pathological input
 * should ever hit the ceiling.
 */
export function useFitText(text: string, { max = 1200, fill = 0.82 } = {}) {
  const ref = useRef<HTMLSpanElement | null>(null);
  const [size, setSize] = useState<number | null>(null);
  const lastWidth = useRef(-1);

  const measure = useCallback(() => {
    const el = ref.current;
    const box = el?.parentElement;
    if (!el || !box) return;

    const style = getComputedStyle(box);
    const avail =
      box.clientWidth -
      parseFloat(style.paddingLeft) -
      parseFloat(style.paddingRight);
    if (avail <= 0) return;

    // Measure at a known size; width scales linearly with it.
    //
    // `width: max-content` during the probe is essential. The .bleed utility
    // sets width:100%, so scrollWidth would otherwise report the CONTAINER's
    // width, the ratio would always come out as exactly 1, and every line
    // would render at the probe size — looking arbitrary and never touching
    // the right margin.
    const PROBE = 100;
    const prevSize = el.style.fontSize;
    const prevWidth = el.style.width;
    el.style.fontSize = `${PROBE}px`;
    el.style.width = "max-content";
    const natural = el.getBoundingClientRect().width;
    el.style.fontSize = prevSize;
    el.style.width = prevWidth;
    if (!natural) return;

    setSize(Math.min(max, (avail / natural) * PROBE * fill));
  }, [max, fill]);

  useLayoutEffect(() => {
    measure();

    // Webfonts land after first paint; a measurement taken against the
    // fallback face is wrong by however much the two differ.
    document.fonts?.ready.then(measure).catch(() => {});

    const box = ref.current?.parentElement;
    if (!box) return;

    const ro = new ResizeObserver((entries) => {
      const w = Math.round(entries[0].contentRect.width);
      if (w === lastWidth.current) return; // height-only change: ignore
      lastWidth.current = w;
      measure();
    });
    ro.observe(box);
    return () => ro.disconnect();
  }, [text, measure]);

  return { ref, size };
}
