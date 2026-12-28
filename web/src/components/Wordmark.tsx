"use client";

import { motion, useReducedMotion } from "motion/react";
import { fitVw, useFitText } from "@/lib/fit";
import { site } from "@/content/site";

/**
 * The name, set to span the viewport.
 *
 * Two modes, decided by whether a hero video exists:
 *
 *   VIDEO → plain type laid over the footage. Opening owns the video element
 *           so it can cover the nav as well; this component only draws the
 *           word. An earlier version knocked the video out of the letterforms,
 *           which is a neat trick and the wrong one at this scale: the letters
 *           are narrow vertical slots, so ten seconds of footage showed up as
 *           a few grey slivers and the motion was wasted.
 *
 *   STILL → `background-clip: text` knockout. With no motion to waste the
 *           knockout beats a photo sitting behind type at low opacity, which
 *           muddies the picture and the words at the same time.
 */
export function Wordmark() {
  const reduced = useReducedMotion();
  const word = site.name.toUpperCase();
  const [first, second] = word.split(" ");

  // The wordmark is the one place edge-to-edge is the point; just short
  // of the full width so it has air rather than jamming both margins.
  const FILL = 0.94;
  const line = useFitText(word, { fill: FILL });
  const top = useFitText(first, { fill: FILL });
  const bottom = useFitText(second, { fill: FILL });

  const px = (n: number | null, text: string) =>
    n ? `${n}px` : fitVw(text, { fill: FILL });

  const rise = (delay: number) =>
    ({
      initial: reduced ? false : { y: "104%" },
      animate: { y: "0%" },
      transition: { duration: 1.1, delay, ease: [0.16, 1, 0.3, 1] },
    }) as const;

  if (site.heroVideo) {
    /**
     * One line on a wide screen, two stacked on a phone.
     *
     * Set as a single line at 390px the name came out around 60px tall in an
     * 844px viewport — seven per cent of the screen, against twenty-six on a
     * desktop. It stopped being the masthead and became a caption lying on
     * the footage. Breaking it in two roughly quadruples the area without
     * touching anything else.
     *
     * Each line is fitted on its own, so SELENE and LABS reach the same two
     * margins at different sizes rather than sharing one size and leaving
     * the shorter word hanging. That is the point of a measured setting.
     *
     * Three spans and not one, because the two layouts need different font
     * sizes and a font size is not something a media query can derive. The
     * hidden one measures nothing — useFitText bails when the box has no
     * width — and re-measures when a resize crosses the breakpoint and
     * reveals it.
     *
     * The visible spans are all aria-hidden and the name is carried once in
     * an sr-only span, so a screen reader does not read it twice, and does
     * not read it zero times when the branch it would have read is display:
     * none.
     */
    return (
      <h1 className="display wordmark w-full px-6 md:px-12">
        <span className="sr-only">{site.name}</span>

        <span aria-hidden="true" className="block md:hidden">
          <span className="block overflow-hidden">
            <motion.span
              ref={top.ref}
              className="bleed text-onvolt"
              style={{ fontSize: px(top.size, first) }}
              {...rise(0.05)}
            >
              {first}
            </motion.span>
          </span>
          <span className="block overflow-hidden">
            <motion.span
              ref={bottom.ref}
              className="bleed text-onvolt"
              style={{ fontSize: px(bottom.size, second) }}
              {...rise(0.17)}
            >
              {second}
            </motion.span>
          </span>
        </span>

        <span aria-hidden="true" className="hidden overflow-hidden md:block">
          <motion.span
            ref={line.ref}
            className="bleed text-onvolt"
            style={{ fontSize: px(line.size, word) }}
            {...rise(0.05)}
          >
            {word}
          </motion.span>
        </span>
      </h1>
    );
  }

  const fontSize = px(line.size, word);

  return (
    <h1 className="display wordmark overflow-hidden px-6 md:px-12">
      <motion.span
        ref={line.ref}
        className="clip-text bleed bg-cover bg-center bg-no-repeat text-ink"
        style={{
          fontSize,
          backgroundImage: site.heroImage ? `url(${site.heroImage})` : undefined,
        }}
        {...rise(0.05)}
      >
        {word}
      </motion.span>
    </h1>
  );
}
