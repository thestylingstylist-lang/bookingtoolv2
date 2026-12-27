import type { MetadataRoute } from "next"
import { createAdminClient } from "@/lib/supabase/admin"

// The public pages, at the address the site uses (www).
const SITE = "https://www.marvberry.com"
export const revalidate = 3600

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const now = new Date()
  // Every store page, so Google finds the businesses on Marvberry.
  const { data: stores } = await createAdminClient().from("stores").select("slug").limit(5000).then((r) => r, () => ({ data: [] as { slug: string }[] }))
  return [
    ...(stores ?? []).map((s) => ({ url: `${SITE}/store/${s.slug}`, lastModified: now, changeFrequency: "weekly" as const, priority: 0.7 })),
    { url: SITE, lastModified: now, changeFrequency: "weekly", priority: 1 },
    { url: `${SITE}/resources/cash-offer-guide`, lastModified: now, changeFrequency: "monthly", priority: 0.8 },
    { url: `${SITE}/chat`, lastModified: now, changeFrequency: "monthly", priority: 0.6 },
    { url: `${SITE}/signup`, lastModified: now, changeFrequency: "monthly", priority: 0.6 },
    { url: `${SITE}/terms`, lastModified: now, changeFrequency: "yearly", priority: 0.3 },
    { url: `${SITE}/privacy`, lastModified: now, changeFrequency: "yearly", priority: 0.3 },
    { url: `${SITE}/login`, lastModified: now, changeFrequency: "yearly", priority: 0.2 },
  ]
}
