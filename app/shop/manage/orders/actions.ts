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
  for (const id of form.getAll("product")) {
    const p = products.find((x) => x.id === id)
    if (p && p.price_cents > 0) lines.push({ description: p.title, amount: p.price_cents })
  }
  const extra = String(form.get("item") ?? "").trim().slice(0, 80)
  const extraAmt = Math.round((parseFloat(String(form.get("amount") ?? "")) || 0) * 100)
  if (extra && extraAmt >= 50) lines.push({ description: extra, amount: extraAmt })
  if (!lines.length) redirect("/shop/manage/orders?v=drafts&e=items")
  const paid = form.get("paid") === "yes"
  const s = stripe()
  const customer = (await s.customers.list({ email, limit: 1 }, acct)).data[0] ?? (await s.customers.create({ email, name: name || undefined }, acct))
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
      html: `<p>Hi${name ? ` ${esc(name.split(" ")[0])}` : ""},</p><p>Thank you. Here's your receipt from ${esc(store.name)}.</p><table style="width:100%;max-width:420px;border-collapse:collapse">${rows}<tr><td style="padding:10px 0;border-top:1px solid #ddd"><b>Total paid</b></td><td style="padding:10px 0;border-top:1px solid #ddd;text-align:right"><b>${usd(total)}</b></td></tr></table><p>${new Date().toLocaleDateString("en-US", { month: "long", day: "numeric", year: "numeric" })}</p>`,
      text: `Thank you. Here's your receipt from ${store.name}.\n\n${lines.map((l) => `${l.description}  ${usd(l.amount)}`).join("\n")}\nTotal paid  ${usd(total)}`,
      fromName: store.name,
      replyTo: store.owner_email ?? undefined,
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
    if (cs.subscription) await s.subscriptions.cancel(typeof cs.subscription === "string" ? cs.subscription : cs.subscription.id, {}, acct)
  } catch (e) {
    console.error("[refund]", e)
    redirect("/shop/manage/orders?e=refund")
  }
  revalidatePath("/shop/manage/orders")
  redirect("/shop/manage/orders?ok=refunded")
}
