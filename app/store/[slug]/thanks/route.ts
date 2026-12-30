// After paying: confirm the order with the seller's Stripe, sign the buyer in, email their downloads once,
// and take them to the members' area where everything they bought is waiting.
import { NextResponse } from "next/server"
import { stripe } from "@/lib/stripe"
import { sendEmail } from "@/lib/email"
import { storeBySlug, storeProducts, signToken, memberCookie, storeMember } from "@/lib/store"
import { createAdminClient } from "@/lib/supabase/admin"
import { countSale } from "@/lib/stock"

const esc = (x: string) => x.replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]!)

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
    // What she shipped comes off her stock, once.
    await countSale(store, cs).catch((e) => console.error("[stock]", e))
    const members = `${url.origin}/store/${slug}/members`
    // The name they typed at checkout becomes their name in the members' area, unless they've set one already.
    const typed = (cs.customer_details?.name ?? "").trim().slice(0, 80)
    if (typed) {
      const mine = await storeMember(store.id, email).catch(() => null)
      if (!mine?.name) await createAdminClient().from("store_members").upsert({ store_id: store.id, email, name: typed }, { onConflict: "store_id,email" }).then(() => null, () => null)
    }
    if (cs.metadata?.told !== "1") {
      await s.checkout.sessions.update(id, { metadata: { ...cs.metadata, told: "1" } }, acct)
      const items = await s.checkout.sessions.listLineItems(id, { limit: 100 }, acct)
      const products = await storeProducts(store.id, true)
      // Every line on the receipt, including donations, sale prices and monthly gifts (those don't carry a saved price).
      const rows = items.data.map((li) => {
        const p = products.find((x) => x.stripe_price_id === li.price?.id) ?? products.find((x) => x.title === li.description)
        const monthly = !!li.price?.recurring
        return { title: li.description || p?.title || "Item", amount: li.amount_total, monthly, kind: p?.kind, id: p?.id, image: p?.image_url ?? null, file: !!p?.file_path && p.kind === "digital" && p.stock == null && !(p.variants?.length) }
      })
      const member = rows.some((r) => r.kind === "membership" || r.monthly)
      const t = signToken({ s: slug, e: email, x: Date.now() + 7 * 86400000 })
      const enter = `${url.origin}/store/${slug}/members/enter?t=${encodeURIComponent(t)}`
      const first = (cs.customer_details?.name ?? "").split(" ")[0]
      const money = (c: number) => `$${(c / 100).toFixed(2)}`
      // Each download gets its own card in the email, with its cover and a button that signs them straight in to it.
      const files = rows.filter((r) => r.file && r.id)
      const getIt = (pid: string) => `${url.origin}/store/${slug}/members/enter?t=${encodeURIComponent(signToken({ s: slug, e: email, x: Date.now() + 7 * 86400000, to: `lib:${pid}` }))}`
      const fileCards = files.map((r) => `<table style="width:100%;max-width:440px;border-collapse:collapse;margin:0 0 12px;background:#F6F4F0;border-radius:14px"><tr>${r.image ? `<td style="padding:14px;width:64px"><img src="${esc(r.image)}" alt="" width="56" style="display:block;width:56px;border-radius:4px"></td>` : ""}<td style="padding:14px"><b>${esc(r.title)}</b><br><span style="color:#888;font-size:13px">Ready for you</span></td><td style="padding:14px;text-align:right"><a href="${getIt(r.id!)}" style="display:inline-block;background:#1F1E1C;color:#fff;padding:9px 16px;border-radius:999px;text-decoration:none;font-size:13px">Get it</a></td></tr></table>`).join("")
      const table = `<table style="width:100%;max-width:440px;border-collapse:collapse;margin:18px 0">${rows.map((r) => `<tr><td style="padding:8px 0;border-bottom:1px solid #eee">${esc(r.title)}${r.monthly ? ` <span style="color:#888">monthly</span>` : ""}</td><td style="padding:8px 0;border-bottom:1px solid #eee;text-align:right">${money(r.amount)}</td></tr>`).join("")}<tr><td style="padding:10px 0"><b>Total</b></td><td style="padding:10px 0;text-align:right"><b>${money(cs.amount_total ?? 0)}</b></td></tr></table>`
      await sendEmail({
        to: email,
        subject: `Thank you for your order from ${store.name}`,
        html: `<p>${first ? `Hi ${esc(first)},` : "Hi,"}</p><p>${store.emails?.thanks ? esc(store.emails.thanks).replace(/\n/g, "<br>") : "Thank you for your order. Here&rsquo;s your receipt."}</p>${table}${fileCards ? `<p style="margin:22px 0 10px"><b>Your download${files.length > 1 ? "s" : ""}</b></p>${fileCards}` : ""}<p>${member ? "Your membership and anything you downloaded are" : "Everything you bought is"} waiting in the members&rsquo; area.</p><p><a href="${enter}" style="display:inline-block;background:#1F1E1C;color:#fff;padding:11px 22px;border-radius:999px;text-decoration:none">Open the members&rsquo; area</a></p><p style="color:#888;font-size:13px">Next time, sign in at ${members} with this email address.${member ? " You can cancel your membership any time from the members' area." : ""}</p>`,
        text: `${store.emails?.thanks ?? "Thank you for your order. Here's your receipt."}\n\n${rows.map((r) => `${r.title}${r.monthly ? " (monthly)" : ""}  ${money(r.amount)}`).join("\n")}\nTotal  ${money(cs.amount_total ?? 0)}${files.map((r) => `\n\n${r.title}: ${getIt(r.id!)}`).join("")}\n\nOpen the members' area: ${enter}\n\nNext time, sign in at ${members} with this email address.`,
        fromName: store.name,
        ...(store.contact_email || store.owner_email ? { replyTo: (store.contact_email || store.owner_email)! } : {}),
      })
      // New members also get the community's welcome email, in her words.
      if (rows.some((r) => r.kind === "membership")) {
        try {
          const { sendCommunityEmail } = await import("@/lib/community-mail")
          await sendCommunityEmail(store, "welcome", email, { first }, { url: enter, label: "Step inside" })
        } catch (e) { console.error("[community welcome]", e) }
      }
      // Members who add a little extra each month get her thank-you note.
      if (rows.some((r) => r.title === "Monthly gift")) {
        try {
          const { sendCommunityEmail } = await import("@/lib/community-mail")
          await sendCommunityEmail(store, "gifter", email, { first }, { url: enter, label: "Step inside" })
        } catch (e) { console.error("[gifter thanks]", e) }
      }
      const owner = store.contact_email || store.owner_email
      if (owner) {
        await sendEmail({
          to: owner,
          subject: `New order · ${money(cs.amount_total ?? 0)} · ${rows.map((r) => r.title).join(", ")}`,
          html: `<p>${esc(cs.customer_details?.name ?? email)} (${esc(email)}) just bought:</p>${table}<p>It&rsquo;s been delivered to them automatically. You&rsquo;ll see it on your Today page.</p>`,
          text: `${cs.customer_details?.name ?? email} (${email}) just bought: ${rows.map((r) => r.title).join(", ")}. Total: ${money(cs.amount_total ?? 0)}`,
          fromName: "Marvberry Shop",
        })
      }
    }
    const res = NextResponse.redirect(`${url.origin}/store/${slug}/order?session_id=${encodeURIComponent(id)}`, 303)
    res.cookies.set(memberCookie(slug), signToken({ s: slug, e: email, x: Date.now() + 30 * 86400000 }), { httpOnly: true, secure: true, sameSite: "lax", path: "/", maxAge: 30 * 86400 })
    return res
  } catch (e) {
    console.error("[store thanks]", e)
    return NextResponse.redirect(new URL(`/store/${slug}/members`, req.url), 303)
  }
}
