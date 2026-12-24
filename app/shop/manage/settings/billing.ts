"use server"

import { redirect } from "next/navigation"
import { stripe, siteUrl } from "@/lib/stripe"
import { ownerStore } from "../owner"

// The store owner's own Marvberry Shop plan, billed on Marvberry's Stripe (never the store's).
const PLAN_CENTS = 999

async function customerFor(storeId: string, email: string, create: boolean) {
  const s = stripe()
  const found = (await s.customers.list({ email, limit: 20 })).data.find((c) => c.metadata?.store_id === storeId)
  if (found || !create) return found ?? null
  return s.customers.create({ email, metadata: { store_id: storeId, kind: "shop_owner" } })
}

export type ShopPlan = { status: "none" | "active" | "past_due" | "canceled"; next?: number; amount?: number; card?: string }

export async function shopPlan(storeId: string, email: string): Promise<ShopPlan> {
  try {
    const c = await customerFor(storeId, email, false)
    if (!c) return { status: "none" }
    const sub = (await stripe().subscriptions.list({ customer: c.id, status: "all", limit: 5, expand: ["data.default_payment_method"] })).data.find((x) => x.metadata?.store_id === storeId)
    if (!sub) return { status: "none" }
    const item = sub.items.data[0]
    const pm = sub.default_payment_method as { card?: { brand: string; last4: string } } | null
    const status = sub.status === "active" || sub.status === "trialing" ? "active" : sub.status === "past_due" || sub.status === "unpaid" ? "past_due" : "canceled"
    return { status, next: (item as unknown as { current_period_end?: number })?.current_period_end, amount: item?.price?.unit_amount ?? PLAN_CENTS, card: pm?.card ? `${pm.card.brand[0].toUpperCase()}${pm.card.brand.slice(1)} ending ${pm.card.last4}` : undefined }
  } catch (e) {
    console.error("[shop plan]", e)
    return { status: "none" }
  }
}

// Add a card and make the first payment, on Marvberry's own page. Stripe only supplies the card box.
export async function startShopPlan(): Promise<{ ok: true; secret: string; email: string } | { ok: false; error: string }> {
  try {
    const store = await ownerStore()
    const email = (store.owner_email ?? "").toLowerCase()
    const c = await customerFor(store.id, email, true)
    const session = await stripe().checkout.sessions.create({
      ui_mode: "elements" as never,
      mode: "subscription",
      customer: c!.id,
      client_reference_id: store.id,
      line_items: [{ price_data: { currency: "usd", unit_amount: PLAN_CENTS, recurring: { interval: "month" }, product_data: { name: "Marvberry Shop" } }, quantity: 1 }],
      subscription_data: { metadata: { store_id: store.id, kind: "shop_owner" } },
      return_url: `${siteUrl()}/shop/manage/settings?billing=done`,
    } as never)
    return { ok: true, secret: (session as { client_secret: string }).client_secret, email }
  } catch (e) {
    console.error("[shop plan start]", e)
    return { ok: false, error: "Billing couldn't open. Try again in a moment." }
  }
}

// Change card, see invoices, or cancel, on Stripe's own page.
export async function openShopBilling() {
  const store = await ownerStore()
  const c = await customerFor(store.id, (store.owner_email ?? "").toLowerCase(), false)
  if (!c) redirect("/shop/manage/settings")
  const session = await stripe().billingPortal.sessions.create({ customer: c.id, return_url: `${siteUrl()}/shop/manage/settings` })
  redirect(session.url)
}
