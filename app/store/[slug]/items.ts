// Products as the store shows them: price, sale price, donation or free.
import { usd, perWords, BILLING, billingOf, type StoreProduct } from "@/lib/store"
import type { Item } from "./store-ui"

export type ShopItem = Item & { collection: string | null; category: string | null }

export function toItem(p: StoreProduct): ShopItem {
  const onSale = !!p.sale_cents && p.sale_cents < p.price_cents && p.kind !== "membership"
  const paid = p.access === "paid" || !p.access
  return {
    id: p.id, kind: p.kind, title: p.title, description: p.description,
    price: p.access === "free" ? "Free" : p.access === "donation" ? "By donation" : `${usd(onSale ? p.sale_cents! : p.price_cents)}${perWords(p)}`,
    ...(p.kind === "membership" ? { every: BILLING[billingOf(p)].short } : {}),
    ...(p.stock != null || (p.variants?.length ?? 0) > 0 ? { ship: true } : {}),
    was: onSale && paid ? usd(p.price_cents) : null,
    cents: paid ? (onSale ? p.sale_cents! : p.price_cents) : 0,
    image: p.image_url, external_url: p.external_url, access: p.access ?? "paid",
    collection: p.collection ?? null,
    category: p.category ?? null,
  }
}
