"use server"

import { redirect } from "next/navigation"
import { stripe, siteUrl } from "@/lib/stripe"
import { ownerStore } from "../owner"

// The store owner's own Marvberry Shop plan, billed on Marvberry's Stripe (never the store's).
const PLAN_CENTS = 999

async function customerFor(storeId: string, email: string, create: boolean) {
  const s = stripe()
  let found = (await s.customers.list({ email, limit: 20 })).data.find((c) => c.metadata?.store_id === storeId)
  // Paid from a payment link under another email (before the store was handed over): find it by the store.
  if (!found) found = (await s.customers.search({ query: `metadata['store_id']:'${storeId.replace(/[^a-zA-Z0-9-]/g, "")}'`, limit: 5 }).catch(() => ({ data: [] as never[] }))).data.find((c) => c.metadata?.kind === "shop_owner")
  if (found || !create) return found ?? null
  return s.customers.create({ email, metadata: { store_id: storeId, kind: "shop_owner" } })
}

export type ShopPlan = { status: "none" | "active" | "past_due" | "canceled"; next?: number; amount?: number; card?: string; ending?: boolean }

export async function shopPlan(storeId: string, email: string): Promise<ShopPlan> {
  try {
    const c = await customerFor(storeId, email, false)
    if (!c) return { status: "none" }
    const sub = (await stripe().subscriptions.list({ customer: c.id, status: "all", limit: 5, expand: ["data.default_payment_method"] })).data.find((x) => x.metadata?.store_id === storeId)
    if (!sub) return { status: "none" }
    const item = sub.items.data[0]
    const pm = sub.default_payment_method as { card?: { brand: string; last4: string } } | null
    const status = sub.status === "active" || sub.status === "trialing" ? "active" : sub.status === "past_due" || sub.status === "unpaid" ? "past_due" : "canceled"
    return { status, next: (item as unknown as { current_period_end?: number })?.current_period_end, amount: item?.price?.unit_amount ?? PLAN_CENTS, card: pm?.card ? `${pm.card.brand[0].toUpperCase()}${pm.card.brand.slice(1)} ending ${pm.card.last4}` : undefined, ending: !!sub.cancel_at_period_end }
  } catch (e) {
    console.error("[shop plan]", e)
    return { status: "none" }
  }
}

// Add a card and make the first payment, on Marvberry's own page. Stripe only supplies the card box.
export async function startShopPlan(): Promise<{ ok: true; secret: string; email: string } | { ok: false; error: string }> {
  const store = await ownerStore()
  return startPlanFor(store.id, (store.owner_email ?? "").toLowerCase(), `${siteUrl()}/shop/manage/settings?billing=done`)
}

// A payment link the Marvberry team sends a new owner: pays for that store's plan, no sign-in needed.
export async function startShopPlanByLink(token: string): Promise<{ ok: true; secret: string; email: string } | { ok: false; error: string }> {
  const { readToken } = await import("@/lib/store")
  const t = readToken<{ st: string; e: string; k: string; x: number }>(token)
  if (!t || t.k !== "pay" || !t.e) return { ok: false, error: "This payment link has expired. Ask Marvberry for a new one." }
  return startPlanFor(t.st, t.e.toLowerCase(), `${siteUrl()}/shop/pay/done`)
}

async function startPlanFor(storeId: string, email: string, returnUrl: string): Promise<{ ok: true; secret: string; email: string } | { ok: false; error: string }> {
  try {
    const store = { id: storeId }
    const existing = await customerFor(store.id, email, false)
    if (existing) {
      const live = (await stripe().subscriptions.list({ customer: existing.id, status: "all", limit: 5 })).data.find((x) => x.metadata?.store_id === store.id && ["active", "trialing", "past_due"].includes(x.status))
      if (live) return { ok: false, error: "This store's plan is already paid. Thank you." }
    }
    const c = existing ?? (await customerFor(store.id, email, true))
    // A gifted store: the card is saved now, the first payment waits until the gift months end.
    const { giftFreeUntil } = await import("@/lib/gifts")
    const free = await giftFreeUntil(store.id)
    const trial = free && free.getTime() > Date.now() + 2 * 86400000 ? { trial_end: Math.floor(free.getTime() / 1000) } : {}
    const session = await stripe().checkout.sessions.create({
      ui_mode: "elements" as never,
      mode: "subscription",
      customer: c!.id,
      client_reference_id: store.id,
      line_items: [{ price_data: { currency: "usd", unit_amount: PLAN_CENTS, recurring: { interval: "month" }, product_data: { name: "Marvberry Shop" } }, quantity: 1 }],
      subscription_data: { ...trial, metadata: { store_id: store.id, kind: "shop_owner" } },
      return_url: returnUrl,
    } as never)
    return { ok: true, secret: (session as { client_secret: string }).client_secret, email }
  } catch (e) {
    console.error("[shop plan start]", e)
    return { ok: false, error: "Billing couldn't open. Try again in a moment." }
  }
}

