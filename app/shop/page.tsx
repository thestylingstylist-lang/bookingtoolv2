// Marvberry Shop: a page of its own. Only the logo, no way off the page. One offer: $9.99 a month.
import type { Metadata } from "next"
import "@fontsource/cormorant-garamond/400.css"
import "@fontsource/cormorant-garamond/400-italic.css"
import "@fontsource/cutive-mono/400.css"
import { stripe } from "@/lib/stripe"
import { sendEmail } from "@/lib/email"
import JoinDrawer from "./join-drawer"
import { storeBySlug } from "@/lib/store"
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

const TOOLS: [string, string, string][] = [
  ["Shopify", "Your store", "$39/mo"],
  ["Gumroad", "Digital downloads", "10% + 50¢ a sale"],
  ["Circle", "Your community", "$89/mo"],
  ["Calendly", "Booking", "$12/mo"],
  ["Mailchimp", "Emails to your people", "$13/mo"],
]
const CHIPS = ["Store", "Digital products", "Memberships", "Community", "Live events", "Booking", "Emails to members", "Your own checkout"]

export default async function Shop({ searchParams }: { searchParams: Promise<{ welcome?: string; payment_intent?: string; ref?: string }> }) {
  const sp = await searchParams
  const done = sp.welcome === "1" && (await paid(sp.payment_intent))
  // Invited by an owner: the page becomes her invitation and a New Year's wait list.
  const refSlug = /^[a-z0-9-]{1,80}$/.test(sp.ref ?? "") ? sp.ref! : ""
  const inviter = refSlug ? await storeBySlug(refSlug).catch(() => null) : null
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
        ) : inviter ? (
          <>
            <section className="hero">
              <p className="lab">An invitation from {inviter.name}</p>
              <h1>{inviter.name} saved you a spot. <em>Welcome.</em></h1>
              <p className="sub">{inviter.name} runs their store, community and booking on Marvberry, and thought of you. Their invitation gives you an early spot at $9.99 a month. Spots open in the new year and they&rsquo;re limited, so it&rsquo;s first come, first served.</p>
            </section>
            <section className="four">
              {PILLARS.map(([t, d]) => (
                <div key={t}>
                  <h2>{t}</h2>
                  <p>{d}</p>
                </div>
              ))}
            </section>
            <section className="vs">
              <div className="vs-old">
                <p className="lab">Juggling separate tools</p>
                {TOOLS.map(([who, what, cost]) => (
                  <div className="vs-row" key={who}><span className="vs-who">{who}</span><span className="vs-what">{what}</span><span className="vs-cost">{cost}</span></div>
                ))}
                <p className="vs-sum">About <b>$153</b> a month, <span>plus fees on every sale</span></p>
              </div>
              <div className="vs-new">
                <span className="bwm vs-mark" role="img" aria-label="Marvberry" />
                <h2>Everything in one place.</h2>
                <div className="vs-chips">{CHIPS.map((c) => <span key={c}>{c}</span>)}</div>
                <div className="vs-plan">
                  <p className="lab">New Year&rsquo;s price</p>
                  <p className="vs-amt">$9.99<span>/month</span></p>
                  <p className="vs-fine">No Marvberry fee on your sales</p>
                  <a href="#join" className="vs-go">Hold my spot</a>
                </div>
                <p className="vs-save">That&rsquo;s about <b>$1,700 a year</b> back in your pocket.</p>
              </div>
            </section>
            <p className="vs-note">Prices are each tool&rsquo;s starter plan, month to month, as of December 2026 (Circle&rsquo;s is billed yearly), and may change.</p>
            <section className="join" id="join">
              <div className="price">
                <p className="lab">New Year&rsquo;s price</p>
                <p className="amt">$9.99<span>/month</span></p>
                <p className="note">Held for you by {inviter.name}.</p>
              </div>
              <div className="join-cta"><p>Save your card to secure your spot, or just leave your email. Nothing is charged today.</p><button className="btn buy" data-join>Hold my spot</button></div>
              <JoinDrawer stripeKey={process.env.NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY ?? ""} refSlug={refSlug} inviter={inviter.name} />
            </section>
          </>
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

            <section className="vs">
              <div className="vs-old">
                <p className="lab">Juggling separate tools</p>
                {TOOLS.map(([who, what, cost]) => (
                  <div className="vs-row" key={who}><span className="vs-who">{who}</span><span className="vs-what">{what}</span><span className="vs-cost">{cost}</span></div>
                ))}
                <p className="vs-sum">About <b>$153</b> a month, <span>plus fees on every sale</span></p>
              </div>
              <div className="vs-new">
                <span className="bwm vs-mark" role="img" aria-label="Marvberry" />
                <h2>Everything in one place.</h2>
                <div className="vs-chips">{CHIPS.map((c) => <span key={c}>{c}</span>)}</div>
                <div className="vs-plan">
                  <p className="lab">New Year&rsquo;s price</p>
                  <p className="vs-amt">$9.99<span>/month</span></p>
                  <p className="vs-fine">No Marvberry fee on your sales</p>
                  <a href="#join" className="vs-go">Hold my spot</a>
                </div>
                <p className="vs-save">That&rsquo;s about <b>$1,700 a year</b> back in your pocket.</p>
              </div>
            </section>
            <p className="vs-note">Prices are each tool&rsquo;s starter plan, month to month, as of December 2026 (Circle&rsquo;s is billed yearly), and may change.</p>
            <section className="join" id="join">
              <div className="price">
                <p className="lab">New Year&rsquo;s price</p>
                <p className="amt">$9.99<span>/month</span></p>
                <p className="note">Spots open in the new year, first come, first served.</p>
              </div>
              {/* Until the templates are ready, everyone joins the wait list: nobody is charged until their spot opens. */}
              <div className="join-cta"><p>Save your card to secure your spot, or just leave your email. Nothing is charged today.</p><button className="btn buy" data-join>Hold my spot</button></div>
              <JoinDrawer stripeKey={process.env.NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY ?? ""} refSlug="" inviter="" />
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
.shop .join{margin:80px auto 0;display:grid;grid-template-columns:1fr;gap:24px;max-width:560px}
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
.shop .vs{margin-top:80px;display:grid;grid-template-columns:1fr 1fr;gap:28px;align-items:stretch}
.shop .vs-old{background:#fff;border:1px solid var(--hair);padding:40px 40px 34px;display:flex;flex-direction:column}
.shop .vs-row{display:grid;grid-template-columns:104px 1fr auto;gap:14px;align-items:baseline;padding:20px 0;border-bottom:1px solid var(--hair)}
.shop .vs-old .lab{margin-bottom:8px}
.shop .vs-row:last-of-type{margin-bottom:34px}
.shop .vs-who{font:400 22px var(--serif);color:var(--soft)}
.shop .vs-what{font:400 14px var(--mono);color:var(--ink)}
.shop .vs-cost{font:400 15px var(--mono);color:#8E3B46;text-align:right;white-space:nowrap}
.shop .vs-sum{margin:auto 0 0;padding-top:22px;border-top:1px solid var(--ink);font:400 14px var(--mono);color:var(--soft)}
.shop .vs-sum b{font:400 46px var(--serif);color:#8E3B46;margin:0 4px;vertical-align:-6px}
.shop .vs-new{background:var(--char) url(/home/charcoal-grain.png) repeat;background-size:512px;color:var(--cream);padding:40px;display:flex;flex-direction:column}
.shop .vs-mark{width:120px;-webkit-mask-position:left center;mask-position:left center}
.shop .vs-new h2{margin:22px 0 0;font:400 clamp(40px,4vw,56px)/1.02 var(--serif);color:var(--cream)}
.shop .vs-chips{margin-top:26px;display:flex;flex-wrap:wrap;gap:10px}
.shop .vs-chips span{border:1px solid rgba(244,238,227,.28);padding:9px 16px;font:400 13px var(--mono);letter-spacing:.02em}
.shop .vs-plan{margin-top:auto;padding-top:34px;display:grid;grid-template-columns:1fr;gap:6px}
.shop .vs-plan .lab{grid-column:1/-1;color:var(--gold)}
.shop .vs-amt{margin:0;font:400 58px/1 var(--serif);white-space:nowrap}
.shop .vs-amt span{font:400 15px var(--mono);opacity:.7;margin-left:6px}
.shop .vs-fine{grid-column:1;margin:6px 0 0;font:400 13px var(--mono);opacity:.7}
.shop .vs-go{margin-top:18px;justify-self:start;background:var(--cream);color:var(--ink);padding:16px 26px;font:400 13px var(--mono);letter-spacing:.14em;text-transform:uppercase;text-decoration:none}
.shop .vs-save{margin:26px 0 0;padding-top:20px;border-top:1px solid rgba(244,238,227,.18);font:400 italic 22px/1.35 var(--serif)}
.shop .vs-save b{font-weight:400;color:var(--gold)}
.shop .vs-note{margin:14px 0 0;text-align:center;font:400 12px var(--mono);color:var(--soft)}
@media(max-width:860px){.shop .vs{grid-template-columns:1fr}.shop .vs-go{justify-self:stretch;text-align:center}.shop .vs-row{grid-template-columns:96px 1fr}.shop .vs-cost{grid-column:2;text-align:left;margin-top:-8px}.shop .vs-old,.shop .vs-new{padding:28px 22px}}
.shop .wl-safe{display:flex;gap:8px;align-items:flex-start;margin:2px 0 0;font:400 12.5px/1.6 var(--mono);color:var(--soft)}
.shop .wl-safe svg{flex:none;margin-top:3px}
.shop .join-cta{display:grid;gap:16px;text-align:center}
.shop .join-cta p{margin:0;font:400 15px/1.65 var(--mono);color:var(--soft)}
.shop .wl-choice{display:grid;gap:10px;margin-top:6px}
.shop .wl-choice label{display:flex;gap:12px;align-items:flex-start;border:1px solid rgba(31,28,24,.14);background:#fff;padding:14px 16px;cursor:pointer}
.shop .wl-choice label.on{border-color:var(--ink)}
.shop .wl-choice input{margin-top:5px;width:16px;height:16px;flex:none;accent-color:#1F1C18}
.shop .wl-choice b{display:block;font:400 20px/1.2 var(--serif);color:var(--ink)}
.shop .wl-choice small{display:block;margin-top:4px;font:400 13px/1.55 var(--mono);color:var(--soft)}
.shop .wl-done h2{margin:6px 0 0;font:400 40px/1.1 var(--serif)}
.shop .wl-done p{font:400 15px/1.65 var(--mono);color:var(--soft);margin:12px 0 0}
.shop .thanks h1,.shop .thanks .sub{margin-left:auto;margin-right:auto}
@media(max-width:900px){
  .shop .four{grid-template-columns:1fr 1fr}
  .shop .four div:nth-child(2){border-right:0}
  .shop .join{grid-template-columns:1fr;gap:28px}
}
@media(max-width:560px){.shop .four{grid-template-columns:1fr}.shop .four div{border-right:0;border-bottom:1px solid var(--hair)}}
`
