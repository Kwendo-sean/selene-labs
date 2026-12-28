"use client";

import { motion, useReducedMotion } from "motion/react";
import { site } from "@/content/site";
import { Plate } from "./Plate";
import { Wordmark } from "./Wordmark";

/**
 * The cover.
 *
 * With a hero video the whole first screen IS the video: the nav sits on top
 * of it and the name sits in the middle of it. An earlier version ran the
 * video as a band between a white nav and a white paragraph, which read as a
 * rectangle pasted into the page rather than as the top of the page. Media
 * that stops short of the edges always looks inserted; media that owns the
 * whole viewport looks like the site.
 *
 * Without a video the page opens light, the name knocked out of a still.
 */
export function Opening() {
  const reduced = useReducedMotion();
  const onVideo = Boolean(site.heroVideo);

  const nav = (
    <nav
      className={[
        "grid grid-cols-2 items-center gap-4 border-b px-6 py-5 md:grid-cols-4 md:px-12",
        onVideo ? "relative z-10 border-ink/15" : "border-line",
      ].join(" ")}
    >
      <a
        href="#index"
        className="label link-rule inline-block py-3.5 !text-ink"
      >
        Work
      </a>
      <a
        href="#studio"
        className="label link-rule hidden py-3.5 md:inline-block !text-ink"
      >
        Studio
      </a>
      <span
        className={`label hidden text-center md:block md:text-left ${
          onVideo ? "!text-ink-2" : ""
        }`}
      >
        {site.city} — {site.country}
      </span>
      <a
        href="#engage"
        className="label link-rule inline-block justify-self-end py-3.5 !text-ink"
      >
        Contact
      </a>
    </nav>
  );

  return (
    <section id="top" className="relative">
      {onVideo ? (
        <div className="relative isolate flex min-h-svh flex-col overflow-hidden bg-page">
          <video
            className="absolute inset-0 h-full w-full object-cover"
            src={site.heroVideo!}
            poster={site.heroImage ?? undefined}
            autoPlay
            muted
            loop
            playsInline
            preload="metadata"
            // Decorative: the name over it carries the meaning.
            aria-hidden="true"
          />
          {/* A light wash, not a dark one. The footage runs from near-black to a
              blown-out shaft of light, so blue type over a dark scrim would
              vanish into the shaft at the same time as it reads in the
              shadows. Washing the whole frame toward the page colour flattens
              that range, so the blue holds everywhere. Flat, not a gradient —
              the page has no gradients anywhere. */}
          <div aria-hidden className="absolute inset-0 bg-page/68" />

          {nav}

          <div className="relative z-10 flex flex-1 items-center">
            <Wordmark />
          </div>
        </div>
      ) : (
        <>
          {nav}
          <div className="pt-20 md:pt-28">
            <Wordmark />
          </div>
        </>
      )}

      <div className="px-6 py-16 md:px-12 md:py-20">
        <motion.p
          className="mx-auto max-w-[62ch] text-center leading-relaxed text-ink-2"
          initial={reduced ? false : { opacity: 0, y: 14 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.9, delay: 0.4, ease: [0.16, 1, 0.3, 1] }}
        >
          {site.intro}
        </motion.p>
      </div>

      {/* ── Cover band ──────────────────────────────────────────────
          Four plates. One wide photograph would crop a portrait artefact to
          nothing; four states the pairing outright and gives the eye
          somewhere to travel. */}
      <motion.div
        className="grid grid-cols-2 gap-px bg-line md:grid-cols-4"
        initial={reduced ? false : { opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ duration: 1.1, delay: 0.3 }}
      >
        {site.coverPlates.map((plate, i) => (
          <Plate
            key={plate.src}
            src={plate.src}
            alt={plate.alt}
            className="aspect-3/4 w-full"
            priority={i < 2}
          />
        ))}
      </motion.div>
    </section>
  );
}
