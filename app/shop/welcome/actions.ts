"use server"
// Saves each welcome answer on the store as it's given, so closing the tab never loses anything.
import { revalidatePath } from "next/cache"
import { createAdminClient } from "@/lib/supabase/admin"
import { ownerStore } from "../manage/owner"
import { partsFromSelling } from "@/lib/store"

const KEYS = ["owner_name", "business", "size", "revenue", "selling", "status", "from", "bring", "at", "look", "onboard"] as const

export async function saveWelcome(answers: Partial<Record<(typeof KEYS)[number], string>>): Promise<void> {
  const store = await ownerStore()
  const db = createAdminClient()
  const { data } = await db.from("stores").select("page").eq("id", store.id).maybeSingle()
  const page = { ...((data?.page as Record<string, string> | null) ?? {}) }
  const patch: Record<string, unknown> = {}
  for (const k of KEYS) {
    const v = answers[k]
    if (typeof v !== "string") continue
    const clean = v.trim().slice(0, 120)
    if (k === "business") { if (clean) patch.name = clean; page.ob_business = clean; continue }
    if (k === "owner_name") { page.owner_name = clean; continue }
    if (k === "onboard") { page.onboard = clean; continue }
    page[`ob_${k}`] = clean
    // What they're building decides what their back office shows.
    if (k === "selling") { const parts = partsFromSelling(clean); if (parts.length) page.parts = parts.join(",") }
  }
  patch.page = page
  await db.from("stores").update(patch).eq("id", store.id)
  revalidatePath("/shop/manage")
}
