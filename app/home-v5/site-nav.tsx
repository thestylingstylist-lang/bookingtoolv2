"use client"
// The site menu: a Products dropdown (Booking, Coaching, Community, Shop, and what every plan comes with),
// then How it works, Pricing and Questions. On a phone it folds into one Menu button.
import { useEffect, useRef, useState } from "react"
import { PRODUCTS, EVERY_PLAN } from "./products"

const ICON: Record<string, string> = {
  booking: "M7 3v3M17 3v3M4 9h16M5 5h14a1 1 0 0 1 1 1v13a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V6a1 1 0 0 1 1-1Z",
  coaching: "M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8ZM5 20a7 7 0 0 1 14 0",
  community: "M9 11a3 3 0 1 0 0-6 3 3 0 0 0 0 6ZM17 11a3 3 0 1 0 0-6M3 20a6 6 0 0 1 12 0M15 14a6 6 0 0 1 6 6",
  shop: "M5 8h14l-1 12H6L5 8ZM9 8V6a3 3 0 0 1 6 0v2",
}

export default function SiteNav({ home = false, start }: { home?: boolean; start: string }) {
  const [open, setOpen] = useState(false)
  const [menu, setMenu] = useState(false)
  const box = useRef<HTMLDivElement>(null)
  useEffect(() => {
    const off = (e: MouseEvent) => { if (box.current && !box.current.contains(e.target as Node)) setOpen(false) }
    const esc = (e: KeyboardEvent) => { if (e.key === "Escape") { setOpen(false); setMenu(false) } }
    document.addEventListener("click", off); document.addEventListener("keydown", esc)
    return () => { document.removeEventListener("click", off); document.removeEventListener("keydown", esc) }
  }, [])
  const at = (id: string) => (home ? `#${id}` : `/#${id}`)
  const list = (
    <div className="sn-grid">
      {PRODUCTS.map((p) => (
        <a key={p.slug} href={`/product/${p.slug}`} className="sn-item">
          <span className="sn-ic"><svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden><path d={ICON[p.slug]} /></svg></span>
          <span><b>{p.name}</b><small>{p.line}</small></span>
        </a>
      ))}
    </div>
  )
  const every = (
    <div className="sn-every">
      <p>Every plan comes with</p>
      <ul>{EVERY_PLAN.map(([t, d]) => <li key={t}><b>{t}</b><small>{d}</small></li>)}</ul>
      <p className="sn-soon">Courses are coming next.</p>
    </div>
  )
  return (
    <header className="h5-nav">
      <a href="/" className="h5-logo" aria-label="Marvberry"><img src="/marvberry-wordmark.png" alt="Marvberry" /></a>
      <nav aria-label="Main">
        <div className="sn-dd" ref={box}>
          <button type="button" className="sn-btn" aria-expanded={open} onClick={() => setOpen((o) => !o)}>Products<svg width="10" height="10" viewBox="0 0 10 10" aria-hidden><path d="M2 3.5 5 6.5 8 3.5" fill="none" stroke="currentColor" strokeWidth="1.3" /></svg></button>
          {open && <div className="sn-panel">{list}{every}</div>}
        </div>
        <a href={at("how")}>How it works</a>
        <a href={at("price")}>Pricing</a>
        <a href={at("questions")}>Questions</a>
      </nav>
      <div className="h5-nav-r">
        <a href="/login" className="h5-link">Sign in</a>
        <a href={start} className="h5-btn">Hold my spot</a>
        <button type="button" className="sn-burger" aria-expanded={menu} aria-label="Menu" onClick={() => setMenu((m) => !m)}><span /><span /></button>
      </div>
      {menu && (
        <div className="sn-sheet">
          <p className="sn-k">Products</p>
          {list}
          <div className="sn-links"><a href={at("how")} onClick={() => setMenu(false)}>How it works</a><a href={at("price")} onClick={() => setMenu(false)}>Pricing</a><a href={at("questions")} onClick={() => setMenu(false)}>Questions</a><a href="/login">Sign in</a></div>
          {every}
        </div>
      )}
      <style>{`
        .sn-dd{position:relative}
        .sn-btn{display:inline-flex;align-items:center;gap:6px;border:0;background:none;padding:0;font:inherit;color:inherit;cursor:pointer}
        .sn-btn:hover,.sn-btn[aria-expanded=true]{color:var(--ink)}
        .sn-panel{position:absolute;left:-24px;top:calc(100% + 22px);width:min(760px,calc(100vw - 80px));background:#fff;border:1px solid var(--line);border-radius:24px;padding:24px;box-shadow:0 30px 70px -30px rgba(28,27,26,.28);display:grid;grid-template-columns:minmax(0,1.6fr) minmax(0,1fr);gap:24px;color:var(--ink)}
        .sn-grid{display:grid;gap:4px}
        .sn-item{display:flex;gap:14px;align-items:flex-start;padding:12px;border-radius:14px;text-decoration:none;color:var(--ink)}
        .sn-item:hover{background:var(--sand)}
        .sn-ic{flex:none;display:grid;place-items:center;width:40px;height:40px;border-radius:12px;background:var(--sand)}
        .sn-item b{display:block;font-weight:400;font-size:16px}
        .sn-item small,.sn-every small{display:block;font-size:13.5px;color:var(--soft);margin-top:2px}
        .sn-every{border-left:1px solid var(--line);padding:8px 0 8px 24px}
        .sn-every p{margin:0 0 10px;font-size:11px;letter-spacing:.2em;text-transform:uppercase;color:var(--soft)}
        .sn-every ul{list-style:none;margin:0;padding:0;display:grid;gap:12px}
        .sn-every b{font-weight:400;font-size:14.5px}
        .sn-every .sn-soon{margin:16px 0 0;letter-spacing:0;text-transform:none;font-size:13px}
        .sn-burger{display:none;width:40px;height:40px;border:0;background:none;padding:0;cursor:pointer;flex-direction:column;justify-content:center;align-items:center;gap:6px}
        .sn-burger span{display:block;width:20px;height:1.5px;background:var(--ink)}
        .sn-sheet{position:absolute;left:0;right:0;top:100%;background:var(--bg);border-bottom:1px solid var(--line);padding:20px clamp(20px,4vw,64px) 28px;max-height:calc(100vh - 70px);overflow:auto;display:grid;gap:18px}
        .sn-k{margin:0;font-size:11px;letter-spacing:.2em;text-transform:uppercase;color:var(--soft)}
        .sn-links{display:grid;gap:14px;font-size:17px;padding:16px 0;border-top:1px solid var(--line);border-bottom:1px solid var(--line)}
        .sn-links a{color:var(--ink);text-decoration:none}
        .sn-sheet .sn-every{border-left:0;padding:0}
        @media (max-width:1000px){.sn-burger{display:flex}}
      `}</style>
    </header>
  )
}
