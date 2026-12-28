import { site, projects, people } from "@/content/site";
import { FitLine } from "./FitLine";

/**
 * Footer, with the wordmark ghosted at full bleed behind the columns — the
 * reference's closing move, and the thing that stops a footer reading as an
 * afterthought.
 *
 * No invented registration details: Selene Labs is not a registered entity
 * yet, so it says "Selene Labs" and stops there.
 */
export function Colophon() {
  const year = new Date().getFullYear();
  const wordmark = site.name.toUpperCase();

  return (
    <footer className="relative mt-auto overflow-hidden border-t border-line px-6 pb-8 pt-16 md:px-12">
      {/* Ghosted wordmark. aria-hidden — it is texture, and the name is
          already announced by the colophon below.
          Hidden under md: at phone width the footer columns stack, so the
          colophon runs down into the ghost and the two sit on top of each
          other. There is no room for a background layer on a narrow screen. */}
      <span
        aria-hidden="true"
        className="display pointer-events-none absolute inset-x-0 bottom-2 hidden select-none text-ink/[0.06] md:block"
      >
        <FitLine text={wordmark} className="bleed" />
      </span>

      <div className="relative grid gap-10 md:grid-cols-4">
        <div>
          <p className="label mb-3">Studio</p>
          <p className="display text-2xl">{site.legalName}</p>
          <p className="label mt-2">
            {site.city} — {site.country}
          </p>
        </div>

        <nav aria-label="Work">
          <p className="label mb-3">Work</p>
          <ul className="flex flex-col gap-1.5">
            {projects.map((p) => (
              <li key={p.index}>
                <a
                  href={p.href}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="label link-rule inline-block py-3.5 !text-ink"
                >
                  {p.name}
                </a>
              </li>
            ))}
          </ul>
        </nav>

        <div>
          <p className="label mb-3">Contact</p>
          {/* Everyone with a published address, not just the studio one.
              Two people run this and a reader who already knows which of
              them they want should not have to go through a shared inbox.
              People without an address are skipped rather than listed
              unlinked — a footer is not the place to advertise a gap. */}
          <ul>
            {people
              .filter((person) => person.email)
              .map((person) => (
                <li key={person.name}>
                  <a
                    href={`mailto:${person.email}`}
                    className="label link-rule inline-block py-3.5 !text-ink"
                  >
                    {person.email}
                  </a>
                </li>
              ))}
          </ul>
        </div>

        <p className="label md:text-right">
          &copy; {year} {site.legalName}
        </p>
      </div>
    </footer>
  );
}
