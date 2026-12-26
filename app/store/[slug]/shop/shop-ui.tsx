"use client"

import { useState } from "react"
import type { ShopItem } from "../items"
import { useBag } from "../bag"
import { AccountPanel } from "../account-panel"

type Props = { slug: string; name: string; logo: string | null; items: ShopItem[]; gift: boolean; tax: boolean; ready: boolean; signedIn: boolean; productId?: string; fullPage?: boolean }

const kindOf = (i: ShopItem) => (i.kind === "membership" ? "Membership" : i.kind === "external" ? "Printed" : i.ship ? "Products" : "Downloads")

export default function ShopUI({ slug, name, logo, items, gift, tax, ready, signedIn, productId, fullPage = false }: Props) {
  const bag = useBag({ slug, all: items.flatMap((i) => [i, ...(i.options ?? []).map((o) => ({ ...i, id: o.id, title: `${i.title} · ${o.name}`, cents: o.cents, price: o.price, was: null, options: undefined }))]), gift, tax, ready, name, logo, fullPage })
  const [acct, setAcct] = useState(false)
  const [cat, setCat] = useState("All")
  const [menu, setMenu] = useState(false)
  const [mem, setMem] = useState(false)
  const base = `/store/${slug}`
  // Categories: her collections if she named them, otherwise by kind.
  const groupOf = (i: ShopItem) => i.collection?.trim() || kindOf(i)
  const cats = ["All", ...new Set(items.map(groupOf))]
  const shown = cat === "All" ? items : items.filter((i) => groupOf(i) === cat)
  const product = productId ? items.find((i) => i.id === productId) : null
  // A product with sizes or colours: the one she picked goes in the bag, at its own price.
  const [picked, setPicked] = useState<Record<string, string>>({})
  const optOf = (i: ShopItem) => (i.options?.length ? i.options.find((o) => o.id === picked[i.id]) ?? i.options.find((o) => !o.out) ?? i.options[0] : null)
  const asBag = (i: ShopItem): ShopItem => { const o = optOf(i); return o ? { ...i, id: o.id, title: `${i.title} · ${o.name}`, cents: o.cents, price: o.price, was: null, options: undefined } : i }
  const buy = (i: ShopItem) => (i.kind === "external" ? (i.external_url ? window.open(i.external_url, "_blank", "noopener") : null) : optOf(i)?.out || i.out ? null : bag.add(asBag(i)))
  const action = (i: ShopItem) => (i.kind === "external" ? "Buy on Amazon" : i.access === "free" ? "Get it free" : i.kind === "membership" ? "Join" : optOf(i)?.out || i.out ? "Sold out" : bag.ids.includes(asBag(i).id) ? "In your bag" : "Add to bag")
  const person = <svg width="21" height="21" viewBox="0 0 22 22" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="1.2"><circle cx="11" cy="7" r="4.5" /><path d="M2.5 21c.8-4.6 4.2-7 8.5-7s7.7 2.4 8.5 7" /></svg>

  return (
    <div className="sh">
      <header className="sh-top">
        <div className="sh-l">
          <button className="sh-ic" aria-label="Menu" aria-expanded={menu} onClick={() => setMenu(!menu)}><svg width="24" height="14" viewBox="0 0 26 16" aria-hidden="true" stroke="currentColor" strokeWidth="1.2"><path d="M0 1h26M0 8h26M0 15h26" /></svg></button>
          {menu && <div className="sh-menu" onClick={() => setMenu(false)}><a href={base}>Home</a><a href={`${base}/shop`}>Shop</a>{signedIn ? <a href={`${base}/members`}>Members</a> : <a href={`${base}/members`} onClick={(e) => { e.preventDefault(); setMem(true) }}>Members</a>}</div>}
        </div>
        <a className="sh-mark" href={base}>{logo ? <img src={logo} alt={name} /> : name.split(/\s+/)[0]}</a>
        <nav className="sh-r">
          {signedIn ? <a className="sh-ic" href={`${base}/account`} aria-label="Your account">{person}</a> : <button className="sh-ic" onClick={() => setAcct(true)} aria-label="Sign in to your account">{person}</button>}
          <button className="sh-ic" onClick={() => bag.setOpen(true)} aria-label={`Bag, ${bag.inCart.length} items`}>
            <svg width="19" height="21" viewBox="0 0 20 22" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="1.2"><path d="M2 6.5h16l-1 14.5H3Z" /><path d="M6.5 8.5V5a3.5 3.5 0 0 1 7 0v3.5" /></svg>
            {bag.inCart.length > 0 && <i>{bag.inCart.length}</i>}
          </button>
        </nav>
      </header>

      {product ? (
        <main className="sh-p">
          <div className="sh-p-ph">{product.image ? <img src={product.image} alt={product.title} /> : null}</div>
          <div className="sh-p-info">
            <a className="sh-back" href={`${base}/shop`}>&larr; All products</a>
            <span className="k">{groupOf(product)}</span>
            <h1>{product.title}</h1>
            <p className="sh-price">{optOf(product) ? optOf(product)!.price : <>{product.was && <s>{product.was}</s>}{product.price}</>}</p>
            {product.options && <div className="sh-opts" role="radiogroup" aria-label="Choose one">{product.options.map((o) => <button key={o.id} type="button" role="radio" aria-checked={optOf(product)?.id === o.id} className={(optOf(product)?.id === o.id ? "on " : "") + (o.out ? "out" : "")} onClick={() => setPicked((p) => ({ ...p, [product.id]: o.id }))}>{o.name}</button>)}</div>}
            {product.description && <p className="sh-desc">{product.description.split(/(?<=[.!?])\s/)[0]}</p>}
            <button className="sh-buy" onClick={() => buy(product)}>{action(product)}</button>
            <p className="sh-note">{product.kind === "external" ? "Printed and shipped by Amazon." : product.kind === "membership" ? (product.every === "One time" ? "One payment. Yours to keep." : `Renews ${(product.every ?? "Monthly").toLowerCase()}. Cancel anytime from your account.`) : product.ship ? "Shipped to your door." : "Yours to download the moment you pay."}</p>
          </div>
        </main>
      ) : null}
      {product && (() => {
        // The description: paragraphs tell the story; lines starting with "-" become "What's included".
        const lines = (product.description ?? "").split("\n")
        const incl = lines.filter((l) => /^\s*[-•*]\s+/.test(l)).map((l) => l.replace(/^\s*[-•*]\s+/, ""))
        const about = lines.filter((l) => !/^\s*[-•*]\s+/.test(l)).join("\n").trim()
        const more = items.filter((i) => i.id !== product.id).slice(0, 3)
        return (
          <>
            <section className="sh-det">
              <div className="sh-det-head"><h2>{product.title}</h2><button className="sh-buy" onClick={() => buy(product)}>{action(product)}</button></div>
              <div className="sh-det-body">
                <dl>
                  <div><dt>Type</dt><dd>{product.kind === "membership" ? `${product.every === "One time" ? "One-time" : product.every ?? "Monthly"} membership` : product.kind === "external" ? "Printed book" : product.ship ? "Physical product" : "Digital download"}</dd></div>
                  {product.category && <div><dt>Category</dt><dd>{product.category}</dd></div>}
                  {groupOf(product) !== kindOf(product) && <div><dt>Collection</dt><dd>{groupOf(product)}</dd></div>}
                  <div><dt>Price</dt><dd>{product.price}</dd></div>
                  <div><dt>Delivery</dt><dd>{product.kind === "external" ? "Printed and shipped by Amazon" : product.kind === "membership" ? "Instant access to the members\u2019 area" : product.ship ? "Shipped to you. Choose your shipping at checkout." : "Instant download after you pay"}</dd></div>
                  {product.kind === "membership" && <div><dt>Billing</dt><dd>{product.every === "One time" ? "One payment" : `Renews ${(product.every ?? "Monthly").toLowerCase()}. Cancel anytime.`}</dd></div>}
                </dl>
                <div className="sh-det-tx">
                  <div><span className="k">About</span><p>{about || "Details coming soon."}</p></div>
                  {incl.length > 0 && <div><span className="k">What&rsquo;s included</span><ul>{incl.map((t, n) => <li key={n}>{t}</li>)}</ul></div>}
                </div>
              </div>
            </section>
            {more.length > 0 && (
              <section className="sh-more">
                <span className="k">Explore the collection</span>
                <h2>More from {name.split(/\s+/)[0]}</h2>
                <div className="sh-more-row">
                  {more.map((i) => (
                    <a key={i.id} href={`${base}/shop/${i.id}`} className="sh-it">
                      <span className="sh-ph">{i.image ? <img src={i.image} alt="" loading="lazy" /> : null}</span>
                      <span className="sh-name">{i.title}</span>
                      <span className="sh-pr">{i.was && <s>{i.was}</s>}{i.price}</span>
                    </a>
                  ))}
                </div>
              </section>
            )}
          </>
        )
      })()}
      {product ? null : (
        <main className="sh-main">
          <aside className="sh-cats">
            <span className="k">Shop</span>
            {cats.map((c) => <button key={c} className={c === cat ? "on" : ""} onClick={() => setCat(c)}>{c}</button>)}
          </aside>
          <div className="sh-grid">
            {shown.map((i) => (
              <div className="sh-it" key={i.id}>
                <a href={`${base}/shop/${i.id}`} className="sh-ph">{i.image ? <img src={i.image} alt="" loading="lazy" /> : null}</a>
                <a href={`${base}/shop/${i.id}`} className="sh-name">{i.title}</a>
                <span className="sh-pr">{i.was && <s>{i.was}</s>}{i.price}</span>
                {i.options ? <a className="sh-add" href={`${base}/shop/${i.id}`}>Choose {i.options.length} options</a> : <button className="sh-add" onClick={() => buy(i)}>{action(i)}</button>}
              </div>
            ))}
            {shown.length === 0 && <p className="k">Nothing here yet.</p>}
          </div>
        </main>
      )}
      <footer className="sh-foot"><a href={`${base}/returns`}>Terms, returns &amp; refunds</a></footer>
      {bag.sheet}
      <AccountPanel slug={slug} open={acct} close={() => setAcct(false)} />
      <AccountPanel slug={slug} open={mem} close={() => setMem(false)} members photo={items.find((i) => i.kind === "membership")?.image ?? null} join={`${base}/join`} />
      <style>{SH_CSS}</style>
    </div>
  )
}

