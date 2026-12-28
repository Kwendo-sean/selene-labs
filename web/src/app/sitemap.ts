import type { MetadataRoute } from "next";

/** Required by `output: "export"`: these are files on disk, not routes. */
export const dynamic = "force-static";


/**
 * One page, listed once.
 *
 * The products live on their own hosts (study., watersense., agriculturerp.,
 * and two outside the domain). They are deliberately absent: a sitemap is a
 * claim about pages *this* property owns, and listing someone else's URLs
 * neither helps them nor us. The links in the page body already pass the
 * signal that matters.
 */
export default function sitemap(): MetadataRoute.Sitemap {
  return [
    {
      url: "https://selenos.world/",
      lastModified: new Date(),
      changeFrequency: "monthly",
      priority: 1,
    },
  ];
}
