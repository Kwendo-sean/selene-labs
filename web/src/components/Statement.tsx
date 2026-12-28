import { site } from "@/content/site";

import { Reveal } from "./Reveal";

/**
 * The positioning, as a full-bleed electric blue block.
 *
 * On a navy page the only way to make a section feel like a different room
 * is to change the ground entirely — the reference alternates navy and blue
 * exactly this way. Each line is measured to the viewport, so all three
 * touch both margins and stack into a solid field of type.
 */
export function Statement() {
  const lines = ["We build", "software", "that works."];

  return (
    <section className="bg-volt px-6 py-20 md:px-12 md:py-28">
      <Reveal>
        <p className="label mb-10 !text-onvolt/70">The through-line</p>
      </Reveal>

      <h2 className="display heading-xl text-onvolt">
        {lines.map((line, i) => (
          <Reveal key={line} variant="mask" delay={i * 0.08}>
            <span className="block whitespace-nowrap">{line}</span>
          </Reveal>
        ))}
      </h2>

      <div className="mt-16 grid gap-px border-t border-onvolt/25 md:grid-cols-3">
        {site.pillars.map((pillar, i) => (
          <Reveal key={pillar.k} delay={0.1 + i * 0.07}>
            <div className="border-onvolt/25 py-8 md:border-r md:pr-8 md:last:border-r-0">
              <p className="label !text-onvolt/70">{pillar.k}</p>
              <h3 className="display mt-3 text-3xl text-onvolt md:text-4xl">
                {pillar.h}
              </h3>
              <p className="mt-3 max-w-[40ch] text-sm leading-relaxed text-onvolt/75">
                {pillar.p}
              </p>
            </div>
          </Reveal>
        ))}
      </div>
    </section>
  );
}
