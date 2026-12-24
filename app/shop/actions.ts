"use server"

import { headers } from "next/headers"
import { stripe, shopMonthlyPrice } from "@/lib/stripe"

const emailRe = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

export type ShopStarted = { ok: true; clientSecret: string; returnUrl: string } | { ok: false; error: string }

// Marvberry Shop sign-up: a $9.99 monthly subscription. No app account yet; the team sets up each shop.
export async function startShop(form: { name: string; email: string; business: string; ref?: string }): Promise<ShopStarted> {
  const name = form.name.trim()
  const email = form.email.trim().toLowerCase()
  const business = form.business.trim()
  if (!name) return { ok: false, error: "Enter your name." }
  if (!emailRe.test(email)) return { ok: false, error: "Enter a valid email address." }
  try {
    const s = stripe()
    // Invited by an owner? Remember whose link it was, so she gets her free month when they pay.
    let ref = ""
    if (form.ref && /^[a-z0-9-]{1,80}$/.test(form.ref)) {
      const { storeBySlug } = await import("@/lib/store")
      ref = (await storeBySlug(form.ref))?.id ?? ""
    }
    const existing = await s.customers.list({ email, limit: 1 })
    const customer = existing.data[0]?.id ?? (await s.customers.create({ email, name, metadata: { product: "marvberry_shop", business } })).id
    const sub = await s.subscriptions.create({
      customer,
      items: [{ price: await shopMonthlyPrice(s) }],
      payment_behavior: "default_incomplete",
      payment_settings: { save_default_payment_method: "on_subscription" },
      metadata: { product: "marvberry_shop", business, ...(ref ? { ref } : {}) },
      expand: ["latest_invoice.confirmation_secret"],
    })
    const secret = (sub.latest_invoice as { confirmation_secret?: { client_secret?: string } } | null)?.confirmation_secret?.client_secret
    if (!secret) return { ok: false, error: "The payment couldn't be prepared. Try again in a moment." }
    const h = await headers()
    const origin = `${h.get("x-forwarded-proto") ?? "https"}://${h.get("x-forwarded-host") ?? h.get("host")}`
    return { ok: true, clientSecret: secret, returnUrl: `${origin}/shop?welcome=1` }
  } catch (e) {
    console.error("[shop]", e)
    return { ok: false, error: "The payment couldn't be prepared. Try again in a moment." }
  }
}
