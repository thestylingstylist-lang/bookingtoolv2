"use client"

import { useEffect, useMemo, useRef, useState } from "react"
import { loadStripe } from "@stripe/stripe-js"
import { EmbeddedCheckout, EmbeddedCheckoutProvider } from "@stripe/react-stripe-js"
import { startStoreCheckout } from "./actions"

export type Item = { id: string; kind: "digital" | "membership" | "external"; title: string; description: string | null; price: string; cents: number; image: string | null; external_url: string | null }
type StoreInfo = { slug: string; name: string; intro: string | null; logo: string | null; banner: string | null; heroTitle: string | null; heroSubtitle: string | null; quote: string | null; quoteBy: string | null; email: string | null; front: string | null }

// The cart lives in this browser, per store.
function useCart(slug: string) {
  const key = `cart_${slug}`
  const [ids, setIds] = useState<string[]>([])
  useEffect(() => {
    try { setIds(JSON.parse(localStorage.getItem(key) || "[]")) } catch {}
  }, [key])
  const save = (next: string[]) => {
    setIds(next)
    try { localStorage.setItem(key, JSON.stringify(next)) } catch {}
  }
  return { ids, save }
}

const initials = (name: string) => name.split(/\s+/).filter(Boolean).slice(0, 2).map((w) => w[0]!.toUpperCase()).join("")

