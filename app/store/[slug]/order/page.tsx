// The thank-you after paying: the words rise in softly, the order sits beside them.
import type { Metadata } from "next"
import { cookies } from "next/headers"
import { notFound, redirect } from "next/navigation"
import "@fontsource/cormorant-garamond/400.css"
import "@fontsource/jost/400.css"
import "@fontsource/jost/500.css"
import { stripe } from "@/lib/stripe"
import { storeBySlug, storeProducts, readToken, memberCookie } from "@/lib/store"
import { CO_CSS } from "../../checkout-css"
import { ClearCart } from "./clear-cart"

export const dynamic = "force-dynamic"
export const metadata: Metadata = { title: { absolute: "Thank you" }, robots: { index: false } }

const money = (c: number) => `$${(c / 100).toFixed(2)}`

export default async function OrderPage({ params, searchParams }: { params: Promise<{ slug: string }>; searchParams: Promise<{ session_id?: string }> }) {
  const { slug } = await params
  const id = (await searchParams).session_id
  const store = await storeBySlug(slug)
  if (!store) notFound()
  const home = `/store/${slug}`
  if (!id || !store.stripe_account_id) redirect(home)
  // Only the person who paid sees their order: the session must be this store's, and match who's signed in.
  const me = readToken<{ s: string; e: string; x: number }>((await cookies()).get(memberCookie(slug))?.value)
  const acct = { stripeAccount: store.stripe_account_id }
  let cs, lines
  try {
    cs = await stripe().checkout.sessions.retrieve(id, {}, acct)
    lines = (await stripe().checkout.sessions.listLineItems(id, { limit: 100 }, acct)).data
  } catch {
    redirect(`${home}/members`)
  }
  const email = cs.customer_details?.email?.toLowerCase() ?? ""
  if (cs.status !== "complete" || cs.metadata?.store_id !== store.id || !me || me.e !== email) redirect(`${home}/members`)
  const products = await storeProducts(store.id, true)
  const rows = lines.map((li) => {
    const p = products.find((x) => x.stripe_price_id === li.price?.id) ?? products.find((x) => x.title === li.description)
    const shipped = !!p && p.kind === "digital" && (p.stock != null || (p.variants?.length ?? 0) > 0)
    return { id: p?.id ?? null, file: !!p?.file_path, shipped, title: li.description || p?.title || "Item", amount: li.amount_total, monthly: !!li.price?.recurring, image: p?.image_url ?? null, kind: p?.kind ?? (li.price?.recurring ? "gift" : "digital") }
  })
  const first = (cs.customer_details?.name ?? "").trim().split(/\s+/)[0]
  const member = rows.some((r) => r.kind === "membership")
  const files = rows.filter((r) => r.kind === "digital" && r.file && !r.shipped && r.id)
  const downloads = files.length > 0
  const number = id.slice(-8).toUpperCase()
  const ready = [downloads && "your downloads are ready", member && "your membership is open"].filter(Boolean).join(", and ")
  const when = new Date((cs.created ?? Date.now() / 1000) * 1000).toLocaleDateString("en-US", { month: "long", day: "numeric", year: "numeric" })

  return (
    <div className="co page">
      <ClearCart slug={slug} />
      <main className="main ty">
        <div className="top"><a className="mark" href={home}>{store.logo_url ? <img src={store.logo_url} alt={store.name} /> : store.name.split(/\s+/)[0]}</a></div>
        <div style={{ marginTop: "12vh", maxWidth: 640 }}>
          <span className="k rise" style={{ animationDelay: ".1s" }}>Order {number}</span>
          <h1 className="serif">
            <span className="rise" style={{ display: "block", animationDelay: ".25s" }}>Thank you{first ? `, ${first}` : ""}.</span>
            <span className="rise" style={{ display: "block", animationDelay: ".55s" }}>{member ? "Welcome in." : "It\u2019s all yours."}</span>
          </h1>
          <p className="mute rise" style={{ margin: 0, animationDelay: ".85s" }}>Your receipt is on its way to {email}.</p>
        </div>
        {downloads && (
          <div className="rise" style={{ animationDelay: "1s", marginTop: 40, display: "grid", gap: 12, maxWidth: 640 }}>
            {files.map((f) => (
              <a key={f.id} href={`${home}/library/${f.id}`} style={{ display: "flex", alignItems: "center", gap: 16, padding: 14, borderRadius: 18, background: "#fff", color: "inherit", textDecoration: "none", border: "1px solid #E7E3DC" }}>
                {f.image ? <img src={f.image} alt="" style={{ width: 56, height: 72, objectFit: "cover", borderRadius: 4 }} /> : <span style={{ width: 56, height: 72, borderRadius: 4, background: "#1F1E1C" }} />}
                <span style={{ flex: 1 }}><b style={{ display: "block", fontWeight: 500 }}>{f.title}</b><small className="mute">Ready for you</small></span>
                <span style={{ borderRadius: 999, background: "#1F1E1C", color: "#fff", padding: "10px 18px", fontSize: 13.5 }}>Get it</span>
              </a>
            ))}
          </div>
        )}
        <div className="foot rise" style={{ animationDelay: "1.1s" }}>
          <p>{ready ? `${ready[0].toUpperCase()}${ready.slice(1)}. ` : ""}Everything you bought waits for you in the members&rsquo; area, any time you sign in with this email.</p>
          <div className="acts">
            <a className="dark" href={`${home}/members`}>Open the members&rsquo; area</a>
            <a className="line-btn" href={home}>Back to the store</a>
          </div>
        </div>
      </main>
      <aside className="side">
        <h2 style={{ marginBottom: 18 }}>Order summary</h2>
        <div className="row"><span className="mute">Order</span><span>{number}</span></div>
        <div className="row"><span className="mute">Date</span><span>{when}</span></div>
        <div className="row" style={{ borderBottom: "1px solid #E1DED7", paddingBottom: 16 }}><span className="mute">Receipt to</span><span style={{ textAlign: "right", wordBreak: "break-all" }}>{email}</span></div>
        {rows.map((r, n) => (
          <div className="mi" key={n}>
            {r.image ? <img src={r.image} alt="" /> : <span className="ph" />}
            <div><b>{r.title}</b><small>{r.monthly ? "Monthly" : r.kind === "membership" ? "Membership" : r.shipped ? "Shipped to you" : r.kind === "digital" ? "Download" : ""}</small></div>
            <span>{money(r.amount)}</span>
          </div>
        ))}
        {(cs.total_details?.amount_discount ?? 0) > 0 && <div className="row" style={{ marginTop: 10 }}><span className="mute">Discount</span><span>−{money(cs.total_details!.amount_discount)}</span></div>}
        {(cs.total_details?.amount_tax ?? 0) > 0 && <div className="row"><span className="mute">Tax</span><span>{money(cs.total_details!.amount_tax)}</span></div>}
        <div className="tot"><span className="k">Paid</span><b>{money(cs.amount_total ?? 0)}</b></div>
      </aside>
      <style>{`html,body{margin:0;background:#FBFCF9}${CO_CSS}`}</style>
    </div>
  )
}
