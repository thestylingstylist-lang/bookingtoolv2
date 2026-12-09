import "server-only"
import type Stripe from "stripe"
import { createAdminClient } from "@/lib/supabase/admin"
import { sendEmail } from "@/lib/email"
import { suiteMonthlyPrice, PURCHASES, type Purchase } from "@/lib/stripe"

// After a one-time purchase (prepaid year or Atelier) is paid: open their access, and for the
// prepaid year set up the renewal a year from now (an invoice they pay, by card or otherwise).
// Safe to run twice: the payment is marked once it's done.
export async function fulfil(s: Stripe, pi: Stripe.PaymentIntent): Promise<void> {
  const kind = pi.metadata?.purchase as Purchase | undefined
  const agentId = pi.metadata?.agent_id
  if (!kind || !agentId || pi.status !== "succeeded" || pi.metadata?.fulfilled === "1") return
  const admin = createAdminClient()
  await s.paymentIntents.update(pi.id, { metadata: { fulfilled: "1" } })
  if (kind === "year" && pi.customer) {
    await s.subscriptions.create({
      customer: String(pi.customer),
      items: [{ price: await suiteMonthlyPrice(s) }],
      billing_cycle_anchor: Math.floor(Date.now() / 1000) + 365 * 86400,
      proration_behavior: "none",
      collection_method: "send_invoice",
      days_until_due: 7,
      metadata: { agent_id: agentId, purchase: "year" },
    })
  }
  await admin.from("agents").update({ subscription_status: "active" }).eq("id", agentId)
  await tellTeam(agentId, kind, pi.amount)
}

export async function tellTeam(agentId: string, kind: Purchase, cents: number) {
  const { data: a } = await createAdminClient().from("agents").select("full_name, business_name").eq("id", agentId).maybeSingle()
  const who = a?.full_name || a?.business_name || "An agent"
  const what = `${PURCHASES[kind].item} (${PURCHASES[kind].detail})`
  try {
    await sendEmail({
      to: "team@marvberry.com",
      subject: `Paid: ${PURCHASES[kind].item} for ${who}`,
      html: `<p><strong>${who}</strong> just bought ${what} for $${(cents / 100).toLocaleString("en-US")}. Their Client Advisor call is booked next.</p><p><a href="https://www.marvberry.com/admin/onboarding">Open onboarding</a></p>`,
      text: `${who} just bought ${what} for $${(cents / 100).toLocaleString("en-US")}.\n\nhttps://www.marvberry.com/admin/onboarding`,
      fromName: "Marvberry",
    })
  } catch {}
}
