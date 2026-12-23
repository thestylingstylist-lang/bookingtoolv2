"use client"

import { useEffect, useMemo, useRef, useState } from "react"
import { useCart, cents, dollars, kindLabel, typeLabel } from "./cart"
import { CO_CSS } from "../checkout-css"
import { DorraineStory, DORRAINE_CSS } from "./dorraine"

export type Item = { id: string; kind: "digital" | "membership" | "external"; title: string; description: string | null; price: string; cents: number; image: string | null; external_url: string | null; access?: "paid" | "donation" | "free" | null; was?: string | null }
type StoreInfo = { slug: string; name: string; intro: string | null; logo: string | null; banner: string | null; heroTitle: string | null; heroSubtitle: string | null; quote: string | null; quoteBy: string | null; email: string | null; front: string | null; tagline: string | null }

const initials = (name: string) => name.split(/\s+/).filter(Boolean).slice(0, 2).map((w) => w[0]!.toUpperCase()).join("")

export function StoreFront({ store, items, membership, membershipIntro, ready, gift = false, tax = false, page = {} }: { store: StoreInfo; items: Item[]; membership: Item | null; membershipIntro: string | null; ready: boolean; gift?: boolean; tax?: boolean; page?: Record<string, string> }) {
  const { slug, name } = store
  const { ids, save, x, extras } = useCart(slug)
  const [open, setOpen] = useState(false)
  const [solid, setSolid] = useState(!store.banner)
  const [menu, setMenu] = useState(false)
  const heroRef = useRef<HTMLElement>(null)
  // Depth: each layer of the hero follows the pointer (mouse or finger) at its own pace,
  // and drifts gently on its own when nobody is touching it, so it feels alive.
  const lastTouch = useRef(0)
  const setDepth = (x: number, y: number) => {
    heroRef.current?.style.setProperty("--mx", x.toFixed(3))
    heroRef.current?.style.setProperty("--my", y.toFixed(3))
  }
  const tilt = (e: React.PointerEvent) => {
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) return
    const el = heroRef.current
    if (!el) return
    const r = el.getBoundingClientRect()
    lastTouch.current = Date.now()
    setDepth(((e.clientX - r.left) / r.width) * 2 - 1, ((e.clientY - r.top) / r.height) * 2 - 1)
  }
  const untilt = () => { lastTouch.current = Date.now() - 1500 }
  useEffect(() => {
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) return
    const id = setInterval(() => {
      if (Date.now() - lastTouch.current < 2500) return
      const t = Date.now() / 1000
      setDepth(Math.sin(t / 3.2) * 0.6, Math.sin(t / 4.1) * 0.35)
    }, 400)
    return () => clearInterval(id)
  }, [])
  const [err, setErr] = useState("")
  const all = useMemo(() => [...(membership ? [membership] : []), ...items], [membership, items])
  const inCart = all.filter((i) => ids.includes(i.id) && i.kind !== "external" && i.access !== "free")
  const canGift = gift && inCart.some((i) => i.kind === "membership")
  const giftCents = canGift ? cents(x.gift) : 0
  const total = inCart.reduce((a, i) => a + (i.access === "donation" ? cents(x.given[i.id]) : i.cents), 0) + giftCents
  // "Edit cart" from checkout comes back here with the cart open.
  useEffect(() => { if (new URLSearchParams(location.search).get("cart") === "1") setOpen(true) }, [])
  useEffect(() => {
    if (!open) return
    const prev = document.body.style.overflow
    document.body.style.overflow = "hidden"
    const esc = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false)
    addEventListener("keydown", esc)
    return () => { document.body.style.overflow = prev; removeEventListener("keydown", esc) }
  }, [open])

  useEffect(() => {
    if (!store.banner) return
    const on = () => setSolid(window.scrollY > window.innerHeight * 0.5)
    on()
    window.addEventListener("scroll", on, { passive: true })
    return () => window.removeEventListener("scroll", on)
  }, [store.banner])

  const add = (i: Item) => {
    if (i.access === "free") { window.location.href = `/store/${slug}/members?get=${i.id}`; return }
    let next = ids.includes(i.id) ? ids : [...ids, i.id]
    if (i.kind === "membership") next = next.filter((x) => x === i.id || all.find((a) => a.id === x)?.kind !== "membership")
    save(next)
    setOpen(true)
  }
  const remove = (id: string) => save(ids.filter((x) => x !== id))

  function go() {
    setErr("")
    if (giftCents > 0 && giftCents < 50) return setErr("A monthly gift needs to be at least $0.50.")
    if (inCart.some((i) => i.access === "donation" && cents(x.given[i.id]) < 50)) return setErr("Enter an amount of at least $0.50 for each donation.")
    window.location.href = `/store/${slug}/checkout`
  }

  const digital = items.filter((i) => i.kind === "digital")
  const external = items.filter((i) => i.kind === "external")
  const label = (i: Item) => (ids.includes(i.id) ? "In your cart" : "Add to cart")

  return (
    <>
      <header className={`top${solid ? " solid" : ""}`}>
        <nav className="l">
          <button className="ic" aria-label="Menu" aria-expanded={menu} onClick={() => setMenu(!menu)}><svg width="26" height="16" viewBox="0 0 26 16" aria-hidden="true" stroke="currentColor" strokeWidth="1.2"><path d="M0 1h26M0 8h26M0 15h26" /></svg></button>
          {menu && (
            <div className="menu" onClick={() => setMenu(false)}>
              {digital.length > 0 && <a href="#journals">Journals</a>}
              {membership && <a href="#circle">The Circle</a>}
              {external.length > 0 && <a href="#printed">Printed journals</a>}
              <a href={`/store/${slug}/members`}>Members</a>
            </div>
          )}
        </nav>
        <a className="logo" href={`/store/${slug}`}>{store.logo ? <img src={store.logo} alt={name} /> : <><span>{name.split(/\s+/)[0]}</span>{name.split(/\s+/).length > 1 && <small>{name.split(/\s+/).slice(1).join(" ")}</small>}</>}</a>
        <nav className="r">
          <a className="mlink" href={`/store/${slug}/members`}>Members</a>
          <a className="ic" href={`/store/${slug}/account`} aria-label="Your account"><svg width="22" height="22" viewBox="0 0 22 22" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="1.2"><circle cx="11" cy="7" r="4.5" /><path d="M2.5 21c.8-4.6 4.2-7 8.5-7s7.7 2.4 8.5 7" /></svg></a>
          <button className="ic bag" onClick={() => setOpen(true)} aria-label={`Cart, ${inCart.length} items`}><svg width="20" height="22" viewBox="0 0 20 22" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="1.2"><path d="M2 6.5h16l-1 14.5H3Z" /><path d="M6.5 8.5V5a3.5 3.5 0 0 1 7 0v3.5" /></svg>{inCart.length > 0 && <i>{inCart.length}</i>}</button>
        </nav>
      </header>

      {store.banner ? (
        <section className="hero" ref={heroRef} onPointerMove={tilt} onPointerDown={tilt} onPointerLeave={untilt}>
          <div className="layer back"><img src={store.banner} alt="" /></div>
          <div className="tint" />
          <div className="vig" />
          <div className="grain" />
          <div className="copy">
            {(() => {
              const t = store.heroTitle || `Welcome to ${name}`
              const [a, b] = t.includes(", ") ? [t.slice(0, t.indexOf(", ")), t.slice(t.indexOf(", ") + 2)] : [t, ""]
              return b ? (
                <h1 className="split">
                  <span className="sc a">{a}</span>
                  <span className="gap" />
                  <span className="b"><span className="sc">{b}</span>{store.heroSubtitle && <span className="sf">{store.heroSubtitle}</span>}</span>
                </h1>
              ) : (
                <h1><span className="sc">{t}</span>{store.heroSubtitle && <span className="sf">{store.heroSubtitle}</span>}</h1>
              )
            })()}
            {store.tagline && <p className="tag">{store.tagline}</p>}
          </div>
          <div className="fade" />
          {store.front && <div className="layer front"><img src={store.front} alt="" /></div>}
          <div className="acts">
            {digital.length > 0 && <a className="btn light" href="#journals">Discover the journals</a>}
            {membership && <a className="btn ghost" href="#circle">Join the Circle</a>}
          </div>
        </section>
      ) : <div style={{ height: 80 }} />}

      {slug === "dorraine-ministry" ? (
        <>
          <DorraineStory membership={membership} items={items} add={add} label={label} t={page} />
          <style>{DORRAINE_CSS}</style>
        </>
      ) : (
        <>
      <section className="welcome">
        <svg className="monogram rise" viewBox="0 0 64 72" role="img" aria-label={`${name} monogram`}><path d="M32 3 C48 3 60 12 60 30 C60 52 50 69 30 69 C14 69 4 56 4 36 C4 15 16 3 32 3Z" fill="none" stroke="currentColor" strokeWidth="1.3" /><text x="32" y="46" textAnchor="middle" fontFamily="Pinyon Script, cursive" fontSize="30" fill="currentColor">{initials(name)[0]}</text></svg>
        <p className="cap rise" style={{ margin: 0, color: "var(--soft)" }}>{name}</p>
        <h2 className="rise">Welcome to {name}</h2>
        {store.intro && <p className="body rise">{store.intro}</p>}
      </section>

      {digital.length > 0 && (
        <section className="shelf" id="journals">
          <div className="grain" />
          <div className="wrap">
            <div className="head">
              <p className="cap" style={{ margin: 0, color: "var(--soft)" }}>The catalogue</p>
              <h2>The Journals</h2>
              <p className="s">digital, &amp; yours instantly</p>
            </div>
            <div className="grid">
              {digital.map((i, n) => (
                <Card key={i.id} i={i} n={n} action={<button className="btn line" onClick={() => add(i)}>{label(i)}</button>} />
              ))}
            </div>
          </div>
        </section>
      )}

      {membership && (
        <section className="circle" id="circle">
          {membership.image ? <img src={membership.image} alt="" /> : <div className="bg" />}
          <div className="tint" />
          <div className="grain" />
          <div className="lace rise">
            <Lace />
            <p className="cap" style={{ margin: 0 }}>The Circle</p>
            <p className="sc write">we&rsquo;ll walk together</p>
            <h2>{membership.title}</h2>
            {(membershipIntro || membership.description) && <p className="d">{membershipIntro || membership.description}</p>}
            <p className="amt">{membership.price} <span className="cap" style={{ fontSize: 10 }}>/ month</span></p>
            <button className="btn light" onClick={() => add(membership)}>{label(membership)}</button>
          </div>
        </section>
      )}

      {external.length > 0 && (
        <section className="printed" id="printed">
          <div className="wrap">
            <div className="head">
              <p className="cap" style={{ margin: 0, color: "var(--soft)" }}>Printed &amp; bound</p>
              <h2>To hold in your hands</h2>
              <p className="s">printed and shipped by Amazon</p>
            </div>
            <div className="grid">
              {external.map((i, n) => (
                <Card key={i.id} i={i} n={n} action={i.external_url ? <a className="btn line" href={i.external_url} target="_blank" rel="noreferrer">Buy on Amazon</a> : null} />
              ))}
            </div>
          </div>
        </section>
      )}

      {store.quote && (
        <section className="quote">
          <p className="rise">{store.quote}</p>
          {store.quoteBy && <span className="by write">{store.quoteBy}</span>}
        </section>
      )}

        </>
      )}

      <footer className="foot">
        <div className="wrap">
          <div>
            <p className="sc">With love, {name.split(/\s+/)[0]}</p>
            {store.email && <small><a href={`mailto:${store.email}`}>{store.email}</a></small>}
          </div>
          <div style={{ textAlign: "right" }}>
            <span className="mark">{name}</span>
            <small><a href={`/store/${slug}/returns`}>Returns and refunds</a> · © {new Date().getFullYear()} {name}</small>
          </div>
        </div>
      </footer>

      {open && (
        <div className="co cart" onClick={(e) => e.target === e.currentTarget && setOpen(false)}>
          <div className="sheet" role="dialog" aria-label="Your cart">
            <div className="list">
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                <button className="k" style={{ background: "none", border: 0, padding: 0, cursor: "pointer" }} onClick={() => setOpen(false)}>&larr; Back to the store</button>
                <button className="x sm" aria-label="Close" onClick={() => setOpen(false)}>&times;</button>
              </div>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline", gap: 16 }}>
                <h1>Your cart</h1>
                <span className="k">{inCart.length} {inCart.length === 1 ? "item" : "items"}</span>
              </div>
              {inCart.length === 0 ? (
                <p className="mute" style={{ marginTop: 40 }}>Your cart is empty.</p>
              ) : (
                <>
                  <div className="th k"><span>Item</span><span className="ty">Type</span><span style={{ textAlign: "right" }}>Price</span><span /></div>
                  {inCart.map((i) => (
                    <div key={i.id} className="it">
                      <span className="who">{i.image ? <img src={i.image} alt="" /> : <span className="ph" />}<span style={{ minWidth: 0 }}><b>{i.title}</b><span className="k">{kindLabel(i)}</span></span></span>
                      <span className="ty">{typeLabel(i)}</span>
                      <span className="pr">
                        {i.access === "donation" ? (
                          <span className="money">$<input inputMode="decimal" value={x.given[i.id] ?? ""} onChange={(e) => extras({ given: { ...x.given, [i.id]: e.target.value.replace(/[^0-9.]/g, "") } })} placeholder="Your amount" aria-label={`Your amount for ${i.title}`} /></span>
                        ) : (
                          <>{i.was && <s className="mute" style={{ marginRight: 8 }}>{i.was}</s>}{i.price}</>
                        )}
                      </span>
                      <button className="rm" onClick={() => remove(i.id)} aria-label={`Remove ${i.title}`}>&times;</button>
                    </div>
                  ))}
                  <p className="mute" style={{ fontSize: 12.5, marginTop: 28 }}>Downloads{inCart.some((i) => i.kind === "membership") ? " and your membership" : ""} open the moment you pay.</p>
                </>
              )}
            </div>
            <div className="sum">
              <button className="x lg" aria-label="Close" onClick={() => setOpen(false)}>&times;</button>
              <h2>Summary</h2>
              <div className="row"><span>Subtotal</span><span>{dollars(total - giftCents)}</span></div>
              {tax && <div className="row mute"><span>Tax</span><span>At checkout</span></div>}
              <div className="opt">
                <div className="row"><span>Discount code</span><input className="inl" value={x.code} onChange={(e) => extras({ code: e.target.value.toUpperCase().replace(/\s/g, "") })} placeholder="Enter code" aria-label="Discount code" /></div>
                {canGift && <div className="row"><span style={{ whiteSpace: "nowrap" }}>Monthly gift <small className="mute">&middot; optional</small></span><span className="money">$<input inputMode="decimal" value={x.gift} onChange={(e) => extras({ gift: e.target.value.replace(/[^0-9.]/g, "") })} placeholder="0" aria-label="Monthly gift in dollars" /></span></div>}
              </div>
              <div className="tot" style={{ marginTop: "auto" }}><span className="k">Total today</span><b>{dollars(total)}</b></div>
              {inCart.some((i) => i.kind === "membership") && <p className="mute" style={{ fontSize: 12, margin: "10px 0 0" }}>Your membership renews each month. Cancel anytime from the members&rsquo; area.</p>}
              {err && <p className="err">{err}</p>}
              <button className="dark" style={{ marginTop: 22 }} onClick={go} disabled={!inCart.length || !ready}>{ready ? "Checkout" : "Checkout opens soon"}</button>
            </div>
          </div>
          <style>{CO_CSS}</style>
        </div>
      )}
    </>
  )
}

