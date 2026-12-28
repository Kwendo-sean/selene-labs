import { Reveal } from "./Reveal";
import { people, site } from "@/content/site";


/**
 * The team, given the full width.
 *
 * The heading introduces the people rather than characterising the size of
 * the group: more names are coming, and a headline built around being small
 * would have to be rewritten the moment one is added.
 */
export function Studio() {
  const heading = "Meet the team";

  return (
    <section id="studio" className="border-t border-line px-6 py-20 md:px-12 md:py-28">
      <Reveal>
        <p className="label mb-8">The studio</p>
      </Reveal>

      <Reveal variant="mask">
        <h2 className="display heading-xl">{heading}</h2>
      </Reveal>

      <div className="mt-12 grid gap-10 md:grid-cols-12">
        <Reveal delay={0.08} className="md:col-span-5">
          {/* The method, not the roster. What this section was missing was
              any account of how the work actually starts — it went straight
              from "we are a product studio" to two names.

              Two paragraphs, because they are two moves: understand the
              conditions, then build for them. Run together as one sentence
              the turn between them disappeared. Copy lives in site.ts. */}
          {site.method.map((para, i) => (
            <p
              key={i}
              className={`max-w-[52ch] leading-relaxed text-ink-2 ${i > 0 ? "mt-5" : ""}`}
            >
              {para}
            </p>
          ))}
          <p className="mt-5 max-w-[52ch] leading-relaxed text-ink-2">
            We do all of it ourselves. The five products above are live, in
            the hands of real users, and maintained by the same two people
            who shipped them.
          </p>
        </Reveal>

        <ul className="grid gap-px border border-line bg-line md:col-span-6 md:col-start-7 sm:grid-cols-2">
          {people.map((person, i) => (
            <Reveal as="li" key={person.name} delay={0.14 + i * 0.07}>
              <div className="h-full bg-page p-6">
                <p className="display text-3xl md:text-4xl">{person.name}</p>
                {person.role ? (
                  <p className="label mt-2">{person.role}</p>
                ) : null}
                {person.email ? (
                  <a
                    href={`mailto:${person.email}`}
                    className="label link-rule mt-3 inline-block py-2 !text-ink"
                  >
                    {person.email}{" "}
                    <span className="text-signal">&#8599;</span>
                  </a>
                ) : null}
              </div>
            </Reveal>
          ))}
        </ul>
      </div>
    </section>
  );
}
