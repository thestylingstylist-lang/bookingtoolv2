"use server"

import { headers } from "next/headers"
import { stripe, shopMonthlyPrice, shopPlanPrice, SHOP_PLANS, type ShopPlanKey } from "@/lib/stripe"

const emailRe = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

export type ShopStarted = { ok: true; clientSecret: string; returnUrl: string } | { ok: false; error: string }

// Marvberry Shop sign-up: a $9.99 monthly subscription. No app account yet; the team sets up each shop.
export async function startShop(form: { name: string; email: string; business: string; ref?: string; plan?: string; yearly?: boolean }): Promise<ShopStarted> {
  const name = form.name.trim()
  const email = form.email.trim().toLowerCase()
  const business = form.business.trim()
  if (!name) return { ok: false, error: "Enter your name." }
  if (!emailRe.test(email)) return { ok: false, error: "Enter a valid email address." }
  // Which plan they picked on the homepage. Anything unknown falls back to the $9.99 monthly Jumpstart.
  const plan = form.plan && form.plan in SHOP_PLANS ? (form.plan as ShopPlanKey) : null
  const yearly = !!form.yearly && !!plan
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
      items: [{ price: plan ? await shopPlanPrice(s, plan, yearly) : await shopMonthlyPrice(s) }],
      payment_behavior: "default_incomplete",
      payment_settings: { save_default_payment_method: "on_subscription" },
      metadata: { product: "marvberry_shop", business, plan: plan ?? "jumpstart", billing: yearly ? "yearly" : "monthly", ...(ref ? { ref } : {}) },
      expand: ["latest_invoice.confirmation_secret"],
    })
    const secret = (sub.latest_invoice as { confirmation_secret?: { client_secret?: string } } | null)?.confirmation_secret?.client_secret
    if (!secret) return { ok: false, error: "The payment couldn't be prepared. Try again in a moment." }
    const h = await headers()
    const origin = `${h.get("x-forwarded-proto") ?? "https"}://${h.get("x-forwarded-host") ?? h.get("host")}`
    return { ok: true, clientSecret: secret, returnUrl: `${origin}/shop/start?s=${sub.id}` }
  } catch (e) {
    console.error("[shop]", e)
    return { ok: false, error: "The payment couldn't be prepared. Try again in a moment." }
  }
}

// ---- New Year's wait list, for people an owner invites ----
// They either save a card to hold their spot (nothing charged until opening day) or just leave their email.
export type WaitStart = { ok: true; secret?: string; customer: string } | { ok: false; error: string }

export async function joinWaitlist(form: { name: string; email: string; business: string; ref: string; hold: boolean }): Promise<WaitStart> {
  const name = form.name.trim()
  const email = form.email.trim().toLowerCase()
  const business = form.business.trim()
  if (!name) return { ok: false, error: "Enter your name." }
  if (!emailRe.test(email)) return { ok: false, error: "Enter a valid email address." }
  try {
    const { storeBySlug } = await import("@/lib/store")
    const inviter = /^[a-z0-9-]{1,80}$/.test(form.ref) ? await storeBySlug(form.ref) : null
    const s = stripe()
    const meta = { product: "marvberry_shop", waitlist: form.hold ? "holding" : "email", business, joined: new Date().toISOString().slice(0, 10), ...(inviter ? { ref: inviter.id, ref_name: inviter.name } : {}) }
    const existing = (await s.customers.list({ email, limit: 10 })).data.find((c) => c.metadata?.product === "marvberry_shop")
    const customer = existing ? (await s.customers.update(existing.id, { name, metadata: { ...existing.metadata, ...meta } })).id : (await s.customers.create({ email, name, metadata: meta })).id
    if (form.hold) {
      const si = await s.setupIntents.create({ customer, usage: "off_session", automatic_payment_methods: { enabled: true }, metadata: { product: "marvberry_shop", waitlist: "hold" } })
      return { ok: true, secret: si.client_secret!, customer }
    }
    await waitlistEmails(name, email, business, inviter?.name ?? "", inviter?.owner_email ?? "", false)
    return { ok: true, customer }
  } catch (e) {
    console.error("[waitlist]", e)
    return { ok: false, error: "That didn't go through. Try again in a moment." }
  }
}

