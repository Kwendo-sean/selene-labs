import { site } from "@/content/site";

import { Reveal } from "./Reveal";

/**
 * The evidence for the claim made under the hero, as a full-bleed electric
 * blue block.
 *
 * The only way to make a section feel like a different room is to change
 * the ground entirely, so this one is full-bleed volt.
 *
 * It used to open with "Built for the real world." and close with the
 * sign-off, with the pillars in between. Both of those moved up to join
 * the rest of the positioning copy under the hero, where the argument they
 * belong to is now made in one piece. What is left is the part that was
 * always doing its own work: three specific, checkable claims.
 *
 * "The through-line" carries the heading now. It is an h2 rather than a
 * plain label so the section still has a heading in the outline — it is
 * styled small, but structurally it is what the pillars hang from.
 */
export function Statement() {
  /* The vertical padding is tighter than it was. It was set when a display
     headline and a sign-off bracketed the pillars; with only three short
     columns left, that much air read as a section whose heading had failed
     to load rather than as a deliberate band. */
  return (
    <section className="bg-volt px-6 py-14 md:px-12 md:py-20">
      <Reveal>
        <h2 className="label !text-onvolt/70">The through-line</h2>
      </Reveal>

      <div className="mt-10 grid gap-px border-t border-onvolt/25 md:grid-cols-3">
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