async function mySub() {
  const store = await ownerStore()
  const c = await customerFor(store.id, (store.owner_email ?? "").toLowerCase(), false)
  if (!c) return null
  const sub = (await stripe().subscriptions.list({ customer: c.id, status: "all", limit: 5 })).data.find((x) => x.metadata?.store_id === store.id && x.status !== "canceled" && x.status !== "incomplete_expired")
  return { store, customer: c.id, sub: sub ?? null }
}

// Her past payments, newest first, with a receipt she can download.
export async function planInvoices(): Promise<{ id: string; when: number; amount: number; paid: boolean; pdf: string | null }[]> {
  try {
    const m = await mySub()
    if (!m) return []
    return (await stripe().invoices.list({ customer: m.customer, limit: 24 })).data.map((v) => ({ id: v.id!, when: v.created, amount: v.amount_paid || v.amount_due, paid: v.status === "paid", pdf: v.invoice_pdf ?? null }))
  } catch (e) { console.error("[plan invoices]", e); return [] }
}

// Change card: a card box on our page saves the new card; then it's used for every payment from now on.
export async function startCardChange(): Promise<{ ok: true; secret: string } | { ok: false; error: string }> {
  try {
    const m = await mySub()
    if (!m) return { ok: false, error: "There's no plan to update yet." }
    const si = await stripe().setupIntents.create({ customer: m.customer, usage: "off_session", automatic_payment_methods: { enabled: true } })
    return { ok: true, secret: si.client_secret! }
  } catch (e) { console.error("[card change]", e); return { ok: false, error: "That couldn't open. Try again in a moment." } }
}

export async function finishCardChange(setupIntentId: string): Promise<{ ok: boolean }> {
  try {
    const m = await mySub()
    if (!m) return { ok: false }
    const si = await stripe().setupIntents.retrieve(setupIntentId)
    if (si.customer !== m.customer || si.status !== "succeeded" || !si.payment_method) return { ok: false }
    const pm = typeof si.payment_method === "string" ? si.payment_method : si.payment_method.id
    await stripe().customers.update(m.customer, { invoice_settings: { default_payment_method: pm } })
    if (m.sub) {
      await stripe().subscriptions.update(m.sub.id, { default_payment_method: pm })
      // If a payment was waiting on a better card, try it again now.
      if (m.sub.status === "past_due" && m.sub.latest_invoice) await stripe().invoices.pay(typeof m.sub.latest_invoice === "string" ? m.sub.latest_invoice : m.sub.latest_invoice.id!).catch(() => null)
    }
    return { ok: true }
  } catch (e) { console.error("[card change finish]", e); return { ok: false } }
}

// Cancel keeps everything open until the end of the month she paid for; she can change her mind until then.
export async function cancelPlan() {
  const m = await mySub()
  if (m?.sub) await stripe().subscriptions.update(m.sub.id, { cancel_at_period_end: true })
  redirect("/shop/manage/settings/plan/manage?done=cancelled")
}
export async function keepPlan() {
  const m = await mySub()
  if (m?.sub) await stripe().subscriptions.update(m.sub.id, { cancel_at_period_end: false })
  redirect("/shop/manage/settings/plan/manage?done=kept")
}

// Change card, see invoices, or cancel, on Stripe's own page.
export async function openShopBilling() {
  const store = await ownerStore()
  const c = await customerFor(store.id, (store.owner_email ?? "").toLowerCase(), false)
  if (!c) redirect("/shop/manage/settings")
  const session = await stripe().billingPortal.sessions.create({ customer: c.id, return_url: `${siteUrl()}/shop/manage/settings` })
  redirect(session.url)
}
