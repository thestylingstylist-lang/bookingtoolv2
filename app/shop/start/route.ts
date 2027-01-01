// Right after paying on marvberry.com: check the payment really went through, make the store,
// sign them in and open the welcome questions. Coming back here again reopens the same store.
import { NextResponse } from "next/server"
import type Stripe from "stripe"
import { stripe } from "@/lib/stripe"
import { createAdminClient } from "@/lib/supabase/admin"
import { freeSlug } from "@/lib/my-stores"
import { ownerCookie } from "@/lib/owner-2fa"
import { sendEmail } from "@/lib/email"
import { sendWelcome } from "@/lib/welcome-email"

const DAY = 86400

export async function GET(req: Request) {
  const url = new URL(req.url)
  const back = (q: string) => NextResponse.redirect(new URL(`/?checkout=${q}#pricing`, req.url), 303)
  const subId = url.searchParams.get("s") ?? ""
  const piId = url.searchParams.get("payment_intent") ?? ""
  const secret = url.searchParams.get("payment_intent_client_secret") ?? ""
  if (!/^sub_\w+$/.test(subId) || !/^pi_\w+$/.test(piId) || !secret) return back("again")
  try {
    const s = stripe()
    const pi = await s.paymentIntents.retrieve(piId)
    // Only the person who paid has this secret, and only for a day.
    if (pi.client_secret !== secret || Date.now() / 1000 - pi.created > DAY) return back("again")
    if (pi.status !== "succeeded" && pi.status !== "processing") return back("again")
    const sub = await s.subscriptions.retrieve(subId, { expand: ["customer"] })
    const customer = sub.customer as Stripe.Customer
    if (sub.metadata?.product !== "marvberry_shop" || !customer?.id || customer.id !== (typeof pi.customer === "string" ? pi.customer : pi.customer?.id)) return back("again")
    const email = (customer.email ?? "").trim().toLowerCase()
    if (!email) return back("again")

    const db = createAdminClient()
    let storeId = sub.metadata.store_id ?? ""
    if (!storeId) {
      const business = (sub.metadata.business || customer.metadata?.business || customer.name || "My business").trim().slice(0, 80)
      const page = { onboard: "1", owner_name: (customer.name ?? "").slice(0, 80), plan: sub.metadata.plan ?? "jumpstart" }
      const { data, error } = await db.from("stores").insert({ name: business, slug: await freeSlug(business), owner_email: email, page }).select("id").single()
      if (error || !data) { console.error("[shop start]", error); return back("again") }
      storeId = data.id as string
      // Tie the plan to this store, so Settings › Plan finds it.
      await s.subscriptions.update(sub.id, { metadata: { store_id: storeId, kind: "shop_owner" } })
      if (!customer.metadata?.store_id) await s.customers.update(customer.id, { metadata: { store_id: storeId, kind: "shop_owner" } })
      const who = `${customer.name ?? "Someone"} (${business})`
      const plan = `${sub.metadata.plan ?? "jumpstart"}, ${sub.metadata.billing ?? "monthly"}`
      await sendEmail({
        to: "team@marvberry.com",
        subject: `New Marvberry store: ${business}`,
        html: `<p><strong>${who.replace(/[<>&]/g, "")}</strong> just paid and opened their store.</p><p>Plan: ${plan.replace(/[<>&]/g, "")}<br/>Email: ${email.replace(/[<>&]/g, "")}</p><p>They're answering the welcome questions now.</p>`,
        text: `${who} just paid and opened their store.\nPlan: ${plan}\nEmail: ${email}\nThey're answering the welcome questions now.`,
        fromName: "Marvberry",
      }).catch(() => false)
      await sendWelcome(email, customer.name ?? "")
    }
    const res = NextResponse.redirect(new URL("/shop/welcome", req.url), 303)
    res.cookies.set(...ownerCookie(storeId, email))
    return res
  } catch (e) {
    console.error("[shop start]", e)
    return back("again")
  }
}
