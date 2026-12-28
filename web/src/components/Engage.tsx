import { Reveal } from "./Reveal";
import { site } from "@/content/site";


/**
 * The conversion moment: a direct calendar booking, on a full-bleed blue
 * ground so it reads as the end of the document rather than another row.
 *
 * No form. A form asks the reader to do work before they have anything to
 * gain, and the chapters above have already made the argument.
 *
 * With `bookingUrl` unset this falls back to the email address rather than
 * linking nowhere — a dead CTA is worse than a plain one.
 */
export function Engage() {
  const hasBooking = Boolean(site.bookingUrl);
  const href = site.bookingUrl ?? `mailto:${site.email}`;
  const label = hasBooking ? site.bookingLabel : site.email;
  const heading = "Tell us what you are building";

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

        <Reveal delay={0.14} className="md:col-span-6 md:col-start-7">
          <a
            href={href}
            {...(hasBooking
              ? { target: "_blank", rel: "noopener noreferrer" }
              : {})}
            className="group relative block overflow-hidden border border-onvolt/40 p-7 md:p-9"
          >
            <span
              aria-hidden="true"
              className="absolute inset-0 origin-left scale-x-0 bg-onvolt transition-transform duration-500 ease-[cubic-bezier(0.16,1,0.3,1)] group-hover:scale-x-100 group-focus-visible:scale-x-100"
            />
            <span className="label relative !text-onvolt/70 transition-colors duration-500 group-hover:!text-volt/60">
              {hasBooking ? "Book directly" : "Get in touch"}
            </span>
            <span className="display relative mt-3 flex items-baseline justify-between gap-6 text-[clamp(1.5rem,3.2vw,2.5rem)] text-onvolt transition-colors duration-500 group-hover:text-volt">
              {label}
              <span
                aria-hidden="true"
                className="transition-transform duration-500 group-hover:translate-x-2"
              >
                &rarr;
              </span>
            </span>
          </a>
        </Reveal>
      </div>
    </section>
  );
}
