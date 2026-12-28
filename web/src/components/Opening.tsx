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
        onVideo ? "relative z-10 border-page/20" : "border-line",
      ].join(" ")}
    >
      <a
        href="#index"
        className={`label link-rule inline-block py-3.5 ${onVideo ? "!text-page" : "!text-ink"}`}
      >
        Work
      </a>
      <a
        href="#studio"
        className={`label link-rule hidden py-3.5 md:inline-block ${
          onVideo ? "!text-page" : "!text-ink"
        }`}
      >
        Studio
      </a>
      <span
        className={`label hidden text-center md:block md:text-left ${
          onVideo ? "!text-page/70" : ""
        }`}
      >
        {site.city} — {site.country}
      </span>
      <a
        href="#engage"
        className={`label link-rule inline-block justify-self-end py-3.5 ${
          onVideo ? "!text-page" : "!text-ink"
        }`}
      >
        Contact
      </a>
    </nav>
  );

  return (
    <section id="top" className="relative">
      {onVideo ? (
        <div className="relative isolate flex min-h-svh flex-col overflow-hidden bg-volt">
          {/* The cover is a volt ground with the footage screened into it,
              which is the same duotone the plates further down are printed in.
              Earlier passes fought to make blue type legible over the raw
              footage; the answer was that volt is a ground here as everywhere
              else, and the type on it is onvolt. `isolate` keeps the blend
              inside this box so the nav and the name composite on top of it
              normally rather than screening into it too. */}
          <video
            /* The footage is 16:9 and a phone is about 9:19.5, so object-cover
               throws away most of the width. Centred, the slice it keeps is
               the figure's arm and the subject's head sits off the right
               edge. Biasing right and up puts the face back in the top half,
               above the wordmark. Phones only — on a wide screen the whole
               frame is already visible and centre is correct. */
            className="absolute inset-0 h-full w-full object-cover object-[70%_35%] mix-blend-screen md:object-center [filter:grayscale(1)_contrast(1.15)_brightness(0.95)]"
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
          {/* Screen only ever lightens, so the duotone has no shadows of its
              own to sit the type against. This veil puts them back. Flat, not
              a gradient — the page has no gradients anywhere. */}
          <div aria-hidden className="absolute inset-0 bg-cover-veil/30" />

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
