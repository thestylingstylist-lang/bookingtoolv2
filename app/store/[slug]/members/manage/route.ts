// Manage membership: the seller's own Stripe page for changing the card or cancelling.
import { NextResponse } from "next/server"
import { cookies } from "next/headers"
import { stripe } from "@/lib/stripe"
import { storeBySlug, readToken, memberCookie, ownedBy } from "@/lib/store"

export async function GET(req: Request, { params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params
  const back = new URL(`/store/${slug}/members`, req.url)
  const store = await storeBySlug(slug)
  const me = readToken<{ s: string; e: string; x: number }>((await cookies()).get(memberCookie(slug))?.value)
  if (!store?.stripe_account_id || !me || me.s !== slug) return NextResponse.redirect(back, 303)
  try {
    const acct = { stripeAccount: store.stripe_account_id }
    const s = stripe()
    const owned = await ownedBy(store, me.e)
    if (!owned.customerIds[0]) return NextResponse.redirect(back, 303)
    const configs = await s.billingPortal.configurations.list({ limit: 1, active: true }, acct)
    const configuration =
      configs.data[0]?.id ??
      (
        await s.billingPortal.configurations.create(
          { features: { subscription_cancel: { enabled: true }, payment_method_update: { enabled: true }, invoice_history: { enabled: true } } },
          acct,
        )
      ).id
    const portal = await s.billingPortal.sessions.create({ customer: owned.customerIds[0], return_url: back.toString(), configuration }, acct)
    return NextResponse.redirect(portal.url, 303)
  } catch (e) {
    console.error("[store manage]", e)
    return NextResponse.redirect(back, 303)
  }
}