export function StoreFront({ store, items, membership, membershipIntro, stripeKey, ready }: { store: StoreInfo; items: Item[]; membership: Item | null; membershipIntro: string | null; stripeKey: string; ready: boolean }) {
  const { slug, name } = store
  const { ids, save } = useCart(slug)
  const [open, setOpen] = useState(false)
  const [solid, setSolid] = useState(!store.banner)
  const [menu, setMenu] = useState(false)
  const heroRef = useRef<HTMLElement>(null)
  // Depth: each layer of the hero follows the pointer at its own pace.
  const tilt = (e: React.PointerEvent) => {
    if (e.pointerType !== "mouse" || matchMedia("(prefers-reduced-motion: reduce)").matches) return
    const el = heroRef.current
    if (!el) return
    const r = el.getBoundingClientRect()
    el.style.setProperty("--mx", (((e.clientX - r.left) / r.width) * 2 - 1).toFixed(3))
    el.style.setProperty("--my", (((e.clientY - r.top) / r.height) * 2 - 1).toFixed(3))
  }
  const untilt = () => { heroRef.current?.style.setProperty("--mx", "0"); heroRef.current?.style.setProperty("--my", "0") }
  const [checkout, setCheckout] = useState<{ secret: string; account: string } | null>(null)
  const [busy, setBusy] = useState(false)
  const [err, setErr] = useState("")
  const all = useMemo(() => [...(membership ? [membership] : []), ...items], [membership, items])
  const inCart = all.filter((i) => ids.includes(i.id))
  const total = inCart.reduce((a, i) => a + i.cents, 0)

  useEffect(() => {
    if (!store.banner) return
    const on = () => setSolid(window.scrollY > window.innerHeight * 0.5)
    on()
    window.addEventListener("scroll", on, { passive: true })
    return () => window.removeEventListener("scroll", on)
  }, [store.banner])

  const add = (i: Item) => {
    let next = ids.includes(i.id) ? ids : [...ids, i.id]
    if (i.kind === "membership") next = next.filter((x) => x === i.id || all.find((a) => a.id === x)?.kind !== "membership")
    save(next)
    setOpen(true)
  }
  const remove = (id: string) => save(ids.filter((x) => x !== id))

  async function go() {
    setErr("")
    setBusy(true)
    const r = await startStoreCheckout(slug, inCart.map((i) => i.id))
    setBusy(false)
    if (!r.ok) return setErr(r.error)
    setCheckout({ secret: r.clientSecret, account: r.account })
  }

  const stripePromise = useMemo(() => (checkout && stripeKey ? loadStripe(stripeKey, { stripeAccount: checkout.account }) : null), [checkout, stripeKey])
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
          <a className="ic" href={`/store/${slug}/members`} aria-label="Members"><svg width="22" height="22" viewBox="0 0 22 22" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="1.2"><circle cx="11" cy="7" r="4.5" /><path d="M2.5 21c.8-4.6 4.2-7 8.5-7s7.7 2.4 8.5 7" /></svg></a>
          <button className="ic bag" onClick={() => setOpen(true)} aria-label={`Cart, ${inCart.length} items`}><svg width="20" height="22" viewBox="0 0 20 22" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="1.2"><path d="M2 6.5h16l-1 14.5H3Z" /><path d="M6.5 8.5V5a3.5 3.5 0 0 1 7 0v3.5" /></svg>{inCart.length > 0 && <i>{inCart.length}</i>}</button>
        </nav>
      </header>

      {store.banner ? (
        <section className="hero" ref={heroRef} onPointerMove={tilt} onPointerLeave={untilt}>
          <svg width="0" height="0" style={{ position: "absolute" }} aria-hidden="true">
            <filter id="breeze"><feTurbulence type="fractalNoise" baseFrequency="0.006 0.012" numOctaves="2" seed="4"><animate attributeName="baseFrequency" dur="16s" values="0.006 0.012;0.008 0.016;0.006 0.012" repeatCount="indefinite" /></feTurbulence><feDisplacementMap in="SourceGraphic" scale="7" /></filter>
          </svg>
          <div className="layer back"><img src={store.banner} alt="" /></div>
          <div className="tint" />
          <div className="vig" />
          <div className="grain" />
          <div className="layer doodles"><Bouquet /><Stamp letters={initials(name)} /><Candle /></div>
          <div className="copy">
            {(() => {
              const t = store.heroTitle || `Welcome to ${name}`
              const [a, b] = t.includes(", ") ? [t.slice(0, t.indexOf(", ") + 1), t.slice(t.indexOf(", ") + 2)] : [t, ""]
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
          </div>
          {store.front && <div className="layer front"><img src={store.front} alt="" /></div>}
          <div className="acts">
            {digital.length > 0 && <a className="btn light" href="#journals">Discover the journals</a>}
            {membership && <a className="btn ghost" href="#circle">Join the Circle</a>}
          </div>
        </section>
      ) : <div style={{ height: 80 }} />}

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
          <svg width="90" height="70" viewBox="0 0 90 70" aria-hidden="true" fill="none" stroke="var(--rose)" strokeWidth="1.1" strokeLinecap="round"><path d="M45 64 C44 46 45 32 45 14 M45 44 C34 40 28 30 26 20 C38 24 44 34 45 44 M45 34 C56 30 62 20 64 10 C52 14 46 24 45 34" /><circle cx="45" cy="9" r="5" /></svg>
          <p className="rise">{store.quote}</p>
          {store.quoteBy && <span className="by write">{store.quoteBy}</span>}
        </section>
      )}

      <footer className="foot">
        <div className="wrap">
          <div>
            <p className="sc">With love, {name.split(/\s+/)[0]}</p>
            {store.email && <small><a href={`mailto:${store.email}`}>{store.email}</a></small>}
          </div>
          <div style={{ textAlign: "right" }}>
            <span className="mark">{name}</span>
            <small>© {new Date().getFullYear()} {name}</small>
          </div>
        </div>
      </footer>

      {open && (
        <div className="drawer" onClick={(e) => e.target === e.currentTarget && !checkout && setOpen(false)}>
          <div className="panel" role="dialog" aria-label={checkout ? "Checkout" : "Your cart"}>
            <h2>{checkout ? "Checkout" : "Your cart"}<button className="x" aria-label="Close" onClick={() => { setOpen(false); setCheckout(null) }}>×</button></h2>
            {checkout && stripePromise ? (
              <EmbeddedCheckoutProvider stripe={stripePromise} options={{ clientSecret: checkout.secret }}>
                <EmbeddedCheckout />
              </EmbeddedCheckoutProvider>
            ) : inCart.length === 0 ? (
              <p className="note">Your cart is empty.</p>
            ) : (
              <>
                {inCart.map((i) => (
                  <div key={i.id} className="line-it">
                    {i.image ? <img src={i.image} alt="" /> : <span className="ph" />}
                    <div><b>{i.title}</b><small>{i.kind === "membership" ? `${i.price} / month` : `${i.price} · instant download`}</small></div>
                    <button onClick={() => remove(i.id)}>Remove</button>
                  </div>
                ))}
                <div className="tot"><span>Total today</span><span>${(total / 100).toFixed(2)}</span></div>
                {inCart.some((i) => i.kind === "membership") && <p className="note">Your membership renews each month. Cancel anytime from the members&rsquo; area.</p>}
                {err && <p className="err">{err}</p>}
                <button className="btn" onClick={go} disabled={busy || !ready}>{busy ? "Opening checkout…" : ready ? "Check out" : "Checkout opens soon"}</button>
              </>
            )}
          </div>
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
      <p className="pr">{i.price}</p>
      {action}
    </article>
  )
}

// Fine line drawings that float over the hero and draw themselves in.
function Bouquet() {
  return (
    <svg className="doodle d1" width="150" height="190" viewBox="0 0 150 190" aria-hidden="true">
      <path d="M75 186 L70 110 M75 186 L80 110 M75 186 L62 112 M75 186 L88 112" />
      <path d="M66 120 C56 124 46 118 50 110 C56 104 66 112 74 118 C82 112 92 104 98 110 C102 118 92 124 84 120" />
      <path d="M74 118 L60 150 M76 118 L92 152" />
      <path d="M70 110 C60 80 40 70 30 50 M80 110 C90 80 112 70 122 48 M75 110 C74 80 76 50 75 20" />
      <circle cx="30" cy="44" r="9" /><circle cx="122" cy="42" r="9" /><circle cx="75" cy="14" r="10" />
      <circle cx="52" cy="30" r="7" /><circle cx="98" cy="28" r="7" /><circle cx="58" cy="58" r="6" /><circle cx="92" cy="56" r="6" />
      <path d="M44 74 C36 70 32 62 34 56 C42 58 46 66 44 74Z M106 74 C114 70 118 62 116 56 C108 58 104 66 106 74Z" />
    </svg>
  )
}
function Stamp({ letters }: { letters: string }) {
  return (
    <svg className="doodle d2" width="132" height="160" viewBox="0 0 132 160" aria-hidden="true">
      <path d="M8 8 h116 v144 h-116 Z" strokeDasharray="3 5" />
      <path d="M18 18 h96 v124 h-96 Z" />
      <path d="M66 128 C64 108 66 92 66 70 M66 104 C54 98 48 88 46 78 C58 82 64 92 66 104 M66 90 C78 84 84 74 86 64 C74 68 68 78 66 90" />
      <circle cx="66" cy="58" r="6" /><circle cx="56" cy="52" r="5" /><circle cx="76" cy="52" r="5" /><circle cx="66" cy="46" r="5" />
      <text x="66" y="38" textAnchor="middle" fontFamily="Pinyon Script, cursive" fontSize="20" fill="#F7F0E4" stroke="none">{letters}</text>
    </svg>
  )
}
function Candle() {
  return (
    <svg className="doodle d3" width="70" height="120" viewBox="0 0 70 120" aria-hidden="true">
      <path d="M35 6 C28 18 30 26 35 30 C40 26 42 18 35 6Z" /><path d="M35 30 L35 36" />
      <path d="M26 36 h18 v64 h-18 Z" /><path d="M14 100 h42 C56 108 50 114 35 114 C20 114 14 108 14 100Z" />
    </svg>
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
