import "server-only"
import { formatInTimeZone, fromZonedTime } from "date-fns-tz"
import { createAdminClient } from "@/lib/supabase/admin"
import type { Store } from "@/lib/store"

// Booking for a store: the services she offers, her team, appointments, and the clients who come back.

export type Service = { id: string; store_id: string; category: string; name: string; description: string | null; minutes: number; price_cents: number; vip_price_cents: number | null; deposit_cents: number; active: boolean; position: number; image_url?: string | null }
export type Hours = Record<string, [string, string]> // "1" (Mon) to "7" (Sun): open, close as "09:00"
export type Staff = { id: string; store_id: string; name: string; role: string | null; email: string | null; phone: string | null; photo_url: string | null; is_owner: boolean; hours: Hours | null; service_ids: string[]; active: boolean; position: number }
export type Status = "pending" | "confirmed" | "done" | "no_show" | "cancelled"
export type Appointment = { id: string; store_id: string; service_id: string | null; staff_id: string | null; client_id: string | null; service_name: string; starts_at: string; ends_at: string; status: Status; price_cents: number; deposit_cents: number; paid_cents: number; stripe_session: string | null; hold_until: string | null; source: string; notes: string | null; booked_by: string | null; created_at: string }
export type Client = { id: string; store_id: string; name: string; email: string | null; phone: string | null; notes: string | null; tier: string | null; photo_url: string | null; referred_by: string | null; created_at: string }
export type Plan = { id: string; store_id: string; name: string; description: string | null; price_cents: number; every: string; includes: { service_id: string; count: number }[]; active: boolean; position: number }
export type Tier = "VIP" | "Regular" | "New"
export type ClientStats = { visits: number; recent: number; spent: number; noShows: number; last: Appointment | null; next: Appointment | null; tier: Tier; everyDays: number | null; first: Appointment | null; favorite: string | null }

export const STATUS_WORD: Record<Status, string> = { pending: "Waiting on deposit", confirmed: "Confirmed", done: "Done", no_show: "No show", cancelled: "Cancelled" }
export const CATEGORIES = ["Hair", "Nails", "Lashes", "Brows", "Makeup", "Skin", "Massage", "Wellness", "Coaching", "Consultation", "Classes", "Services"]
export const DAYS = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"]
export const DEFAULT_HOURS: Hours = { "2": ["09:00", "18:00"], "3": ["09:00", "18:00"], "4": ["09:00", "18:00"], "5": ["09:00", "18:00"], "6": ["09:00", "16:00"] }
export const STAFF_TONES = ["#E9D8CF", "#DCE3D3", "#DED7E6", "#D6E2E6", "#EEE3C8", "#E4D3D8"]

