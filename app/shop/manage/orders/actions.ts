"use server"

import { revalidatePath } from "next/cache"
import { redirect } from "next/navigation"
import { stripe } from "@/lib/stripe"
import { sendEmail } from "@/lib/email"
import { storeProducts, usd } from "@/lib/store"
import { ownerStore } from "../owner"

const esc = (s: string) => s.replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]!)

// A manual order: something she sold herself. Either it's already paid (cash, Zelle at an event) and we send a receipt,
// or Stripe emails them a link to pay.
export async function createManualOrder(form: FormData) {
  const store = await ownerStore()
  if (!store.stripe_account_id) redirect("/shop/manage/orders?v=drafts&e=stripe")
  const acct = { stripeAccount: store.stripe_account_id }
  const name = String(form.get("name") ?? "").trim().slice(0, 80)
  const email = String(form.get("email") ?? "").trim().toLowerCase()
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) redirect("/shop/manage/orders?v=drafts&e=email")
  const products = await storeProducts(store.id, true)
  const lines: { description: string; amount: number }[] = []
  const ids = form.getAll("line_product").map(String), names = form.getAll("line_name").map(String), qtys = form.getAll("line_qty").map(String), prices = form.getAll("line_price").map(String)
  ids.forEach((id, i) => {
    const qty = Math.min(99, Math.max(1, parseInt(qtys[i]) || 1))
    const p = products.find((x) => x.id === id)
    const each = p ? (p.sale_cents && p.sale_cents < p.price_cents ? p.sale_cents : p.price_cents) : id === "custom" ? Math.round((parseFloat(prices[i]) || 0) * 100) : 0
    const title = p ? p.title : (names[i] ?? "").trim().slice(0, 80)
    if (title && each >= 50) lines.push({ description: qty > 1 ? `${title} × ${qty}` : title, amount: each * qty })
  })
  if (!lines.length) redirect("/shop/manage/orders?v=drafts&e=items")
  const paid = form.get("paid") === "yes"
  const s = stripe()
  const A = (p: string) => {
    const g = (k: string) => String(form.get(`${p}_${k}`) ?? "").trim().slice(0, 100)
    return g("line1") ? { line1: g("line1"), line2: g("line2") || undefined, city: g("city"), state: g("state"), postal_code: g("zip"), country: "US" } : undefined
  }
  const ship = A("ship"), bill = form.get("same_billing") ? ship : A("bill")
  const phone = String(form.get("phone") ?? "").trim().slice(0, 30) || undefined
  const found = (await s.customers.list({ email, limit: 1 }, acct)).data[0]
  const details = { name: name || undefined, phone, address: bill, ...(ship ? { shipping: { name: name || email, address: ship, phone } } : {}) }
  const customer = found ? await s.customers.update(found.id, details, acct) : await s.customers.create({ email, ...details }, acct)
  const invoice = await s.invoices.create({ customer: customer.id, collection_method: "send_invoice", days_until_due: 7, metadata: { source: "manual" }, auto_advance: false }, acct)
  for (const l of lines) await s.invoiceItems.create({ customer: customer.id, invoice: invoice.id, amount: l.amount, currency: "usd", description: l.description }, acct)
  await s.invoices.finalizeInvoice(invoice.id!, {}, acct)
  const total = lines.reduce((a, l) => a + l.amount, 0)
  if (paid) {
    await s.invoices.pay(invoice.id!, { paid_out_of_band: true }, acct)
    const rows = lines.map((l) => `<tr><td style="padding:6px 0">${esc(l.description)}</td><td style="padding:6px 0;text-align:right">${usd(l.amount)}</td></tr>`).join("")
    await sendEmail({
      to: email,
      subject: `Your receipt from ${store.name}`,
      html: `<p>Hi${name ? ` ${esc(name.split(" ")[0])}` : ""},</p><p>${store.emails?.manual ? esc(store.emails.manual).replace(/\n/g, "<br>") : `Thank you. Here's your receipt from ${esc(store.name)}.`}</p><table style="width:100%;max-width:420px;border-collapse:collapse">${rows}<tr><td style="padding:10px 0;border-top:1px solid #ddd"><b>Total paid</b></td><td style="padding:10px 0;border-top:1px solid #ddd;text-align:right"><b>${usd(total)}</b></td></tr></table><p>${new Date().toLocaleDateString("en-US", { month: "long", day: "numeric", year: "numeric" })}</p>`,
      text: `Thank you. Here's your receipt from ${store.name}.\n\n${lines.map((l) => `${l.description}  ${usd(l.amount)}`).join("\n")}\nTotal paid  ${usd(total)}`,
      fromName: store.name,
      replyTo: store.contact_email || store.owner_email || undefined,
    })
  } else {
    await s.invoices.sendInvoice(invoice.id!, {}, acct)
  }
  revalidatePath("/shop/manage/orders")
  redirect(`/shop/manage/orders?v=drafts&ok=${paid ? "receipt" : "link"}`)
}

