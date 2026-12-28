import { Reveal } from "./Reveal";
import { people, site } from "@/content/site";


/**
 * The conversion moment: a direct calendar booking, on a full-bleed blue
 * ground so it reads as the end of the document rather than another row.
 *
 * No form. A form asks the reader to do work before they have anything to
 * gain, and the chapters above have already made the argument.
 *
 * With `bookingUrl` unset this falls back to the email addresses rather than
 * linking nowhere — a dead CTA is worse than a plain one.
 *
 * Every address in `people` is listed, not just the first. This block read
 * site.email, a single string, so adding Alfred to `people` lit him up in
 * the studio card and the footer but silently left him out of the one place
 * on the page that actually asks the reader to make contact. Each card is
 * labelled with a name, because two bare gmail addresses stacked on a blue
 * field give the reader no way to choose between them.
 */
export function Engage() {
  const hasBooking = Boolean(site.bookingUrl);
  const heading = "Tell us what you are building";

  /* One booking link when there is one, otherwise a card per person. */
  const cards = hasBooking
    ? [{ key: "book", label: "Book directly", value: site.bookingLabel, href: site.bookingUrl! }]
    : people
        .filter((person) => person.email)
        .map((person) => ({
          key: person.email!,
          label: person.name,
          value: person.email!,
          href: `mailto:${person.email}`,
        }));

  return (
    <section id="engage" className="bg-volt px-6 py-20 md:px-12 md:py-28">
      <Reveal>
        <p className="label mb-8 !text-onvolt/70">Work with us</p>
      </Reveal>

      <Reveal variant="mask">
        <h2 className="display heading-xl text-onvolt">{heading}</h2>
      </Reveal>

      <div className="mt-12 grid gap-8 md:grid-cols-12">
        <Reveal delay={0.08} className="md:col-span-5">
          <p className="max-w-[46ch] leading-relaxed text-onvolt/80">
            Thirty minutes, no deck. Bring the problem as it actually is &mdash;
            half-formed is fine. You will leave the call knowing whether
            it is worth building, and roughly what it takes.
          </p>
        </Reveal>

        <div className="md:col-span-6 md:col-start-7">
          {cards.map((card, i) => (
            <Reveal key={card.key} delay={0.14 + i * 0.07}>
              <a
                href={card.href}
                {...(hasBooking
                  ? { target: "_blank", rel: "noopener noreferrer" }
                  : {})}
                className={`group relative block overflow-hidden border border-onvolt/40 p-7 md:p-9 ${
                  i > 0 ? "mt-4 md:mt-5" : ""
                }`}
              >
                <span
                  aria-hidden="true"
                  className="absolute inset-0 origin-left scale-x-0 bg-onvolt transition-transform duration-500 ease-[cubic-bezier(0.16,1,0.3,1)] group-hover:scale-x-100 group-focus-visible:scale-x-100"
                />
                <span className="label relative !text-onvolt/70 transition-colors duration-500 group-hover:!text-volt/60">
                  {card.label}
                </span>
                {/* The address sets smaller than it did as a lone card: two
                    of these stack, and gmail addresses are long enough that
                    the old clamp broke them across lines on a laptop. */}
                <span className="display relative mt-3 flex items-baseline justify-between gap-6 text-[clamp(1.125rem,2.1vw,1.75rem)] break-all text-onvolt transition-colors duration-500 group-hover:text-volt">
                  {card.value}
                  <span
                    aria-hidden="true"
                    className="shrink-0 transition-transform duration-500 group-hover:translate-x-2"
                  >
                    &rarr;
                  </span>
                </span>
              </a>
            </Reveal>
          ))}
        </div>
      </div>
    </section>
  );
}