const SH_CSS = `
html,body{margin:0;background:#F3F2EF}
.sh{--ink:#22201D;--mute:#8B867E;min-height:100vh;background:#F3F2EF;color:var(--ink);font:400 14px/1.55 Jost,system-ui,sans-serif;-webkit-font-smoothing:antialiased}
.sh *{box-sizing:border-box}
.sh a{color:inherit;text-decoration:none}
.sh .k{font-size:10.5px;letter-spacing:.22em;text-transform:uppercase;color:var(--mute)}
.sh-top{position:sticky;top:0;z-index:20;display:grid;grid-template-columns:1fr auto 1fr;align-items:center;padding:22px clamp(20px,4vw,56px);background:rgba(243,242,239,.94);backdrop-filter:blur(8px)}
.sh-mark{font:400 20px "Cormorant Garamond",Georgia,serif;letter-spacing:.24em;text-transform:uppercase}
.sh-mark img{height:36px;width:auto;display:block}
.sh-l{position:relative;justify-self:start}
.sh-r{display:flex;align-items:center;gap:6px;justify-self:end}
.sh-menu{position:absolute;top:50px;left:0;min-width:200px;display:flex;flex-direction:column;gap:2px;padding:16px 22px;background:#F3F2EF;border:1px solid #DDDAD3}
.sh-menu a{padding:7px 0;font-size:11.5px;letter-spacing:.22em;text-transform:uppercase}
.sh-menu a:hover{color:var(--mute)}
.sh-ic{position:relative;display:grid;place-items:center;width:42px;height:42px;background:none;border:0;color:var(--ink);cursor:pointer}
.sh-ic i{position:absolute;top:4px;right:2px;min-width:16px;height:16px;border-radius:8px;background:var(--ink);color:#fff;font:500 10px/16px Jost,sans-serif;font-style:normal;text-align:center;padding:0 4px}
.sh-main{display:grid;grid-template-columns:200px minmax(0,1fr);gap:clamp(24px,4vw,64px);padding:40px clamp(20px,4vw,56px) 100px}
.sh-cats{position:sticky;top:110px;align-self:start;display:flex;flex-direction:column;align-items:flex-start;gap:6px}
.sh-cats .k{margin-bottom:10px}
.sh-cats button{background:none;border:0;padding:3px 0;font:400 14px Jost,system-ui,sans-serif;color:#A39E95;cursor:pointer}
.sh-cats button.on,.sh-cats button:hover{color:var(--ink)}
.sh-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(220px,1fr));gap:56px 32px}
.sh-it{display:flex;flex-direction:column;align-items:center;text-align:center}
.sh-ph{display:block;width:100%;aspect-ratio:4/5;overflow:hidden}
.sh-ph img{width:100%;height:100%;object-fit:cover;display:block;transition:transform 1s cubic-bezier(.2,.7,.2,1)}
.sh-it:hover .sh-ph img{transform:scale(1.03)}
.sh-name{margin-top:16px;font:400 19px/1.25 "Cormorant Garamond",Georgia,serif}
.sh-pr{margin-top:4px;font-size:12.5px;color:var(--mute)}
.sh-pr s,.sh-price s{margin-right:8px;opacity:.7}
.sh-add{margin-top:10px;background:none;border:0;border-bottom:1px solid transparent;padding:2px 0;font:400 10.5px Jost,system-ui,sans-serif;letter-spacing:.22em;text-transform:uppercase;color:var(--ink);cursor:pointer;opacity:0;transition:opacity .25s,border-color .25s}
.sh-add{text-decoration:none;display:inline-block}.sh-it:hover .sh-add,.sh-add:focus{opacity:1;border-bottom-color:var(--ink)}
@media (hover:none){.sh-add{opacity:1}}
.sh-p{display:grid;grid-template-columns:minmax(0,1.15fr) minmax(0,1fr);min-height:calc(100vh - 86px)}
.sh-p-ph{background:#E9E7E2}
.sh-p-ph img{width:100%;height:100%;max-height:calc(100vh - 86px);object-fit:cover;display:block;position:sticky;top:86px}
.sh-p-info{padding:clamp(28px,6vw,96px) clamp(24px,6vw,96px);display:flex;flex-direction:column;align-items:flex-start;justify-content:center;max-width:620px}
.sh-back{font-size:12.5px;color:var(--mute);margin-bottom:34px}
.sh-p-info h1{font:400 clamp(36px,4vw,54px)/1.05 "Cormorant Garamond",Georgia,serif;margin:12px 0 12px}
.sh-price{font-size:15px;margin:0 0 22px}
.sh-opts{display:flex;flex-wrap:wrap;gap:8px;margin:-6px 0 24px}.sh-opts button{border:1px solid #D9D4CC;background:transparent;padding:10px 16px;font:400 13px Jost,system-ui,sans-serif;color:var(--ink);cursor:pointer}.sh-opts button.on{border-color:var(--ink);background:var(--ink);color:#fff}.sh-opts button.out{opacity:.4;text-decoration:line-through}
.sh-desc{color:#5D5953;line-height:1.7;margin:0 0 30px;white-space:pre-line}
.sh-buy{border:0;background:var(--ink);color:#fff;padding:17px 44px;font:500 11.5px Jost,system-ui,sans-serif;letter-spacing:.24em;text-transform:uppercase;cursor:pointer}
.sh-det{padding:clamp(48px,6vw,96px) clamp(24px,5vw,72px) 72px;border-top:1px solid #DDDAD3}
.sh-det-head{display:flex;justify-content:space-between;align-items:center;gap:24px;padding-bottom:22px;border-bottom:1px solid #CFCBC3}
.sh-det-head h2,.sh-more h2{font:400 clamp(28px,3vw,40px)/1.1 "Cormorant Garamond",Georgia,serif;margin:0}
.sh-det-body{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1.3fr);gap:clamp(32px,6vw,96px);padding-top:28px}
.sh-det dl{margin:0}
.sh-det dl div{display:flex;justify-content:space-between;gap:20px;padding:12px 0;border-bottom:1px solid #DDDAD3}
.sh-det dt{color:var(--mute)}
.sh-det dd{margin:0;text-align:right}
.sh-det-tx>div+div{margin-top:30px;padding-top:26px;border-top:1px solid #DDDAD3}
.sh-det-tx p{margin:14px 0 0;line-height:1.8;color:#5D5953;white-space:pre-line}
.sh-det-tx ul{margin:14px 0 0;padding:0;list-style:none;columns:2;column-gap:40px}
.sh-det-tx li{padding:4px 0;break-inside:avoid}
.sh-more{padding:clamp(40px,5vw,72px) clamp(24px,5vw,72px) 72px}
.sh-more h2{margin:10px 0 30px}
.sh-more-row{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:32px}
@media(max-width:860px){.sh-det-body{grid-template-columns:1fr}.sh-det-head .sh-buy{padding:14px 22px}.sh-det-tx ul{columns:1}.sh-more-row{grid-template-columns:repeat(2,minmax(0,1fr));gap:16px}}
.sh-foot{padding:0 clamp(20px,4vw,56px) 36px;text-align:center;font-size:11px;letter-spacing:.06em;color:#A39E95}
.sh-foot a:hover{color:var(--ink)}
.sh-note{font-size:12.5px;color:var(--mute);margin:14px 0 0}
@media (max-width:860px){
  .sh-main{grid-template-columns:1fr;padding-top:10px}
  .sh-cats{position:static;flex-direction:row;flex-wrap:wrap;gap:4px 18px}
  .sh-cats .k{display:none}
  .sh-grid{grid-template-columns:repeat(2,minmax(0,1fr));gap:36px 16px}
  .sh-p{grid-template-columns:1fr}
  .sh-p-ph img{position:static;max-height:70vh}
}
`