// Refund an order in full. A membership is also stopped so they aren't charged again.
export async function refundOrder(sessionId: string) {
  const store = await ownerStore()
  if (!store.stripe_account_id) return
  const acct = { stripeAccount: store.stripe_account_id }
  const s = stripe()
  try {
    const cs = await s.checkout.sessions.retrieve(sessionId, {}, acct)
    let pi = typeof cs.payment_intent === "string" ? cs.payment_intent : cs.payment_intent?.id
    if (!pi && cs.invoice) {
      const inv = typeof cs.invoice === "string" ? cs.invoice : cs.invoice.id!
      const pays = await s.invoicePayments.list({ invoice: inv, limit: 1 }, acct)
      const p = pays.data[0]?.payment?.payment_intent
      pi = typeof p === "string" ? p : p?.id
    }
    if (pi) await s.refunds.create({ payment_intent: pi, metadata: { order: sessionId } }, acct)
    const to = cs.customer_details?.email
    if (to && pi) {
      const amt = usd(cs.amount_total ?? 0)
      await sendEmail({
        to,
        subject: `Your refund from ${store.name}`,
        html: `<p>Hi${cs.customer_details?.name ? ` ${esc(cs.customer_details.name.split(" ")[0])}` : ""},</p><p>We&rsquo;ve refunded ${amt} to your card. It usually shows up in 5 to 10 days, depending on your bank.${cs.subscription ? " Your membership has been stopped, so you won't be charged again." : ""}</p><p>${store.emails?.refund ? esc(store.emails.refund).replace(/\n/g, "<br>") : "If you have any questions, just reply to this email."}</p><p>${esc(store.name)}</p>`,
        text: `We've refunded ${amt} to your card. It usually shows up in 5 to 10 days.${cs.subscription ? " Your membership has been stopped, so you won't be charged again." : ""}\n\n${store.name}`,
        fromName: store.name,
        replyTo: store.contact_email || store.owner_email || undefined,
      })
    }
    if (cs.subscription) await s.subscriptions.cancel(typeof cs.subscription === "string" ? cs.subscription : cs.subscription.id, {}, acct)
  } catch (e) {
    console.error("[refund]", e)
    redirect("/shop/manage/orders?e=refund")
  }
  revalidatePath("/shop/manage/orders")
  redirect("/shop/manage/orders?ok=refunded")
}

// Her own words for the emails customers get. Blank goes back to our wording.
export async function saveEmails(form: FormData) {
  const store = await ownerStore()
  const t = (k: string) => String(form.get(k) ?? "").replace(/\r/g, "").trim().slice(0, 800)
  const emails = { thanks: t("thanks"), refund: t("refund"), manual: t("manual"), shipped: t("shipped") }
  const { createAdminClient } = await import("@/lib/supabase/admin")
  const returns_policy = String(form.get("returns") ?? "").replace(/\r/g, "").trim().slice(0, 6000) || null
  const db = createAdminClient()
  const { error } = await db.from("stores").update({ emails, returns_policy }).eq("id", store.id)
  if (error) await db.from("stores").update({ emails }).eq("id", store.id)
  revalidatePath("/shop/manage/emails")
  redirect("/shop/manage/emails?ok=1")
}

