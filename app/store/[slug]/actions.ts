"use server"

import { catchUpStock } from "@/lib/stock"
import { headers } from "next/headers"
import { stripe } from "@/lib/stripe"
import { sendEmail } from "@/lib/email"
import { storeBySlug, storeProducts, priceFor, ownedBy, signToken, seenMember, storeMember, BILLING, billingOf, optionsOf, splitOption } from "@/lib/store"

async function origin() {
  const h = await headers()
  return `${h.get("x-forwarded-proto") ?? "https"}://${h.get("x-forwarded-host") ?? h.get("host")}`
}

export type CheckoutStart = { ok: true; clientSecret: string; account: string; tax: boolean; ship: boolean } | { ok: false; error: string }

// One cart, one checkout: digital products and the membership together, paid to the seller's own Stripe.
export async function startStoreCheckout(slug: string, ids: string[], giftCents = 0, given: Record<string, number> = {}, to: import("@/lib/shipping").Addr | null = null): Promise<CheckoutStart> {
  const store = await storeBySlug(slug)
  if (!store) return { ok: false, error: "This store isn't available." }
  if (!store.stripe_account_id) return { ok: false, error: "Checkout opens soon. Please check back shortly." }
  // Count any recent sales first, so the stock below is current.
  await catchUpStock(store)
  const listed = await storeProducts(store.id)
  // A picked size or colour comes in as "<product id>~<number>".
  const picks = new Map<string, number[]>()
  for (const id of ids) { const { pid, n } = splitOption(id); if (n !== null && Number.isFinite(n)) picks.set(pid, [...(picks.get(pid) ?? []), n]) }
  const products = listed.filter((p) => (ids.includes(p.id) || picks.has(p.id)) && p.kind !== "external" && p.access !== "free")
  // A member who joined one time only can start a monthly gift on its own, with nothing else in the bag.
  const giveOnly = !products.length && !!store.allow_gift && giftCents >= 50
  if (!products.length && !giveOnly) return { ok: false, error: "Your cart is empty." }
  const membership = products.filter((p) => p.kind === "membership").slice(0, 1)
  const memberId = membership[0]?.id ?? listed.find((p) => p.kind === "membership")?.id ?? ""
  const items = [...membership, ...products.filter((p) => p.kind === "digital")]
  // How often the membership charges. One time only means a plain payment, no subscription.
  const rec = membership.length ? BILLING[billingOf(membership[0])].rec : null
  // Only orders with something she mails ask for a shipping address. Downloads and memberships never do.
  const ship = items.some((p) => p.stock != null || (p.variants?.length ?? 0) > 0)
  // Never sell what she doesn't have.
  for (const p of items) {
    if (ids.includes(p.id) && p.stock != null && p.stock <= 0 && !(p.variants?.length)) return { ok: false, error: `Sorry, ${p.title} just sold out.` }
    for (const n of picks.get(p.id) ?? []) if (optionsOf(p)[n]?.out) return { ok: false, error: `Sorry, ${p.title} · ${optionsOf(p)[n].name} just sold out.` }
  }
  // What this order takes from stock, counted once it's paid.
  const stockTake = items.flatMap((p) => [...(ids.includes(p.id) && p.stock != null ? [p.id] : []), ...(picks.get(p.id) ?? []).filter((n) => p.variants?.[n]?.stock != null).map((n) => `${p.id}~${n}`)]).join(",").slice(0, 490)
  try {
    const line_items: { price?: string; price_data?: { currency: string; unit_amount: number; recurring?: { interval: "week" | "month" | "year"; interval_count: number }; product_data: { name: string } }; quantity: number }[] = []
    const donated: string[] = []
    for (const p of items) {
      if (p.access === "donation") {
        // They choose the amount: monthly for a membership, once for anything else.
        const amt = Math.round(Number(given[p.id]) || 0)
        if (amt < 50 || amt > 1000000) return { ok: false, error: "Enter an amount of at least $0.50 for each donation." }
        line_items.push({ price_data: { currency: "usd", unit_amount: amt, product_data: { name: p.title }, ...(p.kind === "membership" && rec ? { recurring: rec } : {}) } as never, quantity: 1 })
        donated.push(p.id)
      } else if (picks.has(p.id) && optionsOf(p).length) {
        // Each size or colour she picked, at its own price.
        const opts = optionsOf(p)
        for (const n of picks.get(p.id)!) { const o = opts[n]; if (o && !o.out) line_items.push({ price_data: { currency: "usd", unit_amount: o.cents, product_data: { name: `${p.title} · ${o.name}` } } as never, quantity: 1 }) }
        if (ids.includes(p.id)) line_items.push({ price_data: { currency: "usd", unit_amount: p.sale_cents && p.sale_cents < p.price_cents ? p.sale_cents : p.price_cents, product_data: { name: p.title } } as never, quantity: 1 })
        donated.push(p.id)
      } else if (p.sale_cents && p.sale_cents < p.price_cents && p.kind !== "membership") {
        // On sale: charge the sale price.
        line_items.push({ price_data: { currency: "usd", unit_amount: p.sale_cents, product_data: { name: p.title } } as never, quantity: 1 })
        donated.push(p.id) // so the download unlocks, same as a donation
      } else line_items.push({ price: await priceFor(store, p), quantity: 1 })
    }
    // A monthly gift in the amount they chose, billed with the membership.
    const gift = Math.round(Number(giftCents) || 0)
    // It always repeats: with the membership's own timing, or monthly when the membership is paid one time only.
    const gave = !!(store.allow_gift && (membership.length || giveOnly) && gift >= 50 && gift <= 1000000)
    const giftRec = rec ?? { interval: "month" as const, interval_count: 1 }
    if (gave) line_items.push({ price_data: { currency: "usd", unit_amount: gift, recurring: giftRec, product_data: { name: "Monthly gift" } }, quantity: 1 })
    // Anything that repeats makes it a subscription; one-time lines are charged once alongside it.
    const sub = !!rec || gave
    // Sales tax is her switch. Stripe works out the right amount from the buyer's address, using the tax
    // settings in her own Stripe. If her Stripe isn't set up for tax yet, checkout still opens without it.
    // Shipping: live rates for her address (or the store's flat rate), chosen at checkout.
    let shipping_options: { shipping_rate_data: { type: "fixed_amount"; display_name: string; fixed_amount: { amount: number; currency: string }; delivery_estimate?: { minimum: { unit: "business_day"; value: number }; maximum: { unit: "business_day"; value: number } }; metadata: Record<string, string> } }[] = []
    if (ship && to) {
      const { shippingRates } = await import("@/lib/shipping")
      const count = items.filter((p) => p.stock != null || (p.variants?.length ?? 0) > 0).length
      const rates = await shippingRates(store, to, count)
      if (sub) {
        // With a membership or monthly gift in the bag it's a subscription, so shipping goes on as a one-time line at the cheapest rate.
        line_items.push({ price_data: { currency: "usd", unit_amount: rates[0].cents, product_data: { name: `Shipping · ${rates[0].label}` } }, quantity: 1 })
      } else {
        shipping_options = rates.slice(0, 5).map((r) => ({ shipping_rate_data: { type: "fixed_amount", display_name: r.label, fixed_amount: { amount: r.cents, currency: "usd" }, ...(r.days ? { delivery_estimate: { minimum: { unit: "business_day" as const, value: r.days }, maximum: { unit: "business_day" as const, value: r.days + 1 } } } : {}), metadata: { shippo_rate: r.id } } }))
      }
    }
    const back = `${await origin()}/store/${store.slug}/thanks?session_id={CHECKOUT_SESSION_ID}`
    // Our own checkout page: Stripe supplies only the secure card box, everything else is ours.
    const open = (tax: boolean, named = true) => stripe().checkout.sessions.create(
      {
        ...(tax ? { automatic_tax: { enabled: true }, billing_address_collection: "required" as const } : {}),
        ...(named ? { name_collection: { individual: { enabled: true } } } : {}),
        ...(ship ? { shipping_address_collection: { allowed_countries: ["US" as const] } } : {}),
        ...(shipping_options.length ? { shipping_options } : {}),
        ui_mode: "elements",
        mode: sub ? "subscription" : "payment",
        // A 100% code means nothing to pay: don't ask for a card.
        ...(sub ? { payment_method_collection: "if_required" as const } : {}),
        allow_promotion_codes: true,
        line_items,
        ...(sub ? {} : { customer_creation: "always" as const }),
        return_url: back,
        metadata: { store_id: store.id, donated: donated.join(",").slice(0, 480), ...(stockTake ? { stock: stockTake } : {}), ...(membership.length && !rec ? { member_once: membership[0].id } : {}) },
        // The membership and any monthly gift are remembered on the subscription, so she can see her gifters.
        ...(sub ? { subscription_data: { metadata: { membership: memberId, ...(gave ? { gift: String(gift) } : {}), ...(rec ? {} : { once: "1" }) } } } : {}),
      },
      { stripeAccount: store.stripe_account_id! },
    )
    let session
    try { session = await open(!!store.collect_tax) } catch (e) {
      console.error("[store checkout] retrying more simply", e)
      // If her Stripe isn't set up for tax yet, or doesn't take names here, checkout still opens.
      try { session = await open(!!store.collect_tax, false) } catch (e2) {
        if (!store.collect_tax) throw e2
        session = await open(false, false)
      }
    }
    return { ok: true, clientSecret: session.client_secret!, account: store.stripe_account_id, tax: !!session.automatic_tax?.enabled, ship }
  } catch (e) {
    console.error("[store checkout]", e)
    return { ok: false, error: "Checkout couldn't open. Try again in a moment." }
  }
}

