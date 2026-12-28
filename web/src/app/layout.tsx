import type { Metadata } from "next";
import {
  Bricolage_Grotesque,
  Instrument_Sans,
  Martian_Mono,
} from "next/font/google";
import "./globals.css";
import { people, projects, site } from "@/content/site";

/**
 * Bricolage Grotesque / Instrument Sans / Martian Mono.
 *
 * Four earlier passes were wrong, recorded so they aren't repeated:
 *   Bodoni Moda      — didone; hairlines vanish on a backlit screen.
 *   Instrument Serif — readable, wrong register. The brief was Nous
 *                      Research's Hermes, not Hermes the fashion house.
 *   Oswald           — right family, not condensed enough to span a screen.
 *   Saira Extra Cond — condensed enough, but neutral to the point of
 *                      anonymous. Compression on its own isn't character.
 *
 * Bricolage Grotesque is variable on both optical size and WIDTH, so one
 * family gives a condensed cut for the edge-to-edge headlines and a normal
 * cut everywhere else — and unlike a stock condensed grotesque it has actual
 * drawn personality in the terminals.
 *
 * Martian Mono is wide and unmistakably technical, which is what the
 * metadata labels want. It is already wide, so the label tracking is pulled
 * in to compensate.
 *
 * No serifs, no italics.
 */
const display = Bricolage_Grotesque({
  variable: "--font-display-face",
  subsets: ["latin"],
  axes: ["opsz", "wdth"],
  display: "swap",
});

const body = Instrument_Sans({
  variable: "--font-body-face",
  subsets: ["latin"],
  display: "swap",
});

const mono = Martian_Mono({
  variable: "--font-mono-face",
  subsets: ["latin"],
  weight: ["400", "500"],
  display: "swap",
});

const url = "https://selenos.world";

/**
 * The <title> is the one line most people see before they see the site.
 * "Selene Labs — We build software that works." says who but not what, so
 * the search title carries the category and the city instead; the brand
 * stays first because that is what people type. The statement still leads
 * the page itself and the OG card, where the audience already has context.
 */
const title = `${site.name} — AI product studio in ${site.city}`;
const ogImage = {
  url: "/og.png",
  width: 1200,
  height: 630,
  alt: `${site.name} — ${site.statement}`,
  type: "image/png",
};

export const metadata: Metadata = {
  metadataBase: new URL(url),
  title: { default: title, template: `%s — ${site.name}` },
  description: site.description,
  applicationName: site.name,
  // The products are named because they are what someone would search
  // for by name after hearing about one of them in the field.
  keywords: [
    "software development Nairobi",
    "product studio Kenya",
    "AI software Kenya",
    "custom software Nairobi",
    ...projects.map((p) => p.name),
  ],
  authors: [{ name: site.name, url: `${url}/` }],
  creator: site.name,
  publisher: site.name,
  alternates: { canonical: "/" },
  openGraph: {
    type: "website",
    siteName: site.name,
    title,
    description: site.description,
    url: `${url}/`,
    locale: "en_KE",
    images: [ogImage],
  },
  twitter: {
    // summary_large_image with no image renders as a bare grey box, which
    // is worse than a plain summary card. The image is the whole point.
    card: "summary_large_image",
    title,
    description: site.description,
    images: [ogImage.url],
  },
  // No icons block: src/app/icon.png and src/app/apple-icon.png are file
  // conventions Next wires up itself, with a content hash in the URL. A
  // hand-written path here would have pointed at a file that did not
  // exist and 404'd on every page load.
  robots: {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
      "max-image-preview": "large",
      "max-snippet": -1,
      "max-video-preview": -1,
    },
  },
  category: "technology",
};

export const viewport = {
  // The page is light. A navy themeColor tinted the mobile browser chrome
  // a colour that appears nowhere on the site, and colorScheme: "dark"
  // told the UA to render form controls and scrollbars dark on a white
  // page — both were left over from an earlier dark draft.
  themeColor: "#faf9f7",
  colorScheme: "light",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="en"
      className={`${display.variable} ${body.variable} ${mono.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col overflow-x-clip">
        {/* ── Structured data ──────────────────────────────────────
            One @graph, not three separate <script> blocks: separate
            blocks are three unconnected entities to a crawler, whereas
            @id cross-references make them one organisation that
            publishes one website and makes five named products.

            The apex owns the Organization @id. The StudyOS pages on
            study.selenos.world reference that same @id as their
            publisher, so the two hosts describe ONE entity rather than
            two competing ones. Keep in step with
            AkilliFinal/landingpage.html if either changes. */}
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{
            __html: JSON.stringify({
              "@context": "https://schema.org",
              "@graph": [
                {
                  "@type": "Organization",
                  "@id": `${url}/#organization`,
                  name: site.name,
                  url: `${url}/`,
                  description: site.description,
                  slogan: site.statement,
                  // logo must be the square mark, not the OG card.
                  // Google renders it in knowledge panels at small sizes
                  // and a 1200x630 banner gets letterboxed to mush.
                  logo: {
                    "@type": "ImageObject",
                    "@id": `${url}/#logo`,
                    url: `${url}/icon.png`,
                    width: 512,
                    height: 512,
                  },
                  image: {
                    "@type": "ImageObject",
                    "@id": `${url}/#card`,
                    url: `${url}/og.png`,
                    width: 1200,
                    height: 630,
                  },
                  email: site.email,
                  address: {
                    "@type": "PostalAddress",
                    addressLocality: site.city,
                    addressCountry: "KE",
                  },
                  areaServed: { "@type": "Country", name: site.country },
                  founder: people.map((p) => ({
                    "@type": "Person",
                    name: p.name,
                  })),
                  // Every product is a live, reachable host. Listing them
                  // here is what lets a crawler connect five scattered
                  // subdomains back to one studio.
                  owns: projects.map((p) => ({
                    "@id": `${url}/#${p.name.toLowerCase().replace(/\s+/g, "-")}`,
                  })),
                },
                {
                  "@type": "WebSite",
                  "@id": `${url}/#website`,
                  url: `${url}/`,
                  name: site.name,
                  description: site.description,
                  publisher: { "@id": `${url}/#organization` },
                  inLanguage: "en-KE",
                },
                {
                  "@type": "WebPage",
                  "@id": `${url}/#webpage`,
                  url: `${url}/`,
                  name: `${site.name} — AI product studio in ${site.city}`,
                  description: site.description,
                  isPartOf: { "@id": `${url}/#website` },
                  about: { "@id": `${url}/#organization` },
                  primaryImageOfPage: { "@id": `${url}/#card` },
                  inLanguage: "en-KE",
                },
                ...projects.map((p) => ({
                  "@type": "SoftwareApplication",
                  "@id": `${url}/#${p.name.toLowerCase().replace(/\s+/g, "-")}`,
                  name: p.name,
                  url: p.href,
                  description: p.body,
                  applicationCategory: p.sector,
                  operatingSystem: "Web",
                  datePublished: p.year,
                  publisher: { "@id": `${url}/#organization` },
                  // No aggregateRating and no offers. Inventing either is
                  // a structured-data penalty, not a shortcut to stars.
                })),
              ],
            }),
          }}
        />
        <a
          href="#index"
          className="label sr-only focus:not-sr-only focus:fixed focus:top-4 focus:left-4 focus:z-200 focus:bg-ink focus:text-page focus:px-4 focus:py-2"
        >
          Skip to contents
        </a>
        {children}
      </body>
    </html>
  );
}
