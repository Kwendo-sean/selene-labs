/**
 * The whole editable surface of the site.
 *
 * Every line of copy here was taken from the products' own live pages rather
 * than invented, so the studio and the products say the same thing. Where a
 * value still needs Sean's input it is marked TODO and nothing is guessed —
 * an invented job title or a wrong booking link is worse than a visible gap.
 */

export type Project = {
  /** Chapter number, printed. */
  index: string;
  name: string;
  /** The product's own headline. Used as the chapter's pull-quote. */
  line: string;
  /** Two or three sentences. Plain, concrete, no adjectives doing the work. */
  body: string;
  /** Printed as a technical label. One or two words. */
  sector: string;
  year: string;
  status: "Live" | "In build" | "Archived";
  href: string;
  /** Host shown to the reader instead of the full URL. */
  display: string;
  /**
   * Art for the chapter, in /public/work/. The editorial layout depends on
   * these; with none, the page reads as empty rather than confident.
   * Null renders a marked placeholder rather than a broken image.
   */
  image: string | null;
  /** Required whenever image is set. Describes the screenshot, not the product. */
  alt?: string;
};

export const projects: Project[] = [
  {
    index: "01",
    name: "Selene StudyOS",
    line: "Your academic life, organised and automated.",
    body: "An AI study operating system for university students. It tracks assignments and exams, builds focus plans around what is actually due, answers questions about a student's own coursework, and automates the routine of revising. Built for Kenyan universities first.",
    sector: "Education",
    year: "2026",
    status: "Live",
    href: "https://study.selenos.world/",
    display: "study.selenos.world",
    image: "/work/01-studyos.jpg",
    alt: "A stack of past papers and an open notebook on a desk under a single lamp",
  },
  {
    index: "02",
    name: "WaterSense AI",
    line: "Intelligence for every drop.",
    body: "Real-time intelligence for water systems, built for the people responsible for keeping them safe. Readings from the network become something an operator can act on rather than a dashboard they have to interpret.",
    sector: "Water",
    year: "2026",
    status: "Live",
    href: "https://watersense.selenos.world/",
    display: "watersense.selenos.world",
    image: "/work/02-watersense.jpg",
    alt: "A weathered brass water meter on a galvanised pipe",
  },
  {
    index: "03",
    name: "Agriculture Records",
    line: "Every kilo weighed. Every farmer paid.",
    body: "Records for farms, cooperatives and produce aggregators — deliveries in, stock, production, sales, and what everybody is owed. The design starts from what must never happen: nobody is paid twice for the same delivery, and a weight cannot be quietly changed after the fact.",
    sector: "Agriculture",
    year: "2026",
    status: "Live",
    href: "https://agriculturerp.selenos.world/",
    display: "agriculturerp.selenos.world",
    image: "/work/03-agriculture.jpg",
    alt: "A sack of produce hanging from a spring scale against an open sky",
  },
  {
    index: "04",
    name: "LocBot",
    line: "A camera that thinks.",
    body: "Point it at a place and it returns structured field intelligence and a decision. Cheap eyes on the ground, expensive reasoning behind them — local vision models paired with Claude. No signal is not a dead end.",
    sector: "Field vision",
    year: "2026",
    status: "Live",
    href: "https://locbotai.predictiveanalyticslab.ai/",
    display: "locbotai.predictiveanalyticslab.ai",
    image: "/work/04-locbot.jpg",
    alt: "A weatherproof camera housing bolted to a steel pole, lens catching the light",
  },
  {
    index: "05",
    name: "KanairoXO",
    line: "Meet. Connect. Experience.",
    body: "The Nairobi app for meeting people with intention, booking the date rather than talking about it, and finding what is actually on in the city. Shipped with a venue and events side for the people running the night.",
    sector: "Consumer",
    year: "2026",
    status: "Live",
    href: "https://kanairoxo.com/",
    display: "kanairoxo.com",
    image: "/work/05-kanairoxo.jpg",
    alt: "An outdoor night party, dancers backlit with their arms raised",
  },
];

export type Person = {
  name: string;
  /** TODO(sean): roles. Rendered only when set — a name alone reads fine. */
  role?: string;
  /**
   * Rendered only when set, in the studio section and the footer. A name
   * with no way to reach it is worse than a name on its own, because it
   * looks like the link is broken rather than absent.
   */
  email?: string;
};

export const people: Person[] = [
  { name: "Sean Kwendo", email: "seankwendo23@gmail.com" },
  { name: "Alfred Muriu", email: "alfredmuriu19@gmail.com" },
];

/**
 * The positioning line, stored already broken for setting.
 *
 * Kept as lines rather than as one string because the statement block sets
 * each on its own row, and `statement` below is built by joining these —
 * previously the block hard-coded its own copy while site.statement held a
 * different sentence, so the headline on the page and the slogan in the
 * structured data had quietly drifted apart.
 *
 * Two lines, not three. At a fixed size a short last line leaves a hole,
 * and "world." alone is six characters against "Built for" at nine.
 */
const STATEMENT_LINES = ["Built for the", "real world."] as const;

