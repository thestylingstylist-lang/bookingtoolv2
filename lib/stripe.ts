import "server-only"
import Stripe from "stripe"

// The two plans (live prices in Stripe).
export const AGENT_PRICE_ID = "price_1UTWI2LvX8KV0Gh8TrwdNR9l" // Agent, $67/month
export const CLOSER_PRICE_ID = "price_1UTWNELvX8KV0Gh8Ii4CV4pC" // Marvberry Closer, $147/month
// Early members who signed up at $39 keep it (no longer offered).
export const LEGACY_PRICE_ID = "price_1UKGfgLvX8KV0Gh8MzxuEPta"
// The default plan for a new sign-up.
export const SOLO_PRICE_ID = AGENT_PRICE_ID

export type PlanKey = "agent" | "closer"
export const PLANS: Record<PlanKey, { name: string; price: string; priceId: string }> = {
  agent: { name: "Agent", price: "$67", priceId: AGENT_PRICE_ID },
  closer: { name: "Closer", price: "$147", priceId: CLOSER_PRICE_ID },
}

// What a Stripe price id means, for showing someone their plan.
export function planForPrice(id: string | null | undefined): { name: string; price: string } | null {
  if (id === AGENT_PRICE_ID) return PLANS.agent
  if (id === CLOSER_PRICE_ID) return PLANS.closer
  if (id === LEGACY_PRICE_ID) return { name: "Agent (founding)", price: "$39" }
  return null
}

// Statuses that count as "paid up". past_due keeps access while Stripe retries the card.
export const PAID_STATUSES = ["active", "trialing", "past_due"]

export function stripe() {
  const key = process.env.STRIPE_SECRET_KEY
  if (!key) throw new Error("STRIPE_SECRET_KEY is not set")
  return new Stripe(key)
}

export function siteUrl() {
  return process.env.NEXT_PUBLIC_SITE_URL || "https://marvberry.com"
}

// The Marvberry Suite, bought on marvberry.com/checkout.
export type Purchase = "monthly" | "year" | "atelier"
export const PURCHASES: Record<Purchase, { item: string; detail: string; cents: number; was?: number; split: boolean }> = {
  monthly: { item: "The Marvberry Suite", detail: "Monthly · $150/month", cents: 15000, split: false },
  year: { item: "The Marvberry Suite", detail: "Prepaid year · 12 months for the price of 11", cents: 165000, was: 180000, split: true },
  atelier: { item: "The Atelier", detail: "Private commission", cents: 250000, split: true },
}

// The Suite's $150 monthly price, made once in Stripe and found again by its lookup key.
export async function suiteMonthlyPrice(s: Stripe): Promise<string> {
  const key = "marvberry_suite_monthly_150"
  const found = await s.prices.list({ lookup_keys: [key], active: true, limit: 1 })
  if (found.data[0]) return found.data[0].id
  const product = await s.products.create({ name: "The Marvberry Suite" })
  const price = await s.prices.create({ product: product.id, currency: "usd", unit_amount: 15000, recurring: { interval: "month" }, lookup_key: key })
  return price.id
}

// Marvberry Shop: $9.99 a month, made once in Stripe and found again by its lookup key.
export async function shopMonthlyPrice(s: Stripe): Promise<string> {
  const key = "marvberry_shop_monthly_999"
  const found = await s.prices.list({ lookup_keys: [key], active: true, limit: 1 })
  if (found.data[0]) return found.data[0].id
  const product = await s.products.create({ name: "Marvberry Shop" })
  const price = await s.prices.create({ product: product.id, currency: "usd", unit_amount: 999, recurring: { interval: "month" }, lookup_key: key })
  return price.id
}

// Marvberry Shop plans on the homepage. Each price is made once in Stripe and found again by its lookup key.
export type ShopPlanKey = "jumpstart" | "starter" | "growth" | "scale"
export const SHOP_PLANS: Record<ShopPlanKey, { name: string; month: number; year: number }> = {
  jumpstart: { name: "Business Jumpstart", month: 999, year: 10900 },
  starter: { name: "Starter", month: 2900, year: 28900 },
  growth: { name: "Growth", month: 5900, year: 58900 },
  scale: { name: "Scale", month: 12900, year: 128900 },
}
export async function shopPlanPrice(s: Stripe, plan: ShopPlanKey, yearly: boolean): Promise<string> {
  if (plan === "jumpstart" && !yearly) return shopMonthlyPrice(s)
  const cents = yearly ? SHOP_PLANS[plan].year : SHOP_PLANS[plan].month
  const key = `marvberry_shop_${plan}_${yearly ? "year" : "month"}_${cents}`
  const found = await s.prices.list({ lookup_keys: [key], active: true, limit: 1 })
  if (found.data[0]) return found.data[0].id
  // Same Marvberry Shop product as the $9.99 monthly price, so every plan sits together in Stripe.
  const base = await s.prices.retrieve(await shopMonthlyPrice(s))
  const product = typeof base.product === "string" ? base.product : base.product.id
  const price = await s.prices.create({ product, currency: "usd", unit_amount: cents, recurring: { interval: yearly ? "year" : "month" }, lookup_key: key, nickname: `${SHOP_PLANS[plan].name} ${yearly ? "yearly" : "monthly"}` })
  return price.id
}