function Card({ i, n, action }: { i: Item; n: number; action: React.ReactNode }) {
  return (
    <article className="card rise">
      <div className="ph">{i.image ? <img src={i.image} alt={i.title} loading="lazy" /> : null}</div>
      <p className="cap no">No. {String(n + 1).padStart(2, "0")}</p>
      <h3>{i.title}</h3>
      <p className="pr">{i.was && <s style={{ opacity: 0.5, marginRight: 8 }}>{i.was}</s>}{i.price}</p>
      {action}
    </article>
  )
}

// A lace-edged card: scallops sized to the card so they stay round at any width.
function Lace() {
  const ref = useRef<SVGSVGElement>(null)
  const [size, setSize] = useState({ w: 640, h: 600 })
  useEffect(() => {
    const el = ref.current?.parentElement
    if (!el) return
    const ro = new ResizeObserver(() => setSize({ w: el.clientWidth, h: el.clientHeight }))
    ro.observe(el)
    return () => ro.disconnect()
  }, [])
  const { w, h } = size
  const m = 14, r = 10
  const nx = Math.max(1, Math.floor((w - 2 * m) / (2 * r))), ny = Math.max(1, Math.floor((h - 2 * m) / (2 * r)))
  const sx = (w - 2 * m) / nx, sy = (h - 2 * m) / ny
  let d = `M${m} ${m}`
  for (let i = 0; i < nx; i++) d += ` a${sx / 2} ${r} 0 0 1 ${sx} 0`
  for (let i = 0; i < ny; i++) d += ` a${r} ${sy / 2} 0 0 1 0 ${sy}`
  for (let i = 0; i < nx; i++) d += ` a${sx / 2} ${r} 0 0 1 ${-sx} 0`
  for (let i = 0; i < ny; i++) d += ` a${r} ${sy / 2} 0 0 1 0 ${-sy}`
  const sprig = (x: number, y: number, rot: number) => (
    <g key={`${x}${y}`} transform={`translate(${x} ${y}) rotate(${rot})`} fill="none" stroke="#F7F0E4" strokeWidth="0.9" strokeLinecap="round">
      <path d="M0 0 C18 4 36 14 52 30 M14 3 C12 -6 18 -12 24 -10 C24 -2 20 2 14 3 M28 10 C30 0 38 -4 44 0 C40 8 34 10 28 10 M20 7 C14 14 16 22 22 24 C26 16 24 10 20 7" />
      <circle cx="56" cy="34" r="4" /><circle cx="50" cy="40" r="3" /><circle cx="62" cy="28" r="3" />
    </g>
  )
  return (
    <svg ref={ref} viewBox={`0 0 ${w} ${h}`} aria-hidden="true">
      <path d={d} fill="rgba(247,240,228,0.13)" stroke="rgba(247,240,228,0.85)" strokeWidth="1.2" />
      <rect x={m + 10} y={m + 10} width={w - 2 * m - 20} height={h - 2 * m - 20} fill="none" stroke="rgba(247,240,228,0.55)" strokeDasharray="4 4" />
      {sprig(44, 44, 0)}{sprig(w - 44, 44, 90)}{sprig(w - 44, h - 44, 180)}{sprig(44, h - 44, 270)}
    </svg>
  )
}
