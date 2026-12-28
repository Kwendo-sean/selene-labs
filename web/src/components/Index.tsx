"use client";

import { useState } from "react";
import { Reveal } from "./Reveal";
import type { Project } from "@/content/site";

/**
 * The index — five products as a table, not as cards.
 *
 * Hovering a row floods it with blue and pushes the contents right, while
 * everything else dims. It behaves like a selection in a console, which is
 * the whole register the page is after.
 */
export function Index({ projects }: { projects: Project[] }) {
  const [active, setActive] = useState<string | null>(null);

  return (
    <section id="index" className="border-t border-line px-6 py-16 md:px-12 md:py-20">
      <Reveal>
        <div className="mb-6 flex items-baseline justify-between">
          <p className="label">Index</p>
          <p className="label tabular-nums">
            {String(projects.length).padStart(2, "0")} entries
          </p>
        </div>
      </Reveal>

      <ul onMouseLeave={() => setActive(null)}>
        {projects.map((p, i) => (
          <Reveal as="li" key={p.index} delay={i * 0.04}>
            <a
              href={`#chapter-${p.index}`}
              onMouseEnter={() => setActive(p.index)}
              onFocus={() => setActive(p.index)}
              onBlur={() => setActive(null)}
              className={`group relative flex items-center gap-5 overflow-hidden border-b border-line px-3 py-4 transition-colors duration-400 group-hover:text-onvolt hover:text-onvolt focus-visible:text-onvolt md:gap-10 ${
                active && active !== p.index ? "text-ink-3" : "text-ink"
              }`}
            >
              <span
                aria-hidden="true"
                className="absolute inset-0 -z-10 origin-left scale-x-0 bg-volt transition-transform duration-500 ease-[cubic-bezier(0.16,1,0.3,1)] group-hover:scale-x-100 group-focus-visible:scale-x-100"
              />
              <span className="label !text-current tabular-nums transition-transform duration-500 group-hover:translate-x-2">
                {p.index}
              </span>
              <span className="display flex-1 text-[clamp(1.5rem,3.4vw,2.75rem)] transition-transform duration-500 group-hover:translate-x-2">
                {p.name}
              </span>
              <span className="label !text-current hidden md:inline">
                {p.sector}
              </span>
              <span aria-hidden="true" className="text-sm">
                &#8595;
              </span>
            </a>
          </Reveal>
        ))}
      </ul>
    </section>
  );
}
