"use server"
// Bring services over from a booking page link (Acuity). The server reads the page; she picks what comes over.
import { revalidatePath } from "next/cache"
import { createAdminClient } from "@/lib/supabase/admin"
import { ownerStore } from "../../owner"
import { bookingHost, readServices, type IncomingService } from "@/lib/service-import"

export async function readLink(link: string): Promise<{ items?: IncomingService[]; error?: string }> {
  await ownerStore()
  const u = bookingHost(link)
  if (!u) return { error: "Paste the link clients use to book with you on Acuity. It usually ends in .as.me." }
  try {
    const r = await fetch(u, { headers: { "user-agent": "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124 Safari/537.36", accept: "text/html" }, signal: AbortSignal.timeout(15000) })
    if (!r.ok || !bookingHost(r.url || String(u))) return { error: "That page didn't open. Check the link and try again." }
    const items = readServices((await r.text()).slice(0, 3_000_000))
    if (!items.length) return { error: "We opened the page but couldn't find any services on it. Check it's your booking page, not a single appointment." }
    return { items: items.slice(0, 200) }
  } catch { return { error: "That page took too long to open. Try again in a minute." } }
}

export async function importServices(items: IncomingService[], deposit: number): Promise<{ saved: number; skipped: number }> {
  const store = await ownerStore()
  const db = createAdminClient()
  const { data: have } = await db.from("store_services").select("name, category").eq("store_id", store.id)
  const seen = new Set((have ?? []).map((s) => `${s.category}|${s.name}`.toLowerCase()))
  const rows = items.slice(0, 200).filter((s) => s.name && !seen.has(`${s.category}|${s.name}`.toLowerCase()) && (seen.add(`${s.category}|${s.name}`.toLowerCase()), true)).map((s, i) => ({
    store_id: store.id, name: String(s.name).slice(0, 80), category: String(s.category || "Services").slice(0, 40), description: String(s.description || "").slice(0, 600) || null,
    minutes: Math.max(5, Math.min(720, Math.round(Number(s.minutes) || 60))), price_cents: Math.max(0, Math.round(Number(s.price_cents) || 0)),
    deposit_cents: Math.max(0, Math.round(Number(deposit) || 0)), active: true, position: (have?.length ?? 0) + i,
  }))
  if (rows.length) { const { error } = await db.from("store_services").insert(rows); if (error) throw new Error("save") }
  revalidatePath("/shop/manage", "layout")
  return { saved: rows.length, skipped: items.length - rows.length }
}
