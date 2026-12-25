import "server-only"
// Live shipping rates from Shippo (USPS, UPS, FedEx). If Shippo isn't connected yet, or can't price an address,
// the store's own flat rate is used, so checkout never gets stuck.
import type { Store } from "@/lib/store"

export type Addr = { name?: string; street1: string; street2?: string; city: string; state: string; zip: string; country?: string }
export type Rate = { id: string; label: string; cents: number; days: number | null }

const P = (store: Store) => (store.page ?? {}) as Record<string, string>

export function shipFrom(store: Store): Addr | null {
  const p = P(store)
  if (!p.ship_street || !p.ship_city || !p.ship_state || !p.ship_zip) return null
  return { name: p.ship_name || store.name, street1: p.ship_street, street2: p.ship_street2 || undefined, city: p.ship_city, state: p.ship_state, zip: p.ship_zip, country: "US" }
}

export function flatCents(store: Store) {
  const n = Math.round(parseFloat(P(store).ship_flat ?? "") * 100)
  return Number.isFinite(n) && n >= 0 ? n : 599
}

// Rates for one box holding `count` items of the store's usual weight.
export async function shippingRates(store: Store, to: Addr, count: number): Promise<Rate[]> {
  const flat: Rate[] = [{ id: "flat", label: "Standard shipping", cents: flatCents(store), days: null }]
  return (await shippoRates(store, to, count)) ?? flat
}

// Real carrier rates only, or null when Shippo isn't connected, there's no ships-from address, or nothing came back.
export async function shippoRates(store: Store, to: Addr, count: number, ozOverride?: number, postageOnly = false): Promise<Rate[] | null> {
  const p = P(store)
  const key = process.env.SHIPPO_API_KEY
  const from = shipFrom(store)
  if (!key || !from) return null
  const each = parseFloat(p.ship_oz ?? "") || 16
  const total = ozOverride && ozOverride > 0 ? ozOverride : each * Math.max(1, count)
  const parcel = { length: p.ship_l || "10", width: p.ship_w || "8", height: p.ship_h || "2", distance_unit: "in", weight: String(Math.max(1, total)), mass_unit: "oz" }
  const a = (x: Addr) => ({ name: x.name || "Customer", street1: x.street1, street2: x.street2 || "", city: x.city, state: x.state, zip: x.zip, country: x.country || "US" })
  try {
    const r = await fetch("https://api.goshippo.com/shipments/", {
      method: "POST",
      headers: { Authorization: `ShippoToken ${key}`, "Content-Type": "application/json" },
      body: JSON.stringify({ address_from: a(from), address_to: a(to), parcels: [parcel], async: false }),
      cache: "no-store",
    })
    if (!r.ok) throw new Error(`shippo ${r.status}`)
    const data = (await r.json()) as { rates?: { object_id: string; amount: string; currency: string; provider: string; servicelevel?: { name?: string }; estimated_days?: number | null }[] }
    const rates = (data.rates ?? [])
      .filter((x) => x.currency === "USD" && Number(x.amount) > 0)
      .map((x) => ({ id: x.object_id, carrier: x.provider, label: `${x.provider} ${x.servicelevel?.name ?? ""}`.trim(), cents: Math.round(Number(x.amount) * 100), days: x.estimated_days ?? null }))
      .sort((x, y) => x.cents - y.cents)
    // The carrier she ships with, if she picked one (falls back to all if that carrier has nothing for this address).
    const want = (P(store).ship_carrier ?? "").toLowerCase()
    const mine = want ? rates.filter((x) => x.carrier.toLowerCase().includes(want)) : []
    const pool = mine.length ? mine : rates
    // One of each service, cheapest first; with no carrier picked, each carrier gets its cheapest in first. Five at most.
    const pick: typeof pool = []
    const add = (x: (typeof pool)[number] | undefined) => { if (x && !pick.some((p) => p.label === x.label)) pick.push(x) }
    if (!mine.length) for (const c of [...new Set(pool.map((x) => x.carrier))]) add(pool.find((x) => x.carrier === c))
    for (const x of pool) { if (pick.length >= 5) break; add(x) }
    // Her handling fee, if she set one, goes on top of the postage.
    const fee = postageOnly ? 0 : Math.max(0, Math.round((parseFloat(P(store).ship_handling ?? "") || 0) * 100))
    const short = pick.slice(0, 5).sort((x, y) => x.cents - y.cents).map((x) => ({ id: x.id, label: x.label, cents: x.cents + fee, days: x.days }))
    return short.length ? short : null

  } catch (e) {
    console.error("[shipping rates]", e)
    return null
  }
}

const shippo = (path: string, init?: RequestInit) =>
  fetch(`https://api.goshippo.com${path}`, { ...init, headers: { Authorization: `ShippoToken ${process.env.SHIPPO_API_KEY}`, "Content-Type": "application/json" }, cache: "no-store" })

// The real price of a rate, read back from Shippo so the amount charged can't be changed in the browser.
export async function rateCents(rateId: string): Promise<{ cents: number; label: string } | null> {
  if (!process.env.SHIPPO_API_KEY || !/^[a-f0-9]{20,40}$/i.test(rateId)) return null
  const r = await shippo(`/rates/${rateId}`)
  if (!r.ok) return null
  const x = (await r.json()) as { amount: string; currency: string; provider: string; servicelevel?: { name?: string } }
  if (x.currency !== "USD") return null
  return { cents: Math.round(Number(x.amount) * 100), label: `${x.provider} ${x.servicelevel?.name ?? ""}`.trim() }
}

// Buy the label. Returns the printable PDF and tracking, or null if Shippo couldn't make it.
export async function purchaseLabel(rateId: string): Promise<{ label: string; tracking: string; trackUrl: string } | null> {
  const r = await shippo("/transactions/", { method: "POST", body: JSON.stringify({ rate: rateId, label_file_type: "PDF_4x6", async: false }) })
  const x = (await r.json().catch(() => ({}))) as { status?: string; label_url?: string; tracking_number?: string; tracking_url_provider?: string; messages?: unknown }
  if (!r.ok || x.status !== "SUCCESS" || !x.label_url) { console.error("[label]", r.status, x.messages); return null }
  return { label: x.label_url, tracking: x.tracking_number ?? "", trackUrl: x.tracking_url_provider ?? "" }
}
