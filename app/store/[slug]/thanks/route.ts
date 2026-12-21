// After paying: confirm the order with the seller's Stripe, sign the buyer in, email their downloads once,
// and take them to the members' area where everything they bought is waiting.
import { NextResponse } from "next/server"
import { stripe } from "@/lib/stripe"
import { sendEmail } from "@/lib/email"
import { storeBySlug, storeProducts, signToken, memberCookie } from "@/lib/store"

export async function GET(req: Request, { params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params
  const url = new URL(req.url)
  const store = await storeBySlug(slug)
  const id = url.searchParams.get("session_id")
  if (!store?.stripe_account_id || !id) return NextResponse.redirect(new URL(`/store/${slug}`, req.url), 303)
  const acct = { stripeAccount: store.stripe_account_id }
  try {
    const s = stripe()
    const cs = await s.checkout.sessions.retrieve(id, {}, acct)
    const email = cs.customer_details?.email?.toLowerCase()
    if (cs.status !== "complete" || !email) return NextResponse.redirect(new URL(`/store/${slug}`, req.url), 303)
    const members = `${url.origin}/store/${slug}/members`
    if (cs.metadata?.told !== "1") {
      await s.checkout.sessions.update(id, { metadata: { ...cs.metadata, told: "1" } }, acct)
      const items = await s.checkout.sessions.listLineItems(id, { limit: 100 }, acct)
      const products = await storeProducts(store.id, true)
      const bought = items.data.map((li) => products.find((p) => p.stripe_price_id === li.price?.id)).filter(Boolean)
      const lines = bought.map((p) => `<li>${p!.title}${p!.kind === "membership" ? " (membership)" : ""}</li>`).join("")
      const t = signToken({ s: slug, e: email, x: Date.now() + 7 * 86400000 })
      const enter = `${url.origin}/store/${slug}/members/enter?t=${encodeURIComponent(t)}`
      await sendEmail({
        to: email,
        subject: `Thank you for your order from ${store.name}`,
        html: `<p>Thank you for your order.</p><ul>${lines}</ul><p>Your downloads${bought.some((p) => p!.kind === "membership") ? " and your membership" : ""} are waiting in the members&rsquo; area.</p><p><a href="${enter}">Open the members&rsquo; area</a></p><p>Next time, sign in at ${members} with this email address.</p>`,
        text: `Thank you for your order.\n\n${bought.map((p) => `- ${p!.title}`).join("\n")}\n\nOpen the members' area: ${enter}\n\nNext time, sign in at ${members} with this email address.`,
        fromName: store.name,
        ...(store.contact_email ? { replyTo: store.contact_email } : {}),
      })
      if (store.contact_email) {
        await sendEmail({
          to: store.contact_email,
          subject: `New order: ${bought.map((p) => p!.title).join(", ")}`,
          html: `<p>${cs.customer_details?.name ?? email} (${email}) just bought:</p><ul>${lines}</ul><p>Total: $${((cs.amount_total ?? 0) / 100).toFixed(2)}</p>`,
          text: `${cs.customer_details?.name ?? email} (${email}) just bought: ${bought.map((p) => p!.title).join(", ")}. Total: $${((cs.amount_total ?? 0) / 100).toFixed(2)}`,
          fromName: "Marvberry",
        })
      }
    }
    const res = NextResponse.redirect(`${members}?welcome=1`, 303)
    res.cookies.set(memberCookie(slug), signToken({ s: slug, e: email, x: Date.now() + 30 * 86400000 }), { httpOnly: true, secure: true, sameSite: "lax", path: "/", maxAge: 30 * 86400 })
    return res
  } catch (e) {
    console.error("[store thanks]", e)
    return NextResponse.redirect(new URL(`/store/${slug}/members`, req.url), 303)
  }
}
