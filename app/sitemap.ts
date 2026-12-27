import type { MetadataRoute } from "next"
import { createAdminClient } from "@/lib/supabase/admin"

export const revalidate = 3600

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const now = new Date()
  // Every store page, so Google finds the businesses on Marvberry.
  const { data: stores } = await createAdminClient().from("stores").select("slug").limit(5000).then((r) => r, () => ({ data: [] as { slug: string }[] }))
  return [
    { url: "https://marvberry.com", lastModified: now, changeFrequency: "weekly", priority: 1 },
    { url: "https://marvberry.com/signup", lastModified: now, changeFrequency: "monthly", priority: 0.8 },
    { url: "https://marvberry.com/login", lastModified: now, changeFrequency: "yearly", priority: 0.3 },
    ...(stores ?? []).map((s) => ({ url: `https://www.marvberry.com/store/${s.slug}`, lastModified: now, changeFrequency: "weekly" as const, priority: 0.7 })),
  ]
}
