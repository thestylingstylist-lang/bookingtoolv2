"use server"
// Bring clients (and their visit history) over from another booking tool. The browser reads the file; this saves it in batches.
import { revalidatePath } from "next/cache"
import { fromZonedTime } from "date-fns-tz"
import { createAdminClient } from "@/lib/supabase/admin"
import { tzOf } from "@/lib/booking"
import { ownerStore } from "../../owner"
import type { InPerson, InVisit } from "@/lib/client-import"

const keyOf = (p: { name?: string | null; email?: string | null; phone?: string | null }) => (p.email ? p.email.toLowerCase() : `${p.name ?? ""}|${p.phone ?? ""}`.toLowerCase())

export async function importPeople(people: InPerson[], visits: InVisit[]): Promise<{ clients: number; visits: number }> {
  const store = await ownerStore()
  const db = createAdminClient()
  const { data: have } = await db.from("store_clients").select("id, name, email, phone").eq("store_id", store.id).limit(20000)
  const ids = new Map((have ?? []).map((c) => [keyOf(c), c.id as string]))
  const fresh = people.slice(0, 300).filter((p) => p.name && !ids.has(keyOf(p)))
  const uniq = [...new Map(fresh.map((p) => [keyOf(p), p])).values()]
  let clients = 0
  if (uniq.length) {
    const { data } = await db.from("store_clients").insert(uniq.map((p) => ({ store_id: store.id, name: p.name.slice(0, 80), email: p.email || null, phone: p.phone || null, notes: p.notes || null }))).select("id, name, email, phone")
    for (const c of data ?? []) ids.set(keyOf(c), c.id)
    clients = data?.length ?? 0
  }
  let saved = 0
  if (visits.length) {
    const tz = tzOf(store)
    const { data: svcs } = await db.from("store_services").select("id, name").eq("store_id", store.id)
    const svc = new Map((svcs ?? []).map((s) => [String(s.name).toLowerCase().trim(), s.id as string]))
    const rows = visits.slice(0, 300).flatMap((v) => {
      const start = fromZonedTime(v.start + ":00", tz)
      if (isNaN(start.getTime())) return []
      const past = start.getTime() < Date.now()
      return [{ store_id: store.id, client_id: ids.get(keyOf(v)) ?? null, service_id: svc.get(v.service.toLowerCase().trim()) ?? null, service_name: v.service || "Appointment", staff_id: null,
        starts_at: start.toISOString(), ends_at: new Date(start.getTime() + Math.max(5, Math.min(720, v.minutes)) * 60000).toISOString(),
        price_cents: Math.max(0, v.price_cents), deposit_cents: 0, paid_cents: Math.max(0, v.paid_cents),
        status: v.canceled ? "cancelled" : past ? "done" : "confirmed", source: "import", notes: v.notes || null }]
    })
    // Bringing the same file over twice adds nothing new.
    const starts = rows.map((r) => r.starts_at)
    const { data: dup } = starts.length ? await db.from("store_appointments").select("client_id, starts_at").eq("store_id", store.id).in("starts_at", starts) : { data: [] }
    const taken = new Set((dup ?? []).map((d) => `${d.client_id}|${new Date(d.starts_at).toISOString()}`))
    const add = rows.filter((r) => !taken.has(`${r.client_id}|${r.starts_at}`))
    if (add.length) { const { data } = await db.from("store_appointments").insert(add).select("id"); saved = data?.length ?? 0 }
  }
  revalidatePath("/shop/manage", "layout")
  return { clients, visits: saved }
}
