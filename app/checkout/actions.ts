"use server"

import { headers } from "next/headers"
import { createClient } from "@/lib/supabase/server"
import { createAdminClient } from "@/lib/supabase/admin"
import { slugify, uniqueSlug, AGENT_DEFAULTS } from "@/lib/agent"
import { stripe, suiteMonthlyPrice, PURCHASES, PAID_STATUSES, type Purchase } from "@/lib/stripe"

const emailRe = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
const SETUP_DOCS = ["Your buyer agreement", "Your listing agreement", "Any other forms you send clients"]

export type Started = { ok: true; clientSecret: string; returnUrl: string } | { ok: false; error: string }

// Opens their account, then gets the payment ready for the card form on the page to confirm.
export async function startPurchase(form: { purchase: string; fullName: string; businessName: string; email: string; password: string }): Promise<Started> {
  const purchase = (["monthly", "year", "atelier"].includes(form.purchase) ? form.purchase : "monthly") as Purchase
  const fullName = form.fullName.trim()
  const businessName = form.businessName.trim() || fullName
  const email = form.email.trim().toLowerCase()
  const password = form.password
  if (!fullName) return { ok: false, error: "Enter your name." }
  if (!emailRe.test(email)) return { ok: false, error: "Enter a valid email address." }
  if (password.length < 8) return { ok: false, error: "Use a password of at least 8 characters." }

  const admin = createAdminClient()
  const supabase = await createClient()
  let agentId = ""

  const { data: created, error: createErr } = await admin.auth.admin.createUser({ email, password, email_confirm: true })
  if (created?.user) {
    agentId = created.user.id
    const slug = await uniqueSlug(slugify(fullName))
    const { error: rowErr } = await admin.from("agents").insert({
      id: agentId,
      business_name: businessName,
      full_name: fullName,
      slug,
      timezone: AGENT_DEFAULTS.timezone,
      weekdays: AGENT_DEFAULTS.weekdays,
      day_start: AGENT_DEFAULTS.startHour,
      day_end: AGENT_DEFAULTS.endHour,
      slot_minutes: AGENT_DEFAULTS.slotMinutes,
      days_ahead: AGENT_DEFAULTS.daysAhead,
      min_notice_hours: AGENT_DEFAULTS.minNoticeHours,
      show_contact: AGENT_DEFAULTS.showContact,
    })
    if (rowErr) {
      await admin.auth.admin.deleteUser(agentId)
      return { ok: false, error: "Your account couldn't be opened. Try again in a moment." }
    }
    try {
      await admin.from("agents").update({ rooms_opened: [] }).eq("id", agentId)
      await admin.from("onboarding").upsert({ agent_id: agentId, owner: "Alecia" }, { onConflict: "agent_id", ignoreDuplicates: true })
      await admin.from("onboarding_docs").insert(SETUP_DOCS.map((title) => ({ agent_id: agentId, title })))
    } catch {}
  } else if (!(createErr?.message ?? "").toLowerCase().includes("already")) {
    return { ok: false, error: "Your account couldn't be opened. Try again in a moment." }
  }

  // Sign them in. Someone coming back to finish a payment uses the password they chose.
  const { data: signed, error: signErr } = await supabase.auth.signInWithPassword({ email, password })
  if (signErr || !signed.user) return { ok: false, error: "There's already an account with that email. Use its password, or sign in first." }
  agentId = signed.user.id

  const { data: agent } = await admin.from("agents").select("id, full_name, stripe_customer_id, subscription_status").eq("id", agentId).maybeSingle()
  if (!agent) return { ok: false, error: "There's already an account with that email. Sign in first." }
  if (purchase !== "atelier" && PAID_STATUSES.includes(String(agent.subscription_status))) return { ok: false, error: "Your Marvberry Suite is already active. Sign in to use it." }

  const s = stripe()
  let customer = agent.stripe_customer_id as string | null
  if (!customer) {
    const c = await s.customers.create({ email, name: fullName, metadata: { agent_id: agentId } })
    customer = c.id
    await admin.from("agents").update({ stripe_customer_id: customer }).eq("id", agentId)
  }

  const h = await headers()
  const origin = `${h.get("x-forwarded-proto") ?? "https"}://${h.get("x-forwarded-host") ?? h.get("host")}`
  const returnUrl = `${origin}/checkout/done?purchase=${purchase}`

  try {
    if (purchase === "monthly") {
      const sub = await s.subscriptions.create({
        customer,
        items: [{ price: await suiteMonthlyPrice(s) }],
        payment_behavior: "default_incomplete",
        payment_settings: { save_default_payment_method: "on_subscription" },
        metadata: { agent_id: agentId, purchase },
        expand: ["latest_invoice.confirmation_secret"],
      })
      const inv = sub.latest_invoice as { confirmation_secret?: { client_secret?: string } } | null
      const secret = inv?.confirmation_secret?.client_secret
      if (!secret) return { ok: false, error: "The payment couldn't be prepared. Try again in a moment." }
      return { ok: true, clientSecret: secret, returnUrl }
    }
    const pi = await s.paymentIntents.create({
      amount: PURCHASES[purchase].cents,
      currency: "usd",
      customer,
      automatic_payment_methods: { enabled: true },
      description: `${PURCHASES[purchase].item} · ${PURCHASES[purchase].detail}`,
      metadata: { agent_id: agentId, purchase },
    })
    return { ok: true, clientSecret: pi.client_secret!, returnUrl }
  } catch (e) {
    console.error("[checkout]", e)
    return { ok: false, error: "The payment couldn't be prepared. Try again in a moment." }
  }
}
