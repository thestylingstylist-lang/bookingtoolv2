// One page per product (Booking, Coaching, Community, Shop): what it does for you, how, and what makes Marvberry different.
import type { Metadata } from "next"
import { notFound } from "next/navigation"
import "@fontsource/cormorant-garamond/400.css"
import "@fontsource/cormorant-garamond/400-italic.css"
import "@fontsource/jost/300.css"
import "@fontsource/jost/400.css"
import { CSS } from "../../home-v5/home-v5"
import SiteNav from "../../home-v5/site-nav"
import { PRODUCTS } from "../../home-v5/products"

const START = "/shop"
export const dynamicParams = false
export function generateStaticParams() { return PRODUCTS.map((p) => ({ slug: p.slug })) }

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params
  const p = PRODUCTS.find((x) => x.slug === slug)
  if (!p) return {}
  return { title: { absolute: `${p.name} | Marvberry` }, description: p.sub, alternates: { canonical: `/product/${p.slug}` } }
}

export default async function ProductPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params
  const p = PRODUCTS.find((x) => x.slug === slug)
  if (!p) notFound()
  const others = PRODUCTS.filter((x) => x.slug !== p.slug)
  return (
    <div className="h5">
      <style>{CSS + PCSS}</style>
      <SiteNav start={START} />

      <section className="pp-hero">
        <p className="h5-kick">{p.name}</p>
        <h1>{p.h1}<br /><em>{p.em}</em></h1>
        <p className="h5-sub">{p.sub}</p>
        <div className="h5-ctas">
          <a href={START} className="h5-btn h5-btn-lg">Hold my spot</a>
          <a href="/#price" className="h5-ghost">See pricing</a>
        </div>
      </section>
      {p.hero && <div className="pp-shot"><img src={p.hero} alt="A Marvberry store on a computer and a phone" width={3200} height={1900} /></div>}

      {p.blocks.map((b, i) => b.img ? (
        <section key={b.h} className={"h5-sec h5-split" + (i % 2 ? " h5-flip" : "")}>
          <div className="h5-copy">
            <h2>{b.h}</h2>
            <p className="h5-lead">{b.p}</p>
            <ul className="pp-ticks">{b.bullets.map((t) => <li key={t}>{t}</li>)}</ul>
          </div>
          <div className={"h5-pic" + (b.phone ? " h5-pic-phone" : "")}><img src={b.img} alt={b.alt ?? ""} loading="lazy" /></div>
        </section>
      ) : null)}

      <section className="h5-sec">
        <div className="pp-cards">
          {p.blocks.filter((b) => !b.img).map((b) => (
            <div key={b.h} className="pp-card">
              <h3>{b.h}</h3>
              <p>{b.p}</p>
              <ul className="pp-ticks">{b.bullets.map((t) => <li key={t}>{t}</li>)}</ul>
            </div>
          ))}
        </div>
      </section>

      <section className="pp-diff">
        <p className="h5-kick">The difference</p>
        <h2>{p.diff[0]} <em>{p.diff[1].split(". ")[0]}.</em></h2>
        <p>{p.diff[1].split(". ").slice(1).join(". ")}</p>
      </section>

      <section className="h5-sec">
        <div className="h5-head"><p className="h5-kick">Works together</p><h2>One place for <em>everything you sell.</em></h2></div>
        <div className="pp-others">
          {others.map((o) => (
            <a key={o.slug} href={`/product/${o.slug}`} className="pp-other"><b>{o.name}</b><span>{o.line}</span><i aria-hidden>&rarr;</i></a>
          ))}
        </div>
      </section>

      <section className="h5-sec h5-faq">
        <div className="h5-head"><p className="h5-kick">Questions</p><h2>About {p.name.toLowerCase()}</h2></div>
        <div className="h5-qs">
          {p.faq.map(([q, a]) => (
            <details key={q} className="h5-q"><summary>{q}<span aria-hidden>+</span></summary><p>{a}</p></details>
          ))}
        </div>
      </section>

      <section className="h5-last">
        <h2>Build a business, <em>not just a website.</em></h2>
        <p>20 spots at $9.99, and we build your store with you.</p>
        <a href={START} className="h5-btn h5-btn-lg h5-btn-light">Hold my spot</a>
      </section>

      <footer className="h5-foot">
        <img src="/marvberry-wordmark.png" alt="Marvberry" />
        <nav aria-label="Footer">{PRODUCTS.map((x) => <a key={x.slug} href={`/product/${x.slug}`}>{x.name}</a>)}<a href="/terms">Terms</a><a href="/privacy">Privacy</a></nav>
        <p>&copy; 2026 Marvberry</p>
      </footer>
    </div>
  )
}

const PCSS = `
.pp-hero{text-align:center;padding:clamp(72px,9vw,130px) clamp(20px,4vw,64px) clamp(40px,5vw,72px);max-width:1100px;margin:0 auto}
.pp-hero h1{font-size:clamp(48px,7vw,104px);line-height:1.02;margin:18px 0 24px}
.pp-hero .h5-sub{max-width:660px;margin:0 auto}
.pp-hero .h5-ctas{justify-content:center}
.pp-shot{max-width:1240px;margin:0 auto;padding:0 clamp(20px,4vw,64px) clamp(40px,6vw,80px)}.pp-shot img{width:100%;height:auto;display:block}
.pp-ticks{list-style:none;margin:22px 0 0;padding:0;border-top:1px solid var(--line)}
.pp-ticks li{padding:12px 0 12px 26px;border-bottom:1px solid var(--line);position:relative;font-size:15.5px}
.pp-ticks li:before{content:"";position:absolute;left:3px;top:19px;width:10px;height:5px;border-left:1.5px solid var(--ink);border-bottom:1.5px solid var(--ink);transform:rotate(-45deg)}
.pp-cards{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:24px;max-width:1240px;margin:0 auto}
.pp-card{background:#fff;border:1px solid var(--line);border-radius:28px;padding:clamp(28px,3.4vw,48px)}
.pp-card h3{font-size:clamp(28px,2.6vw,36px);line-height:1.1}
.pp-card p{margin:12px 0 0;color:var(--soft)}
.pp-diff{background:var(--sand);text-align:center;padding:clamp(72px,9vw,120px) clamp(20px,4vw,64px)}
.pp-diff h2{max-width:980px;margin:16px auto 0;font-size:clamp(34px,4.4vw,60px);line-height:1.08}
.pp-diff p{max-width:620px;margin:22px auto 0;color:var(--soft);font-size:17px}
.pp-others{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:16px;max-width:1240px;margin:0 auto}
.pp-other{position:relative;display:grid;gap:6px;padding:28px;border:1px solid var(--line);border-radius:22px;background:#fff;color:var(--ink);text-decoration:none}
.pp-other b{font-family:"Cormorant Garamond",Georgia,serif;font-weight:400;font-size:30px}
.pp-other span{color:var(--soft);font-size:15px}
.pp-other i{position:absolute;right:26px;top:30px;font-style:normal}
.pp-other:hover{border-color:var(--ink)}
@media (max-width:1000px){.pp-cards,.pp-others{grid-template-columns:1fr}}
`
