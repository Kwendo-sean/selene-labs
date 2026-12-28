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
  // The wordmark is the one place edge-to-edge is the point; just short
  // of the full width so it has air rather than jamming both margins.
  const { ref, size } = useFitText(word, { fill: 0.94 });
  const fontSize = size ? `${size}px` : fitVw(word, { fill: 0.94 });

  const rise = {
    initial: reduced ? false : { y: "104%" },
    animate: { y: "0%" },
    transition: { duration: 1.1, delay: 0.05, ease: [0.16, 1, 0.3, 1] },
  } as const;

  if (site.heroVideo) {
    return (
      <h1 className="display wordmark w-full overflow-hidden px-6 md:px-12">
        <motion.span
          ref={ref}
          className="bleed wordmark-slip text-onvolt"
          style={{ fontSize }}
          {...rise}
        >
          {word}
        </motion.span>
      </h1>
    );
  }

  return (
    <h1 className="display wordmark overflow-hidden px-6 md:px-12">
      <motion.span
        ref={ref}
        className="clip-text bleed bg-cover bg-center bg-no-repeat text-ink"
        style={{
          fontSize,
          backgroundImage: site.heroImage ? `url(${site.heroImage})` : undefined,
        }}
        {...rise}
      >
        {word}
      </motion.span>
    </h1>
  );
}