// Members' area sign-in: an email with a link that signs them in. Sent only to people who've bought here.
export async function sendMemberLink(slug: string, _prev: unknown, form: FormData): Promise<{ sent: boolean; error?: string }> {
  const email = String(form.get("email") ?? "").trim().toLowerCase()
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return { sent: false, error: "Enter a valid email address." }
  const store = await storeBySlug(slug)
  if (!store) return { sent: false, error: "This store isn't available." }
  try {
    const owned = await ownedBy(store, email)
    const hasFree = (await storeProducts(store.id)).some((p) => p.access === "free")
    if (hasFree && !owned.member && !owned.productIds.size) await seenMember(store.id, email)
    const account = await storeMember(store.id, email)
    if (owned.member || owned.productIds.size || hasFree || account) {
      const t = signToken({ s: store.slug, e: email, x: Date.now() + 30 * 60 * 1000 })
      const link = `${await origin()}/store/${store.slug}/members/enter?t=${encodeURIComponent(t)}`
      await sendEmail({
        to: email,
        subject: `Your sign-in link for ${store.name}`,
        html: `<p>Here's your link to the members' area of ${store.name}. It works for 30 minutes.</p><p><a href="${link}">Sign in to ${store.name}</a></p>`,
        text: `Here's your link to the members' area of ${store.name}. It works for 30 minutes.\n\n${link}`,
        fromName: store.name,
        ...(store.contact_email ? { replyTo: store.contact_email } : {}),
      })
    }
  } catch (e) {
    console.error("[store sign-in]", e)
  }
  // Same answer either way, so the form never reveals who has bought here.
  return { sent: true }
}

// A payment problem the buyer can't fix themselves (a setup error, not a declined card): the full detail
// goes to the Marvberry team so it gets fixed, and the buyer only sees a plain message.
export async function reportCheckoutError(slug: string, detail: string): Promise<void> {
  const store = await storeBySlug(slug).catch(() => null)
  const d = String(detail ?? "").slice(0, 600)
  console.error("[checkout problem]", slug, d)
  if (!store || !d) return
  const safe = d.replace(/[<>&]/g, (c) => ({ "<": "&lt;", ">": "&gt;", "&": "&amp;" })[c]!)
  await sendEmail({
    to: "team@marvberry.com",
    subject: `Checkout problem at ${store.name}`,
    html: `<p>A buyer at <strong>${store.name}</strong> couldn't pay because of a setup problem. They weren't charged.</p><p>What Stripe said:</p><p><code>${safe}</code></p>`,
    text: `A buyer at ${store.name} couldn't pay because of a setup problem. They weren't charged.\n\nWhat Stripe said:\n${d}`,
  }).catch(() => null)
}
