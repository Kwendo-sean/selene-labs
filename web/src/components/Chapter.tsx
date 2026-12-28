"use client";

import { useRef } from "react";
import { motion, useReducedMotion, useScroll, useTransform } from "motion/react";
import { Reveal } from "./Reveal";
import { Plate } from "./Plate";

import type { Project } from "@/content/site";

/**
 * One product.
 *
 * The name runs edge to edge above the spread, so each chapter opens the way
 * the cover does. Below it the plate and the specification sit side by side,
 * alternating which side the plate takes so the eye crosses the page as you
 * scroll — the thing that makes a sequence feel edited rather than listed.
 *
 * Every second chapter also inverts to ink. Five of these in a row on the
 * page ground was four thousand pixels of the same spread, and crossing the
 * page was not enough on its own to tell them apart. The ground does it at a
 * glance: light, dark, light, dark, light, the way a book alternates recto
 * and verso. Ink rather than more volt deliberately — volt is already the
 * cover, the statement and the contact band, and a fourth blue block would
 * have read as the page running out of ideas rather than as emphasis. It
 * also suits the plates, which are blue duotones and are at their best on
 * black.
 */
export function Chapter({ project, n }: { project: Project; n: number }) {
  const flipped = n % 2 === 0;
  // Tied to the same parity as the plate's side, so the two reinforce each
  // other instead of setting up a second, competing rhythm.
  const inverted = flipped;
  const reduced = useReducedMotion();
  const ref = useRef<HTMLElement>(null);

  const { scrollYProgress } = useScroll({
    target: ref,
    offset: ["start end", "end start"],
  });
  // Subtle. Parallax you consciously notice is parallax that went too far.
  const plateY = useTransform(scrollYProgress, [0, 1], ["-5%", "6%"]);

  return (
    <article
      id={`chapter-${project.index}`}
      data-chapter={n}
      ref={ref}
      className={`scroll-mt-20 border-t px-6 py-16 md:px-12 md:py-24 ${
        inverted ? "border-ink bg-ink text-page" : "border-line"
      }`}
    >
      <Reveal variant="mask">
        <h2 className="display heading-xl">{project.name}</h2>
      </Reveal>

      <div className="mt-10 grid gap-8 md:grid-cols-12 md:gap-10">
        {/* ── Plate ───────────────────────────────────────────────── */}
        <div
          className={`md:col-span-7 ${
            flipped ? "md:order-2 md:col-start-6" : "md:order-1"
          }`}
        >
          <Reveal>
            <div className="relative aspect-16/10 overflow-hidden">
              <motion.div
                style={reduced ? undefined : { y: plateY }}
                className="absolute inset-[-6%]"
              >
                <Plate
                  src={project.image}
                  alt={project.alt}
                  label="Plate to come"
                  className="h-full w-full"
                />
              </motion.div>
            </div>
          </Reveal>
        </div>

        {/* ── Specification ───────────────────────────────────────── */}
        <div
          className={`flex flex-col justify-end md:col-span-4 ${
            flipped ? "md:order-1 md:col-start-1" : "md:order-2 md:col-start-9"
          }`}
        >
          <Reveal>
            {/* The one rule on the page that is not a hairline. It carries
                the accent, so it has to have enough weight to be read as a
                choice rather than as a border that went wrong. */}
            <dl className="flex flex-wrap gap-x-8 gap-y-2 border-b-2 border-signal pb-4">
              <div className="flex gap-2">
                <dt className={`label ${inverted ? "!text-page/55" : ""}`}>Idx</dt>
                <dd className={`label tabular-nums ${inverted ? "!text-page" : "!text-ink"}`}>
                  {project.index}
                </dd>
              </div>
              <div className="flex gap-2">
                <dt className={`label ${inverted ? "!text-page/55" : ""}`}>Sector</dt>
                <dd className={`label ${inverted ? "!text-page" : "!text-ink"}`}>
                  {project.sector}
                </dd>
              </div>
              <div className="flex gap-2">
                <dt className={`label ${inverted ? "!text-page/55" : ""}`}>Status</dt>
                <dd
                  className={`label flex items-center gap-1.5 ${
                    inverted ? "!text-page" : "!text-ink"
                  }`}
                >
                  {project.status === "Live" ? (
                    /* Signal, on both grounds. This was volt, which on
                       near-black is 1.5:1 — a shadow rather than a lit
                       indicator. Red clears 4:1 on either ground, so the dot
                       no longer has to change colour to stay visible. */
                    <span className="blip h-1.5 w-1.5 bg-signal" aria-hidden="true" />
                  ) : null}
                  {project.status}
                </dd>
              </div>
            </dl>
          </Reveal>

          <Reveal delay={0.08}>
            <p className="display mt-6 text-[clamp(1.5rem,2.4vw,2.25rem)]">
              {project.line}
            </p>
          </Reveal>

          <Reveal delay={0.14}>
            <p
              className={`mt-5 max-w-[48ch] leading-relaxed ${
                inverted ? "text-page/70" : "text-ink-2"
              }`}
            >
              {project.body}
            </p>
          </Reveal>

          <Reveal delay={0.2}>
            <a
              href={project.href}
              target="_blank"
              rel="noopener noreferrer"
              className={`label link-rule mt-8 inline-block self-start py-3.5 ${
                inverted ? "!text-page" : "!text-ink"
              }`}
            >
              {project.display}{" "}
              {/* The glyph takes the accent, the label keeps the ground's
                  text colour — the link still reads as text, with a mark on
                  it. The underline is currentColor, so it stays ink or page
                  rather than following the arrow. */}
              <span className="text-signal">&#8599;</span>
            </a>
          </Reveal>
        </div>
      </div>
    </article>
  );
}