// She mailed it: mark it shipped and let them know it's on its way.
export async function markShipped(sessionId: string, form: FormData) {
  const store = await ownerStore()
  if (!store.stripe_account_id) return
  const acct = { stripeAccount: store.stripe_account_id }
  const s = stripe()
  const tracking = String(form.get("tracking") ?? "").trim().slice(0, 80)
  const cs = await s.checkout.sessions.retrieve(sessionId, {}, acct)
  if (cs.payment_status === "unpaid") redirect("/shop/manage/orders?e=unpaid")
  await s.checkout.sessions.update(sessionId, { metadata: { ...cs.metadata, shipped: new Date().toISOString().slice(0, 10), tracking } }, acct)
  await tellShipped(store, cs, tracking)
  revalidatePath("/shop/manage/orders")
  redirect("/shop/manage/orders?ok=shipped")
}

// The "on its way" email, in her words.
async function tellShipped(store: Awaited<ReturnType<typeof ownerStore>>, cs: { customer_details?: { email?: string | null; name?: string | null } | null }, tracking: string) {
  const to = cs.customer_details?.email
  if (to) {
    await sendEmail({
      to,
      subject: `Your order from ${store.name} is on its way`,
      html: `<p>Hi${cs.customer_details?.name ? ` ${esc(cs.customer_details.name.split(" ")[0])}` : ""},</p><p>Good news: your order is on its way.${tracking ? ` Your tracking number is <b>${esc(tracking)}</b>.` : ""}</p><p>${store.emails?.shipped ? esc(store.emails.shipped).replace(/\n/g, "<br>") : "Thank you again. If anything isn't right when it arrives, just reply to this email."}</p><p>${esc(store.name)}</p>`,
      text: `Your order is on its way.${tracking ? ` Tracking: ${tracking}.` : ""}\n\n${store.emails?.shipped ?? "If anything isn't right when it arrives, just reply to this email."}\n\n${store.name}`,
      fromName: store.name,
      replyTo: store.contact_email || store.owner_email || undefined,
    })
  }
}

// Buy a shipping label. Marvberry buys it from the carrier and charges her card on file the same amount plus 50¢
// (which covers the card fee), right away. If the label can't be made, the charge is refunded straight back.
export async function buyLabel(sessionId: string, form: FormData) {
  const store = await ownerStore()
  if (!store.stripe_account_id) redirect("/shop/manage/orders")
  const back = (q: string) => redirect(`/shop/manage/orders/label/${encodeURIComponent(sessionId)}?${q}`)
  const s = stripe()
  const acct = { stripeAccount: store.stripe_account_id }
  const cs = await s.checkout.sessions.retrieve(sessionId, {}, acct)
  if (cs.payment_status === "unpaid") back("e=unpaid")
  if (cs.metadata?.label_url) back("e=done")
  const { rateCents, purchaseLabel } = await import("@/lib/shipping")
  const rate = await rateCents(String(form.get("rate") ?? ""))
  if (!rate) back("e=rate")
  const amount = rate!.cents + 50
  // Her Marvberry customer and the card she pays her plan with.
  const email = (store.owner_email ?? "").toLowerCase()
  const customer = (await s.customers.list({ email, limit: 20 })).data.find((c) => c.metadata?.store_id === store.id)
  const pm = customer?.invoice_settings?.default_payment_method
  if (!customer || !pm) back("e=card")
  let piId = ""
  try {
    const pi = await s.paymentIntents.create({ amount, currency: "usd", customer: customer!.id, payment_method: typeof pm === "string" ? pm : pm!.id, off_session: true, confirm: true, description: `Shipping label · ${rate!.label}`, metadata: { store_id: store.id, order: sessionId, kind: "shipping_label" } })
    if (pi.status !== "succeeded") throw new Error(pi.status)
    piId = pi.id
  } catch (e) {
    console.error("[label charge]", e)
    back("e=charge")
  }
  const label = await purchaseLabel(String(form.get("rate")))
  if (!label) {
    await s.refunds.create({ payment_intent: piId }).catch((e) => console.error("[label refund]", e))
    back("e=label")
  }
  await s.checkout.sessions.update(sessionId, { metadata: { ...cs.metadata, label_url: label!.label.slice(0, 480), tracking: label!.tracking, carrier: rate!.label.slice(0, 60), shipped: new Date().toISOString().slice(0, 10) } }, acct)
  await tellShipped(store, cs, label!.tracking)
  revalidatePath("/shop/manage/orders")
  back("ok=1")
}
