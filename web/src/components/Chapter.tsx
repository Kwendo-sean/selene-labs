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
 */
export function Chapter({ project, n }: { project: Project; n: number }) {
  const flipped = n % 2 === 0;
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
      className="scroll-mt-20 border-t border-line px-6 py-16 md:px-12 md:py-24"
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
            <dl className="flex flex-wrap gap-x-8 gap-y-2 border-b border-line pb-4">
              <div className="flex gap-2">
                <dt className="label">Idx</dt>
                <dd className="label !text-ink tabular-nums">
                  {project.index}
                </dd>
              </div>
              <div className="flex gap-2">
                <dt className="label">Sector</dt>
                <dd className="label !text-ink">{project.sector}</dd>
              </div>
              <div className="flex gap-2">
                <dt className="label">Status</dt>
                <dd className="label flex items-center gap-1.5 !text-ink">
                  {project.status === "Live" ? (
                    <span className="blip h-1.5 w-1.5 bg-volt" aria-hidden="true" />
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
            <p className="mt-5 max-w-[48ch] leading-relaxed text-ink-2">
              {project.body}
            </p>
          </Reveal>

          <Reveal delay={0.2}>
            <a
              href={project.href}
              target="_blank"
              rel="noopener noreferrer"
              className="label link-rule mt-8 inline-block self-start py-3.5 !text-ink"
            >
              {project.display} &#8599;
            </a>
          </Reveal>
        </div>
      </div>
    </article>
  );
}
