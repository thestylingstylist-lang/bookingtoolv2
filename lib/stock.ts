// Stock goes down when something that ships is paid for.
// Each checkout remembers what it took ("stock": product ids, or "<id>~<n>" for a size or colour).
// A paid checkout is counted once: it's marked "stocked" on the seller's Stripe before the count changes.
import type Stripe from "stripe"
import { stripe } from "@/lib/stripe"
import { createAdminClient } from "@/lib/supabase/admin"
import { splitOption, type Store } from "@/lib/store"

type Row = { id: string; stock: number | null; variants: { name: string; stock: number | null; price_cents?: number }[] | null }

async function take(storeId: string, picks: string[]) {
  const db = createAdminClient()
  const ids = [...new Set(picks.map((x) => splitOption(x).pid))]
  if (!ids.length) return
  const { data } = await db.from("store_products").select("id, stock, variants").eq("store_id", storeId).in("id", ids)
  for (const p of (data ?? []) as Row[]) {
    const mine = picks.filter((x) => splitOption(x).pid === p.id)
    const variants = p.variants ? p.variants.map((v) => ({ ...v })) : null
    let stock = p.stock
    for (const x of mine) {
      const { n } = splitOption(x)
      if (n !== null && variants?.[n] && variants[n].stock != null) variants[n].stock = Math.max(0, variants[n].stock! - 1)
      else if (n === null && stock != null) stock = Math.max(0, stock - 1)
    }
    await db.from("store_products").update({ stock, variants }).eq("id", p.id).eq("store_id", storeId)
  }
}

// Count one paid checkout, if it hasn't been counted yet.
export async function countSale(store: Store, cs: Stripe.Checkout.Session) {
  if (!store.stripe_account_id || !cs.metadata?.stock || cs.metadata.stocked === "1") return
  if (cs.status !== "complete" || (cs.payment_status !== "paid" && cs.payment_status !== "no_payment_required")) return
  await stripe().checkout.sessions.update(cs.id, { metadata: { ...cs.metadata, stocked: "1" } }, { stripeAccount: store.stripe_account_id })
  await take(store.id, cs.metadata.stock.split(",").filter(Boolean))
}

// Catch up on recent sales that weren't counted (someone closed the page before coming back).
export async function catchUpStock(store: Store, days = 3) {
  if (!store.stripe_account_id) return
  try {
    const since = Math.floor(Date.now() / 1000) - days * 86400
    const list = await stripe().checkout.sessions.list({ status: "complete", created: { gte: since }, limit: 50 }, { stripeAccount: store.stripe_account_id })
    for (const cs of list.data) if (cs.metadata?.stock && cs.metadata.stocked !== "1") await countSale(store, cs)
  } catch (e) { console.error("[stock catch-up]", e) }
}