export const tzOf = (store: Pick<Store, "page">) => store.page?.tz || "America/New_York"
// Her booking rules: how far ahead clients can book, how much notice she needs, the break she takes between clients, and days she's closed.
export type Rules = { ahead: number; notice: number; gap: number; closed: string[] }
export const rulesOf = (store: Pick<Store, "page">): Rules => {
  let r: Partial<Record<string, unknown>> = {}
  try { r = JSON.parse(store.page?.booking_rules ?? "{}") } catch {}
  const n = (v: unknown, d: number, lo: number, hi: number) => (typeof v === "number" && v >= lo && v <= hi ? v : d)
  return { ahead: n(r.ahead, 28, 1, 365), notice: n(r.notice, 2, 0, 336), gap: n(r.gap, 0, 0, 240), closed: Array.isArray(r.closed) ? (r.closed as unknown[]).filter((d): d is string => typeof d === "string" && /^\d{4}-\d{2}-\d{2}$/.test(d)).slice(0, 200) : [] }
}
// Where clients meet her, told only once they've booked: an address, a video link, a phone call, or at the client's place.
export type Place = { kind: "place" | "zoom" | "phone" | "client" | ""; address: string; link: string; note: string }
export const placeOf = (store: Pick<Store, "page">): Place => {
  let p: Partial<Place> = {}
  try { p = JSON.parse(store.page?.booking_place ?? "{}") } catch {}
  const kind = (["place", "zoom", "phone", "client"] as const).find((k) => k === p.kind) ?? ""
  return { kind, address: String(p.address ?? "").slice(0, 300), link: String(p.link ?? "").slice(0, 500), note: String(p.note ?? "").slice(0, 500) }
}
// One service can meet somewhere else than her usual place. Saved by service id; anything unset follows the rule.
export function placesByService(store: Pick<Store, "page">): Record<string, Place> {
  try { const m = JSON.parse(store.page?.service_places ?? "{}"); return m && typeof m === "object" ? m : {} } catch { return {} }
}
export const placeFor = (store: Pick<Store, "page">, serviceId: string | null | undefined): Place => {
  const o = serviceId ? placesByService(store)[serviceId] : undefined
  return o && o.kind ? { kind: o.kind, address: String(o.address ?? ""), link: String(o.link ?? ""), note: String(o.note ?? "") } : placeOf(store)
}
export const PLACE_WORD: Record<string, string> = { place: "At my place", zoom: "On a video call", phone: "By phone", client: "At the client\u2019s place" }
// The words for the email: [label, plain text, link or null].
export function placeLine(p: Place, clientPhone?: string | null): [string, string, string | null] | null {
  if (p.kind === "place" && p.address) return ["Where", p.address, `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(p.address)}`]
  if (p.kind === "zoom" && p.link) return ["Join here", p.link, /^https?:\/\//.test(p.link) ? p.link : null]
  if (p.kind === "phone") return ["By phone", clientPhone ? `We'll call you at ${clientPhone}.` : "We'll call you at the number you gave.", null]
  if (p.kind === "client") return ["Where", "We come to you, at the address you gave.", null]
  return null
}
export const seatsOf = (store: Pick<Store, "page">) => Math.max(1, parseInt(store.page?.team_seats ?? "1") || 1)
export const loyaltyOf = (store: Pick<Store, "page">) => {
  let v: { vip?: number; regular?: number; days?: number; vip_off?: number } = {}
  try { v = JSON.parse(store.page?.loyalty ?? "{}") } catch {}
  return { vip: v.vip ?? 6, regular: v.regular ?? 3, days: v.days ?? 180, vipOff: v.vip_off ?? 0 }
}
export const mins = (m: number) => (m >= 60 ? `${Math.floor(m / 60)}h${m % 60 ? ` ${m % 60}m` : ""}` : `${m}m`)
export const initials = (name: string) => name.split(/\s+/).filter(Boolean).map((w) => w[0]).slice(0, 2).join("").toUpperCase()

const db = () => createAdminClient()

export async function services(storeId: string, all = false): Promise<Service[]> {
  try {
    let q = db().from("store_services").select("*").eq("store_id", storeId).order("position").order("created_at")
    if (!all) q = q.eq("active", true)
    return ((await q).data as Service[] | null) ?? []
  } catch { return [] }
}

// Her team. The owner is always on it: the first time anyone looks, she is added with sensible hours.
export async function staff(store: Store, all = false): Promise<Staff[]> {
  try {
    const { data } = await db().from("store_staff").select("*").eq("store_id", store.id).order("position").order("created_at")
    let list = (data as Staff[] | null) ?? []
    if (!list.some((s) => s.is_owner)) {
      const { data: me } = await db().from("store_staff").insert({ store_id: store.id, name: store.page?.owner_name || store.name, role: "Owner", email: store.owner_email ?? null, is_owner: true, hours: DEFAULT_HOURS }).select("*").maybeSingle()
      if (me) list = [me as Staff, ...list]
    }
    return all ? list : list.filter((s) => s.active)
  } catch { return [] }
}

// A team member does a service if she ticked it, or ticked nothing yet (then she does everything).
export const does = (s: Staff, serviceId: string) => !s.service_ids?.length || s.service_ids.includes(serviceId)

export async function appointments(storeId: string, from: Date, to: Date): Promise<Appointment[]> {
  try {
    const { data } = await db().from("store_appointments").select("*").eq("store_id", storeId).gte("starts_at", from.toISOString()).lt("starts_at", to.toISOString()).order("starts_at")
    return ((data as Appointment[] | null) ?? []).filter(live)
  } catch { return [] }
}

// A booking still waiting on its deposit only holds the time for a little while.
export const live = (a: Appointment) => !(a.status === "pending" && a.hold_until && new Date(a.hold_until).getTime() < Date.now())
export const counts = (a: Appointment) => a.status !== "cancelled" && live(a)

export async function allAppointments(storeId: string): Promise<Appointment[]> {
  try {
    const { data } = await db().from("store_appointments").select("*").eq("store_id", storeId).order("starts_at", { ascending: false }).limit(5000)
    return ((data as Appointment[] | null) ?? []).filter(live)
  } catch { return [] }
}

export async function clients(storeId: string): Promise<Client[]> {
  try {
    return ((await db().from("store_clients").select("*").eq("store_id", storeId).order("name")).data as Client[] | null) ?? []
  } catch { return [] }
}

export async function plans(storeId: string, all = false): Promise<Plan[]> {
  try {
    let q = db().from("store_service_plans").select("*").eq("store_id", storeId).order("position").order("created_at")
    if (!all) q = q.eq("active", true)
    return ((await q).data as Plan[] | null) ?? []
  } catch { return [] }
}

// What a client has spent and how often she comes, and so whether she's VIP, a regular, or new.
// She can be set by hand too; that wins over the count.
export function statsFor(c: Pick<Client, "id" | "tier">, appts: Appointment[], store: Pick<Store, "page">): ClientStats {
  const L = loyaltyOf(store)
  const now = Date.now()
  const mine = appts.filter((a) => a.client_id === c.id && a.status !== "cancelled")
  const past = mine.filter((a) => new Date(a.starts_at).getTime() <= now && a.status !== "no_show" && a.status !== "pending")
  const since = now - L.days * 86400000
  const recent = past.filter((a) => new Date(a.starts_at).getTime() >= since).length
  const spent = past.reduce((n, a) => n + Math.max(a.paid_cents, a.status === "done" ? a.price_cents : a.paid_cents), 0)
  const upcoming = mine.filter((a) => new Date(a.starts_at).getTime() > now && counts(a)).sort((a, b) => a.starts_at.localeCompare(b.starts_at))
  const auto: Tier = recent >= L.vip ? "VIP" : recent >= L.regular ? "Regular" : "New"
  const tier = (c.tier === "VIP" || c.tier === "Regular" || c.tier === "New" ? c.tier : auto) as Tier
  past.sort((a, b) => b.starts_at.localeCompare(a.starts_at))
  // How often she comes: the average gap between visits, in days.
  const everyDays = past.length > 1 ? Math.round((new Date(past[0].starts_at).getTime() - new Date(past[past.length - 1].starts_at).getTime()) / 86400000 / (past.length - 1)) : null
  const tally = new Map<string, number>()
  for (const a of past) tally.set(a.service_name, (tally.get(a.service_name) ?? 0) + 1)
  const favorite = [...tally.entries()].sort((a, b) => b[1] - a[1])[0]?.[0] ?? null
  return { favorite, visits: past.length, recent, spent, noShows: mine.filter((a) => a.status === "no_show").length, last: past[0] ?? null, first: past[past.length - 1] ?? null, next: upcoming[0] ?? null, tier, everyDays }
}

// The price this client pays: VIPs get the VIP price where she set one, or her VIP percentage off.
export function priceFor(s: Service, tier: Tier, store: Pick<Store, "page">) {
  if (tier !== "VIP") return s.price_cents
  if (s.vip_price_cents != null) return s.vip_price_cents
  const off = loyaltyOf(store).vipOff
  return off ? Math.round(s.price_cents * (100 - off) / 100) : s.price_cents
}

// Open times for a service on one day, every 15 minutes, for one team member or whoever is free.
export function openTimes({ day, service, team, booked, tz, stepMin = 15, leadMin = 120, gapMin = 0, closed = [] }: { day: string; service: Service; team: Staff[]; booked: Appointment[]; tz: string; stepMin?: number; leadMin?: number; gapMin?: number; closed?: string[] }): { at: string; staffId: string }[] {
  if (closed.includes(day)) return []
  const gap = gapMin * 60000
  const wd = String(Number(formatInTimeZone(new Date(`${day}T12:00:00Z`), "UTC", "i")))
  const earliest = Date.now() + leadMin * 60000
  const out = new Map<string, string>()
  for (const s of team) {
    if (!does(s, service.id)) continue
    const h = (s.hours ?? DEFAULT_HOURS)[wd]
    if (!h) continue
    const open = fromZonedTime(`${day}T${h[0]}:00`, tz).getTime()
    const close = fromZonedTime(`${day}T${h[1]}:00`, tz).getTime()
    const mine = booked.filter((a) => a.staff_id === s.id && counts(a))
    for (let t = open; t + service.minutes * 60000 <= close; t += stepMin * 60000) {
      if (t < earliest) continue
      const end = t + service.minutes * 60000
      // Her break between clients keeps space before and after each booking.
      if (mine.some((a) => new Date(a.starts_at).getTime() - gap < end && new Date(a.ends_at).getTime() + gap > t)) continue
      const key = new Date(t).toISOString()
      if (!out.has(key)) out.set(key, s.id)
    }
  }
  return [...out.entries()].sort(([a], [b]) => a.localeCompare(b)).map(([at, staffId]) => ({ at, staffId }))
}

export const dayKey = (d: Date, tz: string) => formatInTimeZone(d, tz, "yyyy-MM-dd")

// Who's growing her business: the clients each person brought in, and what they've spent since.
export function broughtIn(c: Pick<Client, "id">, all: Client[], appts: Appointment[], store: Pick<Store, "page">) {
  const theirs = all.filter((x) => x.referred_by === c.id)
  return { count: theirs.length, value: theirs.reduce((n, x) => n + statsFor(x, appts, store).spent, 0), people: theirs }
}

export type Supply = { id: string; store_id: string; name: string; category: string | null; count: number; low_at: number; cost_cents: number | null }
export type SupplyBuy = { id: string; supply_id: string | null; name: string; qty: number; total_cents: number; bought_at: string }
export async function supplyBuys(storeId: string): Promise<SupplyBuy[]> {
  try { return ((await db().from("store_supply_buys").select("*").eq("store_id", storeId).order("bought_at", { ascending: false }).limit(2000)).data as SupplyBuy[] | null) ?? [] } catch { return [] }
}
export async function supplies(storeId: string): Promise<Supply[]> {
  try { return ((await db().from("store_supplies").select("*").eq("store_id", storeId).order("name")).data as Supply[] | null) ?? [] } catch { return [] }
}
