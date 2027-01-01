import { NextResponse } from "next/server"
import type Stripe from "stripe"
import { stripe, CLOSER_PRICE_ID, PAID_STATUSES } from "@/lib/stripe"
import { createAdminClient } from "@/lib/supabase/admin"
import { netAfterFees } from "@/lib/partners"
import { sendEmail } from "@/lib/email"
import { fulfil } from "@/lib/purchase"

// Stripe tells us when someone pays, changes plan, or cancels.
export async function POST(req: Request) {
  const secret = process.env.STRIPE_WEBHOOK_SECRET
  const sig = req.headers.get("stripe-signature")
  if (!secret || !sig) return NextResponse.json({ error: "not configured" }, { status: 400 })

  let event: Stripe.Event
  try {
    event = stripe().webhooks.constructEvent(await req.text(), sig, secret)
  } catch {
    return NextResponse.json({ error: "bad signature" }, { status: 400 })
  }

  const admin = createAdminClient()

  if (event.type === "checkout.session.completed") {
    const s = event.data.object as Stripe.Checkout.Session
    if (s.mode === "payment" && s.metadata?.kind === "setup") {
      // Done-for-you setup: a one-time payment. Save the customer, and tell the team to start.
      if (s.client_reference_id) {
        await admin.from("agents").update({ stripe_customer_id: s.customer as string }).eq("id", s.client_reference_id)
        const { data: a } = await admin.from("agents").select("full_name, business_name").eq("id", s.client_reference_id).maybeSingle()
        const who = a?.full_name || a?.business_name || "An agent"
        try {
          await sendEmail({
            to: "team@marvberry.com",
            subject: `Paid: done-for-you setup for ${who}`,
            html: `<p><strong>${who}</strong> just paid for the done-for-you setup ($${((s.amount_total ?? 0) / 100).toFixed(0)}). Their 7 days start with the kickoff call they book next.</p><p><a href="https://www.marvberry.com/admin/onboarding">Open onboarding</a></p>`,
            text: `${who} just paid for the done-for-you setup. Their 7 days start with the kickoff call they book next.\n\nhttps://www.marvberry.com/admin/onboarding`,
            fromName: "Marvberry",
          })
        } catch {}
      }
    } else if (s.client_reference_id) {
      await admin
        .from("agents")
        .update({ stripe_customer_id: s.customer as string, subscription_status: "active" })
        .eq("id", s.client_reference_id)
    }
  }

  if (
    event.type === "customer.subscription.created" ||
    event.type === "customer.subscription.updated" ||
    event.type === "customer.subscription.deleted"
  ) {
    const sub = event.data.object as Stripe.Subscription
    await admin
      .from("agents")
      .update({ subscription_status: sub.status })
      .eq("stripe_customer_id", sub.customer as string)

    // Tell the team the moment someone cancels, changes their mind, or their plan ends, store owners and agents alike.
    try {
      const prevAttrs = (event.data as { previous_attributes?: Record<string, unknown> }).previous_attributes ?? {}
      const cancelling = !!(sub.cancel_at_period_end || sub.cancel_at)
      const changed = "cancel_at_period_end" in prevAttrs || "cancel_at" in prevAttrs
      const was = !!(("cancel_at_period_end" in prevAttrs ? prevAttrs.cancel_at_period_end : sub.cancel_at_period_end) || ("cancel_at" in prevAttrs ? prevAttrs.cancel_at : sub.cancel_at))
      const what = event.type === "customer.subscription.deleted" ? "ended" : event.type === "customer.subscription.updated" && changed && cancelling && !was ? "cancelled" : event.type === "customer.subscription.updated" && changed && !cancelling && was ? "stayed" : ""
      if (what) {
        let who = "", kind = ""
        if (sub.metadata?.store_id) {
          const { data: st } = await admin.from("stores").select("name, owner_email").eq("id", sub.metadata.store_id).maybeSingle()
          who = `${st?.name ?? "A store"}${st?.owner_email ? ` (${st.owner_email})` : ""}`; kind = "Marvberry Shop"
        } else {
          const { data: ag } = await admin.from("agents").select("full_name, business_name").eq("stripe_customer_id", sub.customer as string).maybeSingle()
          if (ag) { who = ag.full_name || ag.business_name || "An agent"; kind = "Agent plan" }
        }
        if (who) {
          const endTs = sub.cancel_at ?? (sub.items.data[0] as unknown as { current_period_end?: number })?.current_period_end
          const end = endTs ? new Date(endTs * 1000).toLocaleDateString("en-US", { month: "long", day: "numeric", year: "numeric" }) : ""
          const line = what === "cancelled" ? `${who} cancelled their ${kind} plan.${end ? ` It stays on until ${end}.` : ""}` : what === "stayed" ? `${who} changed their mind and is keeping their ${kind} plan.` : `${who}'s ${kind} plan has ended.`
          const esc = (t: string) => t.replace(/[<>&]/g, (c) => ({ "<": "&lt;", ">": "&gt;", "&": "&amp;" })[c]!)
          await sendEmail({ to: "team@marvberry.com", subject: what === "cancelled" ? `Cancelled: ${who}` : what === "stayed" ? `Staying: ${who}` : `Plan ended: ${who}`, html: `<p>${esc(line)}</p>`, text: line }).catch(() => false)
        }
      }
    } catch (e) { console.error("[cancel notice]", e) }

    // Closer plan: the assistant comes with it. Turn it on while they're on
    // Closer, and off when they leave Closer (moving to Agent, or cancelling).
    const onCloser = sub.items.data.some((i) => i.price.id === CLOSER_PRICE_ID)
    const prev = (event.data as { previous_attributes?: { items?: { data?: { price?: { id?: string } }[] } } }).previous_attributes
    const wasCloser = !!prev?.items?.data?.some((i) => i.price?.id === CLOSER_PRICE_ID)
    const { data: who } = await admin.from("agents").select("id").eq("stripe_customer_id", sub.customer as string).maybeSingle()
    if (who?.id) {
      const active = PAID_STATUSES.includes(sub.status) && event.type !== "customer.subscription.deleted"
      if (onCloser && active) await admin.from("assistant_plans").upsert({ agent_id: who.id })
      else if (onCloser || wasCloser) await admin.from("assistant_plans").delete().eq("agent_id", who.id)
    }
  }

  // Partner program: every payment from a referred agent earns their partner a commission on what
  // Marvberry receives after Stripe fees, for the first 12 payments. Cancelled agents stop paying, so it stops. One commission per invoice, even if Stripe sends the event twice.
  // Checkout on marvberry.com: a prepaid year or the Atelier, paid in full or with a payment plan.
  if (event.type === "payment_intent.succeeded") {
    const pi = event.data.object as Stripe.PaymentIntent
    if (pi.metadata?.purchase) await fulfil(stripe(), pi)
  }

  // Marvberry Shop: a friend who stays two paid months earns the owner who invited them a free month.
  if (event.type === "invoice.paid") {
    const inv = event.data.object as Stripe.Invoice
    try {
      if ((inv.amount_paid ?? 0) > 0) {
        const raw = inv as unknown as { subscription?: string | { id: string }; parent?: { subscription_details?: { subscription?: string | { id: string } } } }
        const subRef = raw.parent?.subscription_details?.subscription ?? raw.subscription
        const subId = typeof subRef === "string" ? subRef : subRef?.id
        if (subId) {
          const sub = await stripe().subscriptions.retrieve(subId)
          if (sub.metadata?.product === "marvberry_shop" && sub.metadata?.ref) {
            const paidCount = (await stripe().invoices.list({ subscription: subId, status: "paid", limit: 5 })).data.filter((v) => (v.amount_paid ?? 0) > 0).length
            if (paidCount >= 2) {
              const { creditReferrer } = await import("@/lib/referral")
              await creditReferrer(sub.metadata.ref, subId, sub.metadata.business || inv.customer_name || "")
            }
          }
        }
      }
    } catch (e) { console.error("[shop referral]", e) }
  }

  if (event.type === "invoice.paid") {
    const inv = event.data.object as Stripe.Invoice
    const paid = inv.amount_paid ?? 0
    if (inv.id && paid > 0 && inv.customer) {
      const { data: agent } = await admin
        .from("agents")
        .select("id, referred_by")
        .eq("stripe_customer_id", String(inv.customer))
        .maybeSingle()
      if (agent?.referred_by) {
        const { data: partner } = await admin
          .from("partners")
          .select("id, commission_pct, commission_months, status")
          .eq("id", agent.referred_by)
          .maybeSingle()
        if (partner && partner.status === "active") {
          const { count } = await admin
            .from("partner_commissions")
            .select("id", { count: "exact", head: true })
            .eq("agent_id", agent.id)
          if ((count ?? 0) < partner.commission_months) {
            await admin.from("partner_commissions").upsert(
              {
                partner_id: partner.id,
                agent_id: agent.id,
                stripe_invoice_id: inv.id,
                amount_cents: paid,
                commission_cents: Math.round((netAfterFees(paid) * partner.commission_pct) / 100),
              },
              { onConflict: "stripe_invoice_id", ignoreDuplicates: true },
            )
          }
        }
      }
    }
  }

  // A refunded payment takes back the commission on it, if it hasn't been paid out yet.
  if (event.type === "charge.refunded") {
    const ch = event.data.object as Stripe.Charge
    if (ch.customer && ch.amount_refunded > 0) {
      const { data: agent } = await admin.from("agents").select("id, referred_by").eq("stripe_customer_id", String(ch.customer)).maybeSingle()
      if (agent?.referred_by) {
        const { data: c } = await admin
          .from("partner_commissions")
          .select("id")
          .eq("agent_id", agent.id)
          .eq("amount_cents", ch.amount)
          .is("paid_at", null)
          .order("created_at", { ascending: false })
          .limit(1)
          .maybeSingle()
        if (c?.id) await admin.from("partner_commissions").delete().eq("id", c.id)
      }
    }
  }

  return NextResponse.json({ received: true })
}