export const site = {
  name: "Selene Labs",
  city: "Nairobi",
  country: "Kenya",

  statementLines: STATEMENT_LINES,
  statement: STATEMENT_LINES.join(" "),

  /** The conclusion of the statement block, and the line the page signs off on. */
  signoff: "Grounded in reality. Built to make a difference.",

  /**
   * The opening paragraph, and only that.
   *
   * It used to be the meta description as well, which is why it opened
   * "Selene Labs is a product studio in Nairobi" — a sentence the reader
   * does not need, because the name is the largest object on the screen
   * directly above it. Search needs that sentence; the page does not. The
   * two are now separate strings and each is written for its own reader.
   *
   * The list stays late and concrete. An abstract claim about "systems and
   * spaces" is unfalsifiable on its own; the four places are what make it
   * mean anything, so the sentence is built to arrive at them.
   *
   * An array, because the label and the claim are two paragraphs. Run
   * together they read as one long breath and "A product studio in
   * Nairobi" stops being the plain statement of fact it is meant to be.
   */
  intro: [
    "A product studio in Nairobi.",
    "We build software for the systems, spaces and communities that shape everyday life — from water networks and cooperative weighbridges to lecture halls and the city after dark.",
  ],

  /**
   * How the work starts, as two beats rather than one.
   *
   * These were hard-coded in Studio.tsx and run together into a single
   * paragraph. They are two separate moves — understand the conditions,
   * then build for them — and setting them as one sentence buried the
   * turn between them.
   */
  method: [
    "Our work begins with understanding the conditions on the ground: the people, the infrastructure, the constraints and the problems worth solving.",
    "Then we design and build products that make those systems work better.",
  ],

  /**
   * <head> only: meta description, OG, Twitter, JSON-LD.
   *
   * Front-loaded with the terms someone would search, because the tail is
   * what gets cut. The old shared string ran to 205 characters and Google
   * renders about 155, so a third of it was never seen — including the
   * part that said what the company does.
   */
  description:
    "Selene Labs is a product studio in Nairobi. We build software for the systems and spaces that shape everyday life — water networks, weighbridges, lecture halls.",

  /**
   * TODO(sean): the real booking link. Until this is replaced the CTA renders
   * in a disabled state rather than sending anyone to a 404 — see Engage.tsx.
   */
  bookingUrl: null as string | null,
  bookingLabel: "Book a call",

  /**
   * A real inbox, deliberately.
   *
   * hello@selenos.world would need MX records, a forwarding service and
   * something to watch it. The domain's mail is not set up and does not
   * need to be: a mailto: to an address someone actually reads is the
   * version where a message from a prospective client cannot go missing.
   * Swap this for a domain address the day that domain has a mailbox
   * behind it, not before.
   */
  email: "seankwendo23@gmail.com",

  /**
   * The full-bleed plate under the masthead.
   *
   * ART DIRECTION — classical Greek against African heritage.
   *
   * Selene is the Greek goddess of the moon; the studio is Kenyan. So the
   * imagery runs both at once: marble busts, columns, drapery, carved relief
   * — set against Kenyan material culture, textile, beadwork, carved wood,
   * landscape. Not one then the other; the same frame holding both.
   *
   * Every plate goes through the dither (see .dither in globals.css), which
   * crushes to two tones and screens with a halftone. That treatment is what
   * makes marble and beadwork read as one material instead of two stock
   * photos stapled together — so shoot or source for FORM and CONTRAST, not
   * colour. High contrast, strong single light source, lots of black.
   *
   * Until a source is set, a flat blue screened field stands in. See
   * Plate.tsx.
   */
  /**
   * Media knocked out of the wordmark. See Wordmark.tsx.
   *
   * heroImage  — fills the letterforms via background-clip. A high-contrast,
   *              heavily textured frame works best: inside letters you read
   *              material, not subject. Marble, carved wood, weathered stone.
   * heroVideo  — when set, takes over and the image becomes its poster. Keep
   *              it short, silent, looping and almost still: motion inside
   *              letterforms reads as noise if the camera moves much.
   */
  heroImage: "/work/hero-poster.jpg" as string | null,
  heroVideo: "/work/hero.mp4" as string | null,

  coverPlates: [
    {
      src: "/work/cover-1-aphrodite.jpg",
      alt: "Head of Aphrodite, Roman marble \u2014 Cleveland Museum of Art, CC0",
    },
    {
      src: "/work/cover-2-helmet-mask.jpg",
      alt: "Helmet Mask, Bamana-style, Mali \u2014 Cleveland Museum of Art, CC0",
    },
    {
      src: "/work/cover-3-kouros.jpg",
      alt: "Torso of a Kouros, Greek Archaic period \u2014 Cleveland Museum of Art, CC0",
    },
    {
      src: "/work/cover-4-snuff-container.jpg",
      alt: "Snuff Container, South Africa \u2014 Cleveland Museum of Art, CC0",
    },
  ],


  /**
   * The three claims under the statement. Drawn from what the five products
   * have in common rather than from a list of services.
   */
  pillars: [
    {
      k: "01",
      // Was "Built for the field". The statement above it in the same
      // section now reads "Built for the real world", and two headings
      // opening on the same three words a few inches apart read as a
      // mistake rather than as a theme.
      h: "No ideal conditions",
      p: "Weighbridges, water networks, lecture halls, cameras with no signal. The constraint comes first and the software is shaped around it.",
    },
    {
      k: "02",
      h: "Shipped, not pitched",
      p: "Five products are live and in the hands of real users. Everything on this page is something you can open right now.",
    },
    {
      k: "03",
      h: "Run by the people who built it",
      p: "No subcontractors, no handover. The two of us design it, build it, and keep it running.",
    },
  ],

  /**
   * Not a registered company yet, so the colophon says "Selene Labs" and
   * nothing more. No "Ltd", no company number, no invented registration.
   */
  legalName: "Selene Labs",
};