// After the card is saved: keep it on file for opening day and say thank you.
export async function confirmHold(setupIntentId: string, ref: string): Promise<{ ok: boolean }> {
  try {
    const s = stripe()
    const si = await s.setupIntents.retrieve(setupIntentId)
    if (si.status !== "succeeded" || !si.customer || !si.payment_method) return { ok: false }
    const customerId = typeof si.customer === "string" ? si.customer : si.customer.id
    const pm = typeof si.payment_method === "string" ? si.payment_method : si.payment_method.id
    const c = await s.customers.update(customerId, { invoice_settings: { default_payment_method: pm }, metadata: { waitlist: "held" } })
    const { storeBySlug } = await import("@/lib/store")
    const inviter = /^[a-z0-9-]{1,80}$/.test(ref) ? await storeBySlug(ref) : null
    await waitlistEmails(c.name ?? "", c.email ?? "", c.metadata?.business ?? "", inviter?.name ?? "", inviter?.owner_email ?? "", true)
    return { ok: true }
  } catch (e) {
    console.error("[waitlist hold]", e)
    return { ok: false }
  }
}

async function waitlistEmails(name: string, email: string, business: string, inviter: string, inviterEmail: string, held: boolean) {
  const { sendEmail } = await import("@/lib/email")
  const first = name.split(/\s+/)[0] || "there"
  const body = held
    ? `Your spot on Marvberry Shop is held at the New Year's price, $9.99 a month. Nothing has been charged. When your spot opens, someone from Marvberry will reach out to you personally and start building your store with you. Your first payment goes through that day.`
    : `You're on the Marvberry Shop list. When spots open in the new year, we'll email you first, while there are spots left.`
  await sendEmail({
    to: email,
    subject: held ? "Your spot is held" : "You're on the list",
    html: `<p>Hi ${first},</p><p>${inviter ? `Thank you for coming through ${inviter}'s invitation. ` : ""}${body}</p><p>Your shop, your services and your community, in one place. We can't wait to build it with you.</p>`,
    text: `Hi ${first},\n\n${inviter ? `Thank you for coming through ${inviter}'s invitation. ` : ""}${body}`,
    fromName: "Marvberry Shop",
  }).catch(() => null)
  if (inviterEmail) await sendEmail({
    to: inviterEmail,
    subject: `${name || "Someone"} joined through your invitation`,
    html: `<p>${name || "Someone"}${business ? ` (${business})` : ""} just ${held ? "held a spot on" : "joined the list for"} Marvberry Shop through your link. Thank you for sharing.</p><p>When they open their store and stay two months, your next month is free.</p>`,
    text: `${name || "Someone"} just ${held ? "held a spot on" : "joined the list for"} Marvberry Shop through your link. When they open their store and stay two months, your next month is free.`,
    fromName: "Marvberry Shop",
  }).catch(() => null)
  const { ADMIN_EMAILS } = await import("@/lib/admin")
  await sendEmail({ to: ADMIN_EMAILS[0], subject: `Wait list: ${name} ${held ? "held a spot (card saved)" : "joined (email only)"}`, text: `${name} <${email}>${business ? `, ${business}` : ""}${inviter ? `, invited by ${inviter}` : ""}. ${held ? "Card saved, nothing charged." : "Email only."}`, html: `<p>${name} &lt;${email}&gt;${business ? `, ${business}` : ""}${inviter ? `, invited by ${inviter}` : ""}. ${held ? "Card saved, nothing charged." : "Email only."}</p>`, fromName: "Marvberry Shop" }).catch(() => null)
}
