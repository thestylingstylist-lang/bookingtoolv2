import type { MetadataRoute } from "next"

// The public pages, at the address the site uses (www).
const SITE = "https://www.marvberry.com"

export default function sitemap(): MetadataRoute.Sitemap {
  const now = new Date()
  return [
    { url: SITE, lastModified: now, changeFrequency: "weekly", priority: 1 },
    { url: `${SITE}/resources/cash-offer-guide`, lastModified: now, changeFrequency: "monthly", priority: 0.8 },
    { url: `${SITE}/chat`, lastModified: now, changeFrequency: "monthly", priority: 0.6 },
    { url: `${SITE}/signup`, lastModified: now, changeFrequency: "monthly", priority: 0.6 },
    { url: `${SITE}/terms`, lastModified: now, changeFrequency: "yearly", priority: 0.3 },
    { url: `${SITE}/privacy`, lastModified: now, changeFrequency: "yearly", priority: 0.3 },
    { url: `${SITE}/login`, lastModified: now, changeFrequency: "yearly", priority: 0.2 },
  ]
}
