import "server-only"
// One sign-in, several stores. Every store whose sign-in email matches belongs to the same person,
// and each store keeps its own website, back office and plan.
import { createAdminClient } from "@/lib/supabase/admin"

export type MyStore = { id: string; name: string; slug: string; logo_url: string | null; created_at: string }

export async function storesFor(email: string): Promise<MyStore[]> {
  const e = email.trim().toLowerCase()
  if (!e) return []
  const { data } = await createAdminClient().from("stores").select("id, name, slug, logo_url, created_at").eq("owner_email", e).order("created_at", { ascending: true })
  return (data ?? []) as MyStore[]
}

// A web address for a new store, made from its name, that no other store uses yet.
export async function freeSlug(name: string): Promise<string> {
  const base = name.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 40) || "store"
  const db = createAdminClient()
  for (let i = 0; i < 50; i++) {
    const slug = i ? `${base}-${i + 1}` : base
    const { data } = await db.from("stores").select("id").eq("slug", slug).maybeSingle()
    if (!data) return slug
  }
  return `${base}-${Date.now().toString(36)}`
}
