"use server"

import { revalidatePath } from "next/cache"
import { redirect } from "next/navigation"
import { fromZonedTime } from "date-fns-tz"
import { createAdminClient } from "@/lib/supabase/admin"
import { ownerStore } from "../owner"
import { tzOf, seatsOf, type Hours, DAYS } from "@/lib/booking"

const S = (f: FormData, k: string, n = 400) => String(f.get(k) ?? "").trim().slice(0, n)
const cents = (v: string) => Math.max(0, Math.round(parseFloat(v.replace(/[$,]/g, "")) * 100) || 0)
const maybeCents = (v: string) => (v.trim() === "" ? null : cents(v))
const refresh = () => revalidatePath("/shop/manage", "layout")

// ── Services ──
export async function saveService(id: string | null, form: FormData) {
  const store = await ownerStore()
  const row = {
    store_id: store.id,
    name: S(form, "name", 80),
    category: S(form, "category", 40) || "Services",
    description: S(form, "description", 600) || null,
    minutes: Math.max(5, Math.min(720, (parseInt(S(form, "hours")) || 0) * 60 + (parseInt(S(form, "minutes")) || 0))) || 60,
    price_cents: cents(S(form, "price")),
    vip_price_cents: maybeCents(S(form, "vip_price")),
    deposit_cents: cents(S(form, "deposit")),
    active: form.get("active") !== "off",
  }
  if (!row.name) return
  const db = createAdminClient()
  // An optional photo for the service.
  const file = form.get("photo") as File | null
  let image: { image_url?: string | null } = form.get("no_photo") === "on" ? { image_url: null } : {}
  if (file && file.size && file.size < 8 * 1024 * 1024 && (file.type || "").startsWith("image/")) {
    const ext = (file.name.split(".").pop() || "jpg").toLowerCase().replace(/[^a-z0-9]/g, "")
    const path = `${store.id}/services/${crypto.randomUUID()}.${ext}`
    const { error } = await db.storage.from("store-images").upload(path, Buffer.from(await file.arrayBuffer()), { contentType: file.type })
    if (!error) image = { image_url: db.storage.from("store-images").getPublicUrl(path).data.publicUrl }
  }
  let sid = id
  if (id) await db.from("store_services").update({ ...row, ...image }).eq("id", id).eq("store_id", store.id)
  else sid = ((await db.from("store_services").insert({ ...row, ...image }).select("id").single()).data?.id as string | undefined) ?? null
  // Where this service meets, if it's not her usual place.
  if (sid && form.has("where")) {
    const kind = ["place", "zoom", "phone", "client"].includes(S(form, "where")) ? S(form, "where") : ""
    const { data } = await db.from("stores").select("page").eq("id", store.id).maybeSingle()
    const page = (data?.page as Record<string, string> | null) ?? {}
    let map: Record<string, unknown> = {}
    try { map = JSON.parse(page.service_places ?? "{}") } catch {}
    const link = S(form, "where_link", 500)
    if (kind) map[sid] = { kind, address: S(form, "where_address", 300), link: link && !/^https?:\/\//i.test(link) ? `https://${link}` : link, note: S(form, "where_note", 500) }
    else delete map[sid]
    await db.from("stores").update({ page: { ...page, service_places: JSON.stringify(map) } }).eq("id", store.id)
  }
  refresh()
  redirect(`/shop/manage/services?c=${encodeURIComponent(row.category)}`)
}
export async function deleteService(id: string) {
  const store = await ownerStore()
  await createAdminClient().from("store_services").delete().eq("id", id).eq("store_id", store.id)
  refresh()
  redirect("/shop/manage/services")
}

// ── Service plans: her services bundled and priced as a subscription ──
export async function savePlan(id: string | null, form: FormData) {
  const store = await ownerStore()
  const ids = form.getAll("svc").map(String)
  const includes = ids.map((sid) => ({ service_id: sid, count: Math.max(1, Math.min(31, parseInt(S(form, `n_${sid}`)) || 1)) }))
  const every = ["week", "month", "3month", "year"].includes(S(form, "every")) ? S(form, "every") : "month"
  const row = { store_id: store.id, name: S(form, "name", 80), description: S(form, "description", 600) || null, price_cents: cents(S(form, "price")), every, includes, active: form.get("active") !== "off" }
  if (!row.name) return
  const db = createAdminClient()
  if (id) await db.from("store_service_plans").update(row).eq("id", id).eq("store_id", store.id)
  else await db.from("store_service_plans").insert(row)
  refresh()
  redirect("/shop/manage/services?v=plans")
}
export async function deletePlan(id: string) {
  const store = await ownerStore()
  await createAdminClient().from("store_service_plans").delete().eq("id", id).eq("store_id", store.id)
  refresh()
  redirect("/shop/manage/services?v=plans")
}

// ── VIP and regulars: how many visits make a regular or a VIP, and what VIPs save ──
export async function saveLoyalty(form: FormData) {
  const store = await ownerStore()
  const n = (k: string, d: number, max: number) => Math.max(1, Math.min(max, parseInt(S(form, k)) || d))
  const loyalty = JSON.stringify({ regular: n("regular", 3, 50), vip: n("vip", 6, 100), days: n("days", 180, 730), vip_off: Math.max(0, Math.min(90, parseInt(S(form, "vip_off")) || 0)) })
  const db = createAdminClient()
  const { data } = await db.from("stores").select("page").eq("id", store.id).maybeSingle()
  await db.from("stores").update({ page: { ...((data?.page as Record<string, string> | null) ?? {}), loyalty } }).eq("id", store.id)
  refresh()
  redirect("/shop/manage/services?v=vip")
}

// Booking rules: how far ahead, notice, the break between clients, days closed.
export async function saveRules(form: FormData) {
  const store = await ownerStore()
  const n = (k: string, d: number, lo: number, hi: number) => { const v = parseInt(S(form, k)); return Number.isFinite(v) ? Math.max(lo, Math.min(hi, v)) : d }
  const closed = [...new Set(S(form, "closed", 4000).split(/[\s,]+/).filter((d) => /^\d{4}-\d{2}-\d{2}$/.test(d)))].sort().slice(0, 200)
  const add = S(form, "close_day")
  if (/^\d{4}-\d{2}-\d{2}$/.test(add) && !closed.includes(add)) closed.push(add)
  const drop = S(form, "open_day")
  const rules = JSON.stringify({ ahead: n("ahead", 28, 1, 365), notice: n("notice", 2, 0, 336), gap: n("gap", 0, 0, 240), closed: closed.filter((d) => d !== drop).sort() })
  const db = createAdminClient()
  const { data } = await db.from("stores").select("page").eq("id", store.id).maybeSingle()
  await db.from("stores").update({ page: { ...((data?.page as Record<string, string> | null) ?? {}), booking_rules: rules } }).eq("id", store.id)
  refresh()
  redirect("/shop/manage/services?v=rules")
}

export async function savePlace(form: FormData) {
  const store = await ownerStore()
  const kind = ["place", "zoom", "phone", "client"].includes(S(form, "kind")) ? S(form, "kind") : ""
  const link = S(form, "link", 500)
  const place = JSON.stringify({ kind, address: S(form, "address", 300), link: link && !/^https?:\/\//i.test(link) ? `https://${link}` : link, note: S(form, "note", 500) })
  const db = createAdminClient()
  const { data } = await db.from("stores").select("page").eq("id", store.id).maybeSingle()
  await db.from("stores").update({ page: { ...((data?.page as Record<string, string> | null) ?? {}), booking_place: place } }).eq("id", store.id)
  refresh()
  redirect("/shop/manage/services?v=rules")
}

// ── Team ──
export async function saveStaff(id: string | null, form: FormData) {
  const store = await ownerStore()
  const db = createAdminClient()
  if (!id) {
    const { count } = await db.from("store_staff").select("id", { count: "exact", head: true }).eq("store_id", store.id).eq("active", true)
    if ((count ?? 0) >= seatsOf(store)) redirect("/shop/manage/team?upgrade=1")
  }
  const hours: Hours = {}
  DAYS.forEach((_, i) => {
    const d = String(i + 1)
    if (form.get(`on_${d}`) === "on") hours[d] = [S(form, `open_${d}`) || "09:00", S(form, `close_${d}`) || "17:00"]
  })
  const row = { store_id: store.id, name: S(form, "name", 80), role: S(form, "role", 60) || null, email: S(form, "email", 120).toLowerCase() || null, phone: S(form, "phone", 40) || null, hours, service_ids: form.getAll("svc").map(String) }
  if (!row.name) return
  if (id) await db.from("store_staff").update(row).eq("id", id).eq("store_id", store.id)
  else await db.from("store_staff").insert(row)
  refresh()
  redirect("/shop/manage/team")
}
export async function removeStaff(id: string) {
  const store = await ownerStore()
  await createAdminClient().from("store_staff").update({ active: false }).eq("id", id).eq("store_id", store.id).eq("is_owner", false)
  refresh()
  redirect("/shop/manage/team")
}

// ── Appointments ──
export async function saveAppointment(id: string | null, form: FormData) {
  const store = await ownerStore()
  const db = createAdminClient()
  const tz = tzOf(store)
  const serviceId = S(form, "service")
  const { data: svc } = serviceId ? await db.from("store_services").select("*").eq("id", serviceId).eq("store_id", store.id).maybeSingle() : { data: null }
  let clientId = S(form, "client") || null
  const newName = S(form, "new_client", 80)
  if (!clientId && newName) {
    const { data: c } = await db.from("store_clients").insert({ store_id: store.id, name: newName, email: S(form, "new_email", 120).toLowerCase() || null, phone: S(form, "new_phone", 40) || null, referred_by: S(form, "referred_by") || null }).select("id").maybeSingle()
    clientId = c?.id ?? null
  }
  const day = S(form, "day"), time = S(form, "time")
  if (!/^\d{4}-\d{2}-\d{2}$/.test(day) || !/^\d{2}:\d{2}$/.test(time)) return
  const start = fromZonedTime(`${day}T${time}:00`, tz)
  const minutes = (parseInt(S(form, "minutes")) || svc?.minutes || 60)
  const row = {
    store_id: store.id,
    service_id: svc?.id ?? null,
    service_name: svc?.name ?? (S(form, "service_name", 80) || "Appointment"),
    staff_id: S(form, "staff") || null,
    client_id: clientId,
    starts_at: start.toISOString(),
    ends_at: new Date(start.getTime() + minutes * 60000).toISOString(),
    price_cents: S(form, "price") ? cents(S(form, "price")) : (svc?.price_cents ?? 0),
    notes: S(form, "notes", 1000) || null,
    status: (["confirmed", "done", "no_show", "cancelled", "pending"].includes(S(form, "status")) ? S(form, "status") : "confirmed"),
  }
  if (id) await db.from("store_appointments").update(row).eq("id", id).eq("store_id", store.id)
  else await db.from("store_appointments").insert({ ...row, source: "owner" })
  refresh()
  redirect(S(form, "back", 300).startsWith("/shop/manage") ? S(form, "back", 300) : `/shop/manage/calendar?d=${day}`)
}
export async function setStatus(id: string, status: string, back: string) {
  const store = await ownerStore()
  if (!["confirmed", "done", "no_show", "cancelled"].includes(status)) return
  await createAdminClient().from("store_appointments").update({ status }).eq("id", id).eq("store_id", store.id)
  refresh()
  redirect(back.startsWith("/shop/manage") ? back : "/shop/manage/calendar")
}
export async function markPaid(id: string, form: FormData) {
  const store = await ownerStore()
  await createAdminClient().from("store_appointments").update({ paid_cents: cents(S(form, "paid")), status: "done" }).eq("id", id).eq("store_id", store.id)
  refresh()
  const back = S(form, "back", 300)
  redirect(back.startsWith("/shop/manage") ? back : "/shop/manage/calendar")
}

// ── Clients: tier by hand, notes and formulas, photos ──
export async function setTier(clientId: string, form: FormData) {
  const store = await ownerStore()
  const t = S(form, "tier")
  await createAdminClient().from("store_clients").update({ tier: ["VIP", "Regular", "New"].includes(t) ? t : null }).eq("id", clientId).eq("store_id", store.id)
  refresh()
  redirect(`/shop/manage/clients?c=${clientId}`)
}
export async function addNote(clientId: string, form: FormData) {
  const store = await ownerStore()
  const body = S(form, "body", 2000)
  if (body) await createAdminClient().from("store_client_notes").insert({ store_id: store.id, client_id: clientId, kind: S(form, "kind") === "formula" ? "formula" : "note", body })
  refresh()
  redirect(`/shop/manage/clients?c=${clientId}&t=notes`)
}
export async function deleteNote(clientId: string, noteId: string) {
  const store = await ownerStore()
  await createAdminClient().from("store_client_notes").delete().eq("id", noteId).eq("store_id", store.id)
  refresh()
  redirect(`/shop/manage/clients?c=${clientId}&t=notes`)
}
export async function addPhoto(clientId: string, form: FormData) {
  const store = await ownerStore()
  const file = form.get("photo") as File | null
  if (file && file.size && file.size < 8 * 1024 * 1024 && (file.type || "").startsWith("image/")) {
    const db = createAdminClient()
    const ext = (file.name.split(".").pop() || "jpg").toLowerCase().replace(/[^a-z0-9]/g, "")
    const path = `${store.id}/clients/${clientId}/${crypto.randomUUID()}.${ext}`
    const { error } = await db.storage.from("store-images").upload(path, Buffer.from(await file.arrayBuffer()), { contentType: file.type })
    if (!error) await db.from("store_client_photos").insert({ store_id: store.id, client_id: clientId, url: db.storage.from("store-images").getPublicUrl(path).data.publicUrl, caption: S(form, "caption", 120) || null })
  }
  refresh()
  redirect(`/shop/manage/clients?c=${clientId}&t=gallery`)
}
export async function saveClientCard(clientId: string | null, form: FormData) {
  const store = await ownerStore()
  const row = { store_id: store.id, name: S(form, "name", 80), email: S(form, "email", 120).toLowerCase() || null, phone: S(form, "phone", 40) || null, referred_by: (S(form, "referred_by") || null) as string | null }
  if (!row.name) return
  if (row.referred_by === clientId) row.referred_by = null
  const db = createAdminClient()
  let id = clientId
  if (id) await db.from("store_clients").update(row).eq("id", id).eq("store_id", store.id)
  else id = ((await db.from("store_clients").insert(row).select("id").maybeSingle()).data?.id as string | undefined) ?? null
  refresh()
  redirect(id ? `/shop/manage/clients?c=${id}` : "/shop/manage/clients")
}

// ── Supplies: what she uses on clients, counted so she reorders in time ──
export async function saveSupply(id: string | null, form: FormData) {
  const store = await ownerStore()
  const row = { store_id: store.id, name: S(form, "name", 80), category: S(form, "category", 40) || null, count: Math.max(0, parseInt(S(form, "count")) || 0), low_at: Math.max(0, parseInt(S(form, "low_at")) || 2), cost_cents: maybeCents(S(form, "cost")) }
  if (!row.name) return
  const db = createAdminClient()
  if (id) await db.from("store_supplies").update(row).eq("id", id).eq("store_id", store.id)
  else await db.from("store_supplies").insert(row)
  refresh()
  redirect("/shop/manage/services?v=supplies")
}
export async function bumpSupply(id: string, by: number) {
  const store = await ownerStore()
  const db = createAdminClient()
  const { data } = await db.from("store_supplies").select("count").eq("id", id).eq("store_id", store.id).maybeSingle()
  if (data) await db.from("store_supplies").update({ count: Math.max(0, (data.count ?? 0) + by) }).eq("id", id).eq("store_id", store.id)
  refresh()
  redirect("/shop/manage/services?v=supplies")
}
export async function deleteSupply(id: string) {
  const store = await ownerStore()
  await createAdminClient().from("store_supplies").delete().eq("id", id).eq("store_id", store.id)
  refresh()
  redirect("/shop/manage/services?v=supplies")
}

// Restock: adds to the count and records what she paid, as an expense.
export async function restock(id: string, form: FormData) {
  const store = await ownerStore()
  const db = createAdminClient()
  const { data: k } = await db.from("store_supplies").select("*").eq("id", id).eq("store_id", store.id).maybeSingle()
  if (!k) return
  const qty = Math.max(1, Math.min(10000, parseInt(S(form, "qty")) || 1))
  const total = S(form, "paid") ? cents(S(form, "paid")) : (k.cost_cents ?? 0) * qty
  await db.from("store_supplies").update({ count: (k.count ?? 0) + qty, ...(total && qty ? { cost_cents: Math.round(total / qty) } : {}) }).eq("id", id)
  await db.from("store_supply_buys").insert({ store_id: store.id, supply_id: id, name: k.name, qty, total_cents: total })
  refresh()
  redirect("/shop/manage/services?v=supplies")
}
