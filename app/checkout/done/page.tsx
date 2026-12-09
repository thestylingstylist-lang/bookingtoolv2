// After paying on marvberry.com/checkout: their account is open; next, the Client Advisor call.
import type { Metadata } from "next"
import { createClient } from "@/lib/supabase/server"
import { createAdminClient } from "@/lib/supabase/admin"
import { stripe, PURCHASES, type Purchase } from "@/lib/stripe"
import { fulfil, tellTeam } from "@/lib/purchase"
import { MVR_CSS } from "../../resources/styles"
import { CHECKOUT_CSS } from "../styles"

export const metadata: Metadata = { title: { absolute: "Welcome to Marvberry" }, robots: { index: false } }
export const dynamic = "force-dynamic"

export default async function Done({ searchParams }: { searchParams: Promise<{ purchase?: string; payment_intent?: string }> }) {
  const sp = await searchParams
  const purchase = (sp.purchase && sp.purchase in PURCHASES ? sp.purchase : "monthly") as Purchase
  let state: "paid" | "processing" | "failed" = "failed"
  try {
    const supabase = await createClient()
    const { data: { user } } = await supabase.auth.getUser()
    const s = stripe()
    if (user && sp.payment_intent) {
      const pi = await s.paymentIntents.retrieve(sp.payment_intent)
      const admin = createAdminClient()
      const { data: a } = await admin.from("agents").select("stripe_customer_id, subscription_status").eq("id", user.id).maybeSingle()
      if (a?.stripe_customer_id && pi.customer === a.stripe_customer_id) {
        if (pi.status === "succeeded") {
          state = "paid"
          if (purchase === "monthly") {
            if (a.subscription_status !== "active") {
              await admin.from("agents").update({ subscription_status: "active" }).eq("id", user.id)
              await tellTeam(user.id, "monthly", pi.amount)
            }
          } else await fulfil(s, pi)
        } else if (pi.status === "processing") state = "processing"
      }
    }
  } catch (e) {
    console.error("[checkout/done]", e)
  }

  return (
    <div className="mvr co">
      <header className="bar"><a className="bwm" href="/" aria-label="Marvberry" /></header>
      <main className="done">
        {state === "paid" && (
          <>
            <p className="lab">Welcome to Marvberry</p>
            <h1>Your {PURCHASES[purchase].item} is yours.</h1>
            <p className="sub">Your account is open. Next, one call with your Client Advisor, and your suite is ready, with your brokerage, your agreements and your name on it.</p>
            <a className="btn" href="/chat?welcome=1">Book your Client Advisor call</a>
          </>
        )}
        {state === "processing" && (
          <>
            <p className="lab">Almost there</p>
            <h1>Your payment is on its way.</h1>
            <p className="sub">We&rsquo;ll email you as soon as it clears. In the meantime, book your call with your Client Advisor.</p>
            <a className="btn" href="/chat?welcome=1">Book your Client Advisor call</a>
          </>
        )}
        {state === "failed" && (
          <>
            <p className="lab">Checkout</p>
            <h1>Your payment didn&rsquo;t go through.</h1>
            <p className="sub">Nothing was charged. Try again with another card, or choose another way to pay.</p>
            <a className="btn" href={`/checkout?plan=${purchase}`}>Back to checkout</a>
          </>
        )}
      </main>
      <style>{MVR_CSS}</style>
      <style>{CHECKOUT_CSS}</style>
    </div>
  )
}
