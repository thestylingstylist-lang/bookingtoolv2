// Marvberry Shop: a page of its own. Only the logo, no way off the page. One offer: $9.99 a month.
import type { Metadata } from "next"
import "@fontsource/cormorant-garamond/400.css"
import "@fontsource/cormorant-garamond/400-italic.css"
import "@fontsource/cutive-mono/400.css"
import { stripe } from "@/lib/stripe"
import { sendEmail } from "@/lib/email"
import ShopForm from "./shop-form"
import { MVR_CSS } from "../resources/styles"

export const metadata: Metadata = {
  title: { absolute: "Marvberry Shop" },
  description: "Your products, your digital downloads, your services and your community, in one place, under your own brand.",
  alternates: { canonical: "/shop" },
}
export const dynamic = "force-dynamic"

const PILLARS = [
  ["Products", "Sell what you make, with a shop that looks like your brand."],
  ["Digital products", "Guides, downloads and courses, delivered the moment they buy."],
  ["Services", "Sessions, coaching and bookings, paid for up front."],
  ["Community", "A private space where your people gather around what you do."],
]

async function paid(pi?: string): Promise<boolean> {
  if (!pi) return false
  try {
    const p = await stripe().paymentIntents.retrieve(pi, { expand: ["customer"] })
    if (p.status !== "succeeded" && p.status !== "processing") return false
    if (p.metadata?.told !== "1") {
      await stripe().paymentIntents.update(pi, { metadata: { told: "1" } })
      const c = p.customer as { name?: string; email?: string; metadata?: { business?: string } } | null
      const who = `${c?.name ?? "Someone"}${c?.metadata?.business ? ` (${c.metadata.business})` : ""}`
      try {
        await sendEmail({
          to: "team@marvberry.com",
          subject: `New Marvberry Shop: ${who}`,
          html: `<p><strong>${who}</strong> just started Marvberry Shop at $9.99 a month.</p><p>Email: ${c?.email ?? ""}</p><p>Reach out to set up their shop.</p>`,
          text: `${who} just started Marvberry Shop at $9.99 a month.\nEmail: ${c?.email ?? ""}\nReach out to set up their shop.`,
          fromName: "Marvberry",
        })
      } catch {}
    }
    return true
  } catch {
    return false
  }
}

export default async function Shop({ searchParams }: { searchParams: Promise<{ welcome?: string; payment_intent?: string; ref?: string }> }) {
  const sp = await searchParams
  const done = sp.welcome === "1" && (await paid(sp.payment_intent))
  return (
    <div className="mvr shop">
      <header className="bar"><span className="bwm" role="img" aria-label="Marvberry" /></header>
      <main>
        {done ? (
          <section className="thanks">
            <p className="lab">Welcome to Marvberry</p>
            <h1>Your shop is on its way.</h1>
            <p className="sub">We&rsquo;ll email you within one business day to set it up with you.</p>
          </section>
        ) : (
          <>
            <section className="hero">
              <p className="lab">Marvberry Shop</p>
              <h1>Your shop, your services and your community. <em>In one place.</em></h1>
              <p className="sub">Right now it&rsquo;s a store over here, a group over there and a booking link somewhere else. And a shop that looks the way you want usually means paying someone to build it. Marvberry brings it all together under your own brand, and we set it up with you.</p>
            </section>

            <section className="four">
              {PILLARS.map(([t, d]) => (
                <div key={t}>
                  <h2>{t}</h2>
                  <p>{d}</p>
                </div>
              ))}
            </section>

            <section className="join" id="join">
              <div className="price">
                <p className="lab">Everything in one place</p>
                <p className="amt">$9.99<span>/month</span></p>
                <p className="note">We help you get your shop up.</p>
              </div>
              <ShopForm stripeKey={process.env.NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY ?? ""} refSlug={/^[a-z0-9-]{1,80}$/.test(sp.ref ?? "") ? sp.ref! : ""} />
            </section>
          </>
        )}
      </main>
      <style>{MVR_CSS}</style>
      <style>{SHOP_CSS}</style>
    </div>
  )
}

const SHOP_CSS = String.raw`
.shop main{max-width:1080px}
.shop .hero{text-align:center}
.shop .hero h1,.shop .hero .sub{margin-left:auto;margin-right:auto}
.shop .hero h1{max-width:15em}
.shop .hero h1 em{font-style:italic}
.shop .hero .sub{max-width:36em;font-size:16px}
.shop .four{margin-top:72px;display:grid;grid-template-columns:repeat(4,1fr);gap:0;border-top:1px solid var(--gold)}
.shop .four div{padding:26px 22px 8px;border-right:1px solid var(--hair)}
.shop .four div:last-child{border-right:0}
.shop .four h2{margin:0;font:400 26px/1.15 var(--serif)}
.shop .four p{margin:10px 0 0;font:400 14px/1.65 var(--mono);color:var(--soft)}
.shop .join{margin-top:80px;display:grid;grid-template-columns:1fr 1.2fr;gap:48px;align-items:start}
.shop .price{background:var(--char) url(/home/charcoal-grain.png) repeat;background-size:512px;color:var(--cream);padding:40px 34px}
.shop .price .lab{color:var(--gold)}
.shop .amt{margin:18px 0 0;font:400 72px/1 var(--serif)}
.shop .amt span{font:400 15px var(--mono);opacity:.7;margin-left:6px}
.shop .note{margin:18px 0 0;font:400 italic 22px/1.35 var(--serif)}
.shop .sf{display:grid;gap:12px}
.shop label.f{display:grid;gap:6px;font:400 12px var(--mono);letter-spacing:.06em;color:var(--soft)}
.shop label.f input{height:50px;border:1px solid rgba(31,28,24,.18);background:#fff;padding:0 14px;font:400 16px var(--mono);color:var(--ink);border-radius:0}
.shop .pay{background:#fff;border:1px solid rgba(31,28,24,.14);padding:18px;margin-top:6px}
.shop .buy{width:100%;height:58px;margin-top:10px;font-size:14px;letter-spacing:.14em;text-transform:uppercase}
.shop .thanks{text-align:center;padding:60px 0}
.shop .thanks h1,.shop .thanks .sub{margin-left:auto;margin-right:auto}
@media(max-width:900px){
  .shop .four{grid-template-columns:1fr 1fr}
  .shop .four div:nth-child(2){border-right:0}
  .shop .join{grid-template-columns:1fr;gap:28px}
}
@media(max-width:560px){.shop .four{grid-template-columns:1fr}.shop .four div{border-right:0;border-bottom:1px solid var(--hair)}}
`
