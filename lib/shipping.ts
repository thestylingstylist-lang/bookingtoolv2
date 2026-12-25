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
  const p = P(store)
  const flat: Rate[] = [{ id: "flat", label: "Standard shipping", cents: flatCents(store), days: null }]
  const key = process.env.SHIPPO_API_KEY
  const from = shipFrom(store)
  if (!key || !from) return flat
  const each = parseFloat(p.ship_oz ?? "") || 16
  const parcel = { length: p.ship_l || "10", width: p.ship_w || "8", height: p.ship_h || "2", distance_unit: "in", weight: String(Math.max(1, each * Math.max(1, count))), mass_unit: "oz" }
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
      .map((x) => ({ id: x.object_id, label: `${x.provider} ${x.servicelevel?.name ?? ""}`.trim(), cents: Math.round(Number(x.amount) * 100), days: x.estimated_days ?? null }))
      .sort((x, y) => x.cents - y.cents)
    // The cheapest few, one per service, so the choice stays short.
    const seen = new Set<string>()
    const short = rates.filter((x) => (seen.has(x.label) ? false : (seen.add(x.label), true))).slice(0, 4)
    return short.length ? short : flat
  } catch (e) {
    console.error("[shipping rates]", e)
    return flat
  }
}
