"use client"

// A Design Studio page: the same view customers see, and, with `edit`, the page owners build on directly.
import { useEffect, useRef, useState } from "react"
import { menuOf, googleFontsUrl, BTN_R, IMG_R, type Studio, type Section } from "@/lib/studio"

export type StudioProduct = { id: string; title: string; image: string | null; price: string }
export type StudioService = { id: string; name: string; category: string; time: string; price: string; deposit?: string | null; desc?: string | null; photo?: string | null }
type Edit = { set: (id: string, key: string, value: string) => void; photo: (id: string, key: string) => void; menu: (at: DOMRect) => void; link: (id: string, at: DOMRect) => void; colours: (id: string, x: number, y: number) => void; size: (id: string, h: number | undefined) => void; foot: (at: DOMRect) => void; ink: (id: string, key: string, x: number, y: number) => void; phone?: boolean }
type Props = { studio: Studio; slug: string; name: string; logo: string | null; products: StudioProduct[]; services?: StudioService[]; parts?: string[]; edit?: Edit }

export default function StudioView({ studio, slug, name, logo, products, services = [], parts = ["shop", "community", "booking"], edit }: Props) {
  const m = menuOf(studio)
  // Links she turned off in the menu stay off the page (the section buttons still work).
  const off = new Set((m.hide ?? "").split(",").filter(Boolean))
  const shown = (k: "booking" | "shop" | "community") => parts.includes(k) && !off.has(k)
  const top = useRef<HTMLElement>(null)
  const root = useRef<HTMLDivElement>(null)
  const [stuck, setStuck] = useState(false)
  const firstIsPhoto = studio.sections.find((s) => edit || !s.hidden)?.type === "hero"
  const over = m.over && firstIsPhoto
  // The menu floats over the opening photo; once she scrolls past it, it becomes a bar that stays at the top.
  useEffect(() => {
    const check = () => {
      const first = root.current?.querySelector<HTMLElement>("[data-section]")
      const h = top.current?.getBoundingClientRect()
      if (!first || !h) return
      setStuck(first.getBoundingClientRect().bottom <= h.bottom + 1)
    }
    check()
    addEventListener("scroll", check, { passive: true })
    addEventListener("resize", check)
    return () => { removeEventListener("scroll", check); removeEventListener("resize", check) }
  }, [over])
  // Sections come in as they scroll into view: slide from the right, rise, or fade. The first one is already there.
  const motion = studio.motion ?? "slide"
  useEffect(() => {
    const el = root.current
    if (!el) return
    const items = [...el.querySelectorAll<HTMLElement>("[data-section]")].slice(1).filter((x) => x.dataset.motion !== "none")
    items.forEach((x) => x.classList.remove("ds-in"))
    const io = new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting) { e.target.classList.add("ds-in"); io.unobserve(e.target) } }), { threshold: 0.12, rootMargin: "0px 0px -6% 0px" })
    items.forEach((x) => io.observe(x))
    return () => io.disconnect()
  // A layout change can switch a section's motion on or off, so it counts too; otherwise the section stays faded out.
  }, [motion, studio.sections.map((x) => x.id + (x.m ?? "") + (x.type === "services" ? x.f.view ?? "" : "")).join()])
  const href = { shop: `/store/${slug}/shop`, book: `/store/${slug}/book`, members: `/store/${slug}/members` }
  const best = parts.includes("booking") && (!parts.includes("shop") || services.length) ? "book" : parts.includes("shop") ? "shop" : "members"
  const go = (link: string | undefined) => {
    if (link?.startsWith("svc:")) return `${href.book}/${link.slice(4)}`
    if (link?.startsWith("url:")) return link.slice(4)
    if (link?.startsWith("cat:")) return `${href.book}?group=${encodeURIComponent(link.slice(4))}`
    return href[(link && link in href ? link : best) as keyof typeof href]
  }
  const bar = !over || stuck
  const style = { "--m-bg": m.bg, "--m-ink": bar ? m.ink : "#FFFFFF" } as React.CSSProperties
  const open = (e: React.MouseEvent) => { if (!edit) return; e.preventDefault(); e.stopPropagation(); edit.menu((e.currentTarget as HTMLElement).getBoundingClientRect()) }
  return (
    <div className="ds-wrap" ref={root}><div className={`ds v-${studio.vibe}${edit ? " editing" : ""} m-${motion}`} style={{ "--btn-r": BTN_R[studio.shape?.btn ?? "square"], "--img-r": IMG_R[studio.shape?.img ?? "square"], ...(studio.fonts?.head ? { "--head": `"${studio.fonts.head}",Georgia,serif` } : {}), ...(studio.fonts?.body ? { "--body": `"${studio.fonts.body}",system-ui,sans-serif` } : {}) } as React.CSSProperties}>
      {googleFontsUrl(studio.fonts) && <link rel="stylesheet" href={googleFontsUrl(studio.fonts)!} />}
      <header ref={top} className={`ds-top${over ? " over" : ""}${bar ? " bar" : ""}${m.frost ? " frost" : ""}`} style={style} onClick={edit ? open : undefined} onContextMenu={edit ? open : undefined} title={edit ? "Click to change the menu" : undefined}>
        <a className="ds-mark" href={`/store/${slug}`} onClick={edit ? (e) => e.preventDefault() : undefined}>{logo ? <img src={logo} alt={m.title || name} /> : m.title || name}</a>
        <nav>
          {shown("booking") && <a href={href.book} onClick={edit ? (e) => e.preventDefault() : undefined}>{m.book || "Book"}</a>}
          {shown("shop") && <a href={href.shop} onClick={edit ? (e) => e.preventDefault() : undefined}>{m.shop || "Shop"}</a>}
          {shown("community") && <a href={href.members} onClick={edit ? (e) => e.preventDefault() : undefined}>{m.members || "Members"}</a>}
        </nav>
      </header>
      {studio.sections.filter((s) => edit || !s.hidden).map((s) => (
        <div key={s.id} data-section={s.id} data-motion={s.type === "services" && ["stack", "accordion"].includes(s.f.view ?? "") ? "none" : s.m ?? motion} className={[s.hidden && "ds-hidden", s.mhidden && "ds-mhide", s.h && "ds-hset", s.mh && "ds-mhset"].filter(Boolean).join(" ") || undefined} style={s.c || s.h || s.mh ? ({ ...(s.h ? { "--h": `${s.h}cqw` } : {}), ...(s.mh ? { "--mh": `${s.mh}cqw` } : {}), ...(s.c ? { "--bg": s.c.bg, "--ink": s.c.ink, "--accent": s.c.ink, "--btn-ink": s.c.bg, "--mute": `color-mix(in srgb, ${s.c.ink} 60%, ${s.c.bg})`, "--line": `color-mix(in srgb, ${s.c.ink} 14%, ${s.c.bg})`, background: s.c.bg, color: s.c.ink } : {}) } as React.CSSProperties) : undefined} onContextMenu={edit ? (e) => { if ((e.target as HTMLElement).closest(".ds-btn,.ds-top")) return; e.preventDefault(); edit.colours(s.id, e.clientX, e.clientY) } : undefined}>
          <Block s={s} edit={edit} go={go} shop={href.shop} book={href.book} products={products} services={services} />
          {edit && <Resize id={s.id} has={!!(edit.phone ? s.mh : s.h)} size={edit.size} />}
        </div>
      ))}
      {(() => {
        const f = studio.foot ?? {}
        const openFoot = (e: React.MouseEvent) => { if (!edit) return; e.preventDefault(); e.stopPropagation(); edit.foot((e.currentTarget as HTMLElement).getBoundingClientRect()) }
        return (
          <footer className="ds-foot" style={{ ...(f.bg ? { background: f.bg } : {}), ...(f.ink ? { color: f.ink } : {}) }} onClick={edit ? openFoot : undefined} onContextMenu={edit ? openFoot : undefined} title={edit ? "Click to change the footer" : undefined}>
            <div className="ds-foot-l">
              <span className="ds-foot-n">{m.title || name}</span>
              {(f.line || edit) && <span className="ds-foot-line">{f.line || "A line about you, your hours or where to find you"}</span>}
            </div>
            <div className="ds-foot-r">
              {f.ig && <a href={`https://instagram.com/${f.ig}`} target="_blank" rel="noreferrer" onClick={edit ? (e) => e.preventDefault() : undefined}>Instagram</a>}
              {f.email && <a href={`mailto:${f.email}`} onClick={edit ? (e) => e.preventDefault() : undefined}>{f.email}</a>}
              {f.phone && <a href={`tel:${f.phone.replace(/[^\d+]/g, "")}`} onClick={edit ? (e) => e.preventDefault() : undefined}>{f.phone}</a>}
              <span className="ds-mute">Made with Marvberry</span>
            </div>
          </footer>
        )
      })()}
      {(() => {
        // On phones the menu becomes a bar at the bottom, like an app: the main places one tap away,
        // and "More" for everything else.
        const items = [{ k: "home", l: "Home", h: `/store/${slug}` }, ...(shown("booking") ? [{ k: "book", l: "Book", h: href.book }] : []), ...(shown("shop") ? [{ k: "shop", l: "Shop", h: href.shop }] : []), ...(shown("community") ? [{ k: "members", l: "Members", h: href.members }] : [])]
        const f = studio.foot ?? {}
        const more = [...(f.ig ? [{ l: "Instagram", h: `https://instagram.com/${f.ig}` }] : []), ...(f.email ? [{ l: "Email us", h: `mailto:${f.email}` }] : []), ...(f.phone ? [{ l: "Call us", h: `tel:${f.phone.replace(/[^\d+]/g, "")}` }] : []), { l: "Returns and shipping", h: `/store/${slug}/returns` }]
        const stop = edit ? (e: React.MouseEvent) => e.preventDefault() : undefined
        return (
          <nav className="ds-tabs" aria-label="Menu">
            {items.slice(0, 4).map((it) => <a key={it.k} href={it.h} onClick={stop}><Ico k={it.k} />{it.l}</a>)}
            <details className="ds-more">
              <summary><Ico k="more" />More</summary>
              <div className="ds-more-sheet">
                {items.slice(4).map((it) => <a key={it.k} href={it.h} onClick={stop}>{it.l}</a>)}
                {more.map((m) => <a key={m.l} href={m.h} onClick={stop}>{m.l}</a>)}
              </div>
            </details>
          </nav>
        )
      })()}
      <style>{CSS}</style>
    </div></div>
  )
}

function Block({ s, edit, go, shop, book, products, services }: { s: Section; edit?: Edit; go: (l?: string) => string; shop: string; book: string; products: StudioProduct[]; services: StudioService[] }) {
  const t = (key: string, tag: "h1" | "h2" | "p" | "span" | "blockquote" = "p", cls = "") => <T s={s} k={key} tag={tag} cls={cls} edit={edit} />
  // In the editor, right-click (or the small arrow) on a button picks where it goes.
  const pick = (e: React.MouseEvent) => { if (!edit) return; e.preventDefault(); e.stopPropagation(); edit.link(s.id, (e.currentTarget as HTMLElement).getBoundingClientRect()) }
  const btn = (key: string) => (s.f[key] || edit ? (
    <span className="ds-btn-wrap">
      <a className="ds-btn" style={s.f[`${key}_bg`] ? { background: s.f[`${key}_bg`] } : undefined} href={s.type === "services" ? book : go(s.f.link)} onClick={edit ? (e) => e.preventDefault() : undefined} onContextMenu={edit && s.type !== "services" ? pick : undefined}>{t(key, "span")}</a>
      {edit && <button type="button" className="ds-link" onClick={(e) => { e.stopPropagation(); edit.ink(s.id, key, e.clientX, e.clientY) }} aria-label="Button colours">Colour ▾</button>}
      {edit && s.type !== "services" && <button type="button" className="ds-link" onClick={pick} aria-label="Where this button goes">{s.f.link?.startsWith("svc:") ? "A service" : s.f.link?.startsWith("cat:") ? s.f.link.slice(4) : s.f.link?.startsWith("url:") ? "A web address" : ({ book: "Book", shop: "Shop", members: "Members" } as Record<string, string>)[s.f.link ?? ""] ?? "Goes to"} ▾</button>}
    </span>
  ) : null)
  const pic = (key: string, cls: string) => <Photo s={s} k={key} cls={cls} edit={edit} />
  const noPh = (key: string) => (s.f[`${key}_off`] === "1" || (!s.f[key] && !edit) ? " no-ph" : "")
  switch (s.type) {
    case "hero":
      return (
        <section className={"ds-hero" + noPh("photo")}>
          {pic("photo", "ds-hero-ph")}
          <div className="ds-hero-tx">{t("kicker", "span", "ds-k")}{t("title", "h1")}{t("line", "p", "ds-lead")}{btn("button")}</div>
        </section>
      )
    case "words":
      return <section className={`ds-words${s.f.view === "center" ? " center" : ""}`}>{t("kicker", "span", "ds-k")}{t("title", "h2")}{t("body", "p", "ds-body")}</section>
    case "split":
      if (s.f.view === "story") return <Story s={s} edit={edit} pic={pic} t={t} btn={btn} />
      return (
        <section className={`ds-split${s.f.view === "right" ? " flip" : ""}${s.f.morder === "words" ? " m-words" : ""}${noPh("photo")}`}>
          {pic("photo", "ds-split-ph")}
          <div>{t("kicker", "span", "ds-k")}{t("title", "h2")}{t("body", "p", "ds-body")}{btn("button")}</div>
        </section>
      )
    case "products":
      return (
        <section className={`ds-products${s.f.view === "wide" ? " wide" : ""}`}>
          <div className="ds-row">{t("kicker", "span", "ds-k")}{t("title", "h2")}</div>
          <div className="ds-grid">
            {(products.length ? products.slice(0, 4) : [1, 2, 3, 4].map((n) => ({ id: `p${n}`, title: "Your product", image: null, price: "$0.00" }))).map((p) => (
              <a key={p.id} className="ds-card" href={products.length ? `${shop}/${p.id}` : shop} onClick={edit ? (e) => e.preventDefault() : undefined}>
                <span className="ds-card-ph">{p.image ? <img src={p.image} alt="" loading="lazy" /> : null}</span>
                <b>{p.title}</b><small>{p.price}</small>
              </a>
            ))}
          </div>
          {edit && <p className="ds-note">Your products show here by themselves, from Shop › Products.</p>}
        </section>
      )
    case "services": {
      // She picks which groups this section shows, so "For him" can have a section of its own.
      const off = (s.f.hide_groups ?? "").split("|").filter(Boolean)
      const mine = services.filter((v) => !off.includes(v.category))
      const list: StudioService[] = mine.length ? mine : services.length ? [] : [1, 2, 3].map((n) => ({ id: `s${n}`, name: "Your service", category: "Services", time: "1h", price: "$0", desc: null as string | null, photo: null as string | null }))
      const view = s.f.view ?? "list"
      // More than one group: each group gets its name, which holds under the menu while its services pass beneath.
      const shown = list.slice(0, 12)
      const cats = [...new Set(shown.map((v) => v.category))]
      const groups: [string | null, typeof shown][] = services.length && cats.length > 1 ? cats.map((c) => [c, shown.filter((v) => v.category === c)]) : [[null, shown]]
      const grp = (render: (v: (typeof shown)[number], i: number) => React.ReactNode) => groups.map(([c, vs]) => <div key={c ?? "all"} className={c ? "ds-grp ds-grp-on" : "ds-grp"}>{c && <p className="ds-grp-n">{c}</p>}{vs.map((v) => render(v, shown.indexOf(v)))}</div>)
      const to = (v: StudioService) => (services.length ? `${book}/${v.id}` : book)
      const stop = edit ? (e: React.MouseEvent) => e.preventDefault() : undefined
      return (
        <section className={`ds-services v-${view}`}>
          <div className="ds-row">{t("kicker", "span", "ds-k")}{t("title", "h2")}{view === "split" && t("body", "p", "ds-body")}</div>
          {view === "stack" ? (
            // Stacked: the heading holds under the menu while each service slides up and settles over the one before.
            <div className="ds-stk">
              {grp((v) => (
                <a key={v.id} className="ds-stk-i" href={to(v)} onClick={stop}>
                  <div><span className="ds-stk-n">{v.name}</span><span className="ds-stk-m">{v.time} · {v.price}</span>{v.deposit && <span className="ds-dep">{v.deposit} non-refundable deposit to book</span>}</div>
                  {v.photo && <div className="ds-stk-ph"><img src={v.photo} alt="" loading="lazy" /></div>}
                  <div className="ds-stk-r">{v.desc && <p>{v.desc}</p>}<span className="ds-svc-b">Book</span></div>
                </a>
              ))}
            </div>
          ) : view === "accordion" ? (
            <div className="ds-acc">
              {grp((v, i) => (
                <details key={v.id} className="ds-acc-i" open={i === 0}>
                  <summary><span className="ds-svc-n">{v.name}</span><span className="ds-svc-p">{v.price}</span><span className="ds-acc-x" aria-hidden /></summary>
                  <div className={"ds-acc-b" + (v.photo ? " has-ph" : "")}>
                    <div><p className="ds-stk-m">{v.time} · {v.price}</p>{v.deposit && <span className="ds-dep">{v.deposit} non-refundable deposit to book</span>}</div>
                    {v.photo ? <div className="ds-stk-ph"><img src={v.photo} alt="" loading="lazy" /></div> : <span />}
                    <div className="ds-stk-r">{v.desc && <p>{v.desc}</p>}<a className="ds-btn" href={to(v)} onClick={stop}>Book this</a></div>
                  </div>
                </details>
              ))}
            </div>
          ) : (
            <div className="ds-svc-list">
              {grp((v) => (
                <a key={v.id} className="ds-svc" href={to(v)} onClick={stop}>
                  <span className="ds-svc-n">{v.name}<small>{v.time}{view === "split" && v.desc ? ` · ${v.desc}` : ""}</small></span>
                  <span className="ds-svc-p">{v.price}{v.deposit && <small className="ds-dep">{v.deposit} non-refundable deposit</small>}</span>
                  <span className="ds-svc-b">Book</span>
                </a>
              ))}
            </div>
          )}
          {btn("button")}
          {edit && <p className="ds-note">Your services show here by themselves, from Booking › Services. Each one books straight in.</p>}
        </section>
      )
    }
    case "gallery":
      return <Gallery s={s} edit={edit} pic={pic} t={t} />
    case "quote":
      return <section className="ds-quote">{t("quote", "blockquote")}{t("by", "span", "ds-k")}</section>
    case "closing":
      return <section className="ds-close">{t("title", "h2")}{btn("button")}</section>
  }
}

// Words they click and type into. Empty words disappear from the live page.
function T({ s, k, tag: Tag, cls, edit }: { s: Section; k: string; tag: "h1" | "h2" | "p" | "span" | "blockquote"; cls: string; edit?: Edit }) {
  // The phone keeps its own words, place and colour once she changes them there; until then it follows the computer.
  const ph = !!edit?.phone
  // The move handle (⠿) once got saved into the words; never show it.
  // Safari types "sticky" spaces (no-break spaces) while editing; on the page they stop words from wrapping, so they're read as ordinary spaces.
  const dv = (s.f[k] ?? "").replace(/⠿\s*/g, "").replace(/\u00A0/g, " ")
  const mv = s.f[`${k}_m`]?.replace(/⠿\s*/g, "").replace(/\u00A0/g, " ")
  const v = ph ? (mv ?? dv) : dv
  const ink = s.f[`${k}_ink`], mink = s.f[`${k}_mink`]
  const xy = (p: string) => (s.f[p] ? s.f[p].split(",").map(Number) : null)
  const dxy = xy(`${k}_xy`), mxy = xy(`${k}_mxy`)
  const [dx, dy] = (ph ? mxy ?? dxy : dxy) ?? [0, 0]
  // How wide the words run, as a share of the page (cqw). The phone keeps its own once she changes it there.
  const dw = s.f[`${k}_w`] ? Number(s.f[`${k}_w`]) : null, mw = s.f[`${k}_mw`] ? Number(s.f[`${k}_mw`]) : null
  // How big the words are, as a share of their usual size. The phone keeps its own once she changes it there.
  // Which way the words line up: left, centre or right. The phone keeps its own once she changes it there.
  const al = s.f[`${k}_al`], mal = s.f[`${k}_mal`]
  const fs = s.f[`${k}_fs`] ? Number(s.f[`${k}_fs`]) / 100 : null, mfs = s.f[`${k}_mfs`] ? Number(s.f[`${k}_mfs`]) / 100 : null
  const style = ink || mink || dxy || mxy ? ({ ...(ink ? { color: ink } : {}), ...(mink ? { "--mtc": mink } : {}), ...(dxy ? { transform: `translate(${dxy[0]}cqw, ${dxy[1]}cqw)` } : {}), ...(mxy ? { "--mtx": `${mxy[0]}cqw`, "--mty": `${mxy[1]}cqw` } : {}) } as React.CSSProperties) : undefined
  const wstyle = { ...(style ?? {}), ...(dw ? { width: `${+(dw * (fs ?? 1)).toFixed(2)}cqw`, maxWidth: "none" } : {}), ...(mw ? { "--mtw": `${+(mw * (mfs ?? fs ?? 1)).toFixed(2)}cqw` } : {}), ...(al ? { textAlign: al as "left" | "center" | "right" } : {}), ...(mal ? { "--mal": mal } : {}) } as React.CSSProperties
  const pc = [mink && "ds-tc-m", mxy && "ds-tm-m", mw && "ds-tw-m", mal && "ds-al-m"].filter(Boolean).join(" ")
  const start = useRef<{ x: number; y: number; dx: number; dy: number; w: number } | null>(null)
  const wide = useRef<{ x: number; w: number; page: number } | null>(null)
  // Word size scales only the letters, inside the box, so the box keeps the width she gave it on every browser.
  const zi = (c: React.ReactNode) => fs || mfs ? <span className={"ds-zi" + (mfs ? " ds-fs-m" : "")} style={{ ...(fs ? { zoom: fs } : {}), ...(mfs ? { "--mfs": mfs } : {}) } as React.CSSProperties}>{c}</span> : c
  if (!edit) {
    if (mv === undefined || mv === dv) return dv ? <Tag className={[cls, pc].filter(Boolean).join(" ") || undefined} style={wstyle}>{zi(dv)}</Tag> : null
    // Different words on phones: both are on the page, and the screen size picks one.
    return <Tag className={[cls, pc, !dv && "ds-only-m", !mv && "ds-only-d"].filter(Boolean).join(" ") || undefined} style={wstyle}>{zi(<><span className="ds-dk">{dv}</span><span className="ds-mb">{mv}</span></>)}</Tag>
  }
  // Grab the little handle beside the words to move them around the section. Double-click it to put them back.
  const grip = (
    <span className="ds-move" contentEditable={false} title="Drag to move these words · double-click to put them back"
      onPointerDown={(e) => { e.preventDefault(); e.stopPropagation(); const w = ((e.currentTarget as HTMLElement).closest(".ds-wrap") as HTMLElement).offsetWidth; start.current = { x: e.clientX, y: e.clientY, dx, dy, w }; (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId) }}
      onPointerMove={(e) => { const st = start.current; if (!st) return; const nx = Math.max(-90, Math.min(90, st.dx + ((e.clientX - st.x) / st.w) * 100)); const ny = Math.max(-200, Math.min(200, st.dy + ((e.clientY - st.y) / st.w) * 100)); (e.currentTarget.parentElement as HTMLElement).style.transform = `translate(${nx}cqw, ${ny}cqw)`; (e.currentTarget as HTMLElement).dataset.xy = `${nx.toFixed(1)},${ny.toFixed(1)}` }}
      onPointerUp={(e) => { const xy = (e.currentTarget as HTMLElement).dataset.xy; start.current = null; if (xy) edit.set(s.id, `${k}_xy`, xy) }}
      onDoubleClick={(e) => { e.stopPropagation(); edit.set(s.id, `${k}_xy`, "") }}>⠿</span>
  )
  // Drag the edge on the right to make the box of words wider or narrower. Double-click it to put it back.
  const wkey = ph ? `${k}_mw` : `${k}_w`
  const sizer = (
    <span className="ds-wgrip" contentEditable={false} title="Drag to make the words wider or narrower · double-click to put it back"
      onPointerDown={(e) => { e.preventDefault(); e.stopPropagation(); const box = (e.currentTarget as HTMLElement).parentElement as HTMLElement; const page = (box.closest(".ds-wrap") as HTMLElement).offsetWidth; wide.current = { x: e.clientX, w: box.offsetWidth, page }; (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId) }}
      onPointerMove={(e) => { const st = wide.current; if (!st) return; const box = (e.currentTarget as HTMLElement).parentElement as HTMLElement; const cq = Math.max(12, Math.min(96, ((st.w + e.clientX - st.x) / st.page) * 100)); box.style.width = `${cq}cqw`; box.style.maxWidth = "none"; box.dataset.w = String(Math.round((cq / ((ph ? mfs ?? fs : fs) ?? 1)) * 10) / 10) }}
      onPointerUp={(e) => { const box = (e.currentTarget as HTMLElement).parentElement as HTMLElement; wide.current = null; if (box.dataset.w) edit.set(s.id, wkey, box.dataset.w) }}
      onDoubleClick={(e) => { e.stopPropagation(); edit.set(s.id, wkey, "") }} />
  )
  return (
    <Tag
      key={`${s.id}-${k}-${v}-${ph}-${s.f[`${k}_xy`] ?? ""}-${s.f[`${k}_mxy`] ?? ""}-${s.f[wkey] ?? ""}`}
      className={`${cls} ds-edit ds-movable ${pc}`}
      style={wstyle}
      title="Right-click (or press and hold) to change its colour"
      onContextMenu={(e) => { e.preventDefault(); e.stopPropagation(); edit.ink(s.id, k, e.clientX, e.clientY) }}
      contentEditable
      suppressContentEditableWarning
      data-empty={v ? undefined : "1"}
      data-placeholder={`Add ${k === "kicker" ? "a small word" : k}`}
      onBlur={(e) => { const nv = (e.currentTarget as HTMLElement).innerText.replace(/⠿\s*/g, "").replace(/\u200B/g, "").replace(/\u00A0/g, " ").replace(/\n{3,}/g, "\n\n").trim(); if (nv !== v) edit.set(s.id, k, nv) }}
      onKeyDown={(e) => { if (e.key === "Enter" && Tag !== "p" && Tag !== "blockquote") { e.preventDefault(); (e.currentTarget as HTMLElement).blur() } }}
    >
      {grip}{zi(v || "\u200B")}{sizer}
    </Tag>
  )
}

// Their photos, shown as they are. In the editor, tap to change.
// A row of photos, edge to edge, that drifts along by itself. Arrows on each side to go back or forward.
function Gallery({ s, edit, pic, t }: { s: Section; edit?: Edit; pic: (k: string, cls: string) => React.ReactNode; t: (k: string, tag?: "h1" | "h2" | "p" | "span" | "blockquote", cls?: string) => React.ReactNode }) {
  const row = useRef<HTMLDivElement>(null)
  const paused = useRef(false)
  const keys = Array.from({ length: 8 }, (_, i) => `photo${i + 1}`)
  const off = (k: string) => s.f[`${k}_off`] === "1"
  const shown = edit ? keys.filter((k) => !off(k)) : keys.filter((k) => s.f[k] && !off(k))
  const back = edit ? keys.find(off) : undefined
  useEffect(() => {
    if (edit) return
    const id = setInterval(() => {
      const el = row.current
      if (!el || paused.current || matchMedia("(prefers-reduced-motion: reduce)").matches) return
      if (el.scrollLeft + el.clientWidth >= el.scrollWidth - 4) el.scrollTo({ left: 0, behavior: "smooth" })
      else el.scrollBy({ left: el.clientWidth * 0.5, behavior: "smooth" })
    }, 4200)
    return () => clearInterval(id)
  }, [edit])
  const go = (d: number) => row.current?.scrollBy({ left: d * (row.current.clientWidth * 0.6), behavior: "smooth" })
  return (
    <section className="ds-gallery">
      {(s.f.title || s.f.kicker || edit) && <div className="ds-row ds-gal-h">{t("kicker", "span", "ds-k")}{t("title", "h2")}</div>}
      <div className="ds-gal-rail" onPointerEnter={() => (paused.current = true)} onPointerLeave={() => (paused.current = false)}>
        <button type="button" className="ds-arw prev" aria-label="Back" onClick={() => go(-1)}><svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden><path d="M15 5l-7 7 7 7" /></svg></button>
        <div className="ds-gal" ref={row}>
          {shown.map((k) => <div key={k} className={"ds-gal-i" + (s.f[k] ? "" : " empty")}>{pic(k, "ds-gal-ph")}</div>)}
        </div>
        <button type="button" className="ds-arw next" aria-label="Forward" onClick={() => go(1)}><svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden><path d="M9 5l7 7-7 7" /></svg></button>
      </div>
      {back && <button type="button" className="ds-ph-add" onClick={() => edit!.photo(s.id, back)}>+ Add photo</button>}
      {edit && <p className="ds-note" style={{ padding: "0 clamp(24px,5cqw,72px)" }}>Add up to eight photos. Empty spots don&rsquo;t show on your page. It moves by itself; the arrows go back and forward.</p>}
    </section>
  )
}

function Ico({ k }: { k: string }) {
  const p: Record<string, React.ReactNode> = {
    home: <path d="M3 10.5 12 3l9 7.5M5 9v11h14V9" />,
    book: <><rect x="3.5" y="5" width="17" height="15" rx="1" /><path d="M3.5 9.5h17M8 3v4M16 3v4" /></>,
    shop: <><path d="M5 8h14l-1 12H6L5 8Z" /><path d="M9 8V6a3 3 0 0 1 6 0v2" /></>,
    members: <><circle cx="9" cy="9" r="3" /><path d="M3.5 19c.8-3 3-4.5 5.5-4.5s4.7 1.5 5.5 4.5" /><circle cx="17" cy="8" r="2.3" /><path d="M16 13.6c2.4 0 4 1.3 4.6 3.9" /></>,
    more: <path d="M4 7h16M4 12h16M4 17h16" />,
  }
  return <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" aria-hidden>{p[k]}</svg>
}

// Drag the line at the bottom of a section to make it taller or shorter. Double-click to go back to its own size.
function Resize({ id, has, size }: { id: string; has: boolean; size: Edit["size"] }) {
  const start = useRef<{ y: number; h: number; w: number } | null>(null)
  return (
    <div className="ds-resize" title="Drag to resize · double-click to reset" onDoubleClick={() => size(id, undefined)}
      onPointerDown={(e) => { const sec = (e.currentTarget.parentElement as HTMLElement); const w = (sec.closest(".ds-wrap") as HTMLElement).offsetWidth; start.current = { y: e.clientY, h: sec.offsetHeight, w }; e.currentTarget.setPointerCapture(e.pointerId) }}
      onPointerMove={(e) => { const st = start.current; if (!st) return; size(id, Math.max(8, Math.min(300, ((st.h + e.clientY - st.y) / st.w) * 100))) }}
      onPointerUp={() => { start.current = null }}>
      <span>{has ? "Drag to resize · double-click to reset" : "Drag to resize"}</span>
    </div>
  )
}

// Water: the photo drawn again on top by the graphics card, each point nudged by slow waves, like light moving on the surface.
// Done in one smooth pass for the whole photo, so there are no rows, strips or seams. If the device can't, the still photo shows.
const WATER_FS = `precision mediump float;
uniform sampler2D t; uniform vec2 res, img, pos; uniform float time, amp, d;
void main() {
  vec2 p = vec2(gl_FragCoord.x, res.y - gl_FragCoord.y);
  float dx = amp * (0.65 * sin(p.y / (38.0 * d) + time * 1.1) + 0.35 * sin(p.y / (17.0 * d) - time * 1.7));
  float dy = amp * 0.45 * sin(p.x / (64.0 * d) + time * 0.8);
  float k = max(res.x / img.x, res.y / img.y);
  vec2 s = res / k, off = (img - s) * pos;
  gl_FragColor = texture2D(t, clamp((off + (p + vec2(dx, dy)) / k) / img, 0.0, 1.0));
}`
function Water({ src }: { src: string }) {
  const ref = useRef<HTMLCanvasElement>(null)
  const [ok, setOk] = useState(false)
  useEffect(() => {
    const c = ref.current
    if (!c || matchMedia("(prefers-reduced-motion: reduce)").matches) return
    const gl = c.getContext("webgl", { premultipliedAlpha: false, antialias: false })
    if (!gl) return
    const sh = (type: number, src: string) => { const x = gl.createShader(type)!; gl.shaderSource(x, src); gl.compileShader(x); return x }
    const prog = gl.createProgram()!
    gl.attachShader(prog, sh(gl.VERTEX_SHADER, "attribute vec2 a; void main(){ gl_Position = vec4(a, 0.0, 1.0); }"))
    gl.attachShader(prog, sh(gl.FRAGMENT_SHADER, WATER_FS))
    gl.linkProgram(prog)
    if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) return
    gl.useProgram(prog)
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer())
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW)
    const loc = gl.getAttribLocation(prog, "a")
    gl.enableVertexAttribArray(loc); gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0)
    const u = (n: string) => gl.getUniformLocation(prog, n)
    let raf = 0, seen = false, ready = false, dead = false
    const img = new Image()
    img.crossOrigin = "anonymous"
    img.onload = () => {
      if (dead) return
      try {
        gl.bindTexture(gl.TEXTURE_2D, gl.createTexture())
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE)
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR)
        gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, img)
        if (gl.getError() !== gl.NO_ERROR) return
        ready = true; setOk(true)
        if (seen && !raf) raf = requestAnimationFrame(draw)
      } catch { /* the photo can't be used this way here; the still photo stays */ }
    }
    img.src = src
    const io = new IntersectionObserver(([e]) => { seen = e.isIntersecting; if (seen && ready && !raf) raf = requestAnimationFrame(draw) })
    io.observe(c)
    function draw(t: number) {
      raf = 0
      if (!seen || !ready || !gl) return
      const box = c!.parentElement!.getBoundingClientRect()
      const d = Math.min(devicePixelRatio || 1, 2)
      const W = Math.max(1, Math.round(box.width * d)), H = Math.max(1, Math.round(box.height * d))
      if (c!.width !== W || c!.height !== H) { c!.width = W; c!.height = H }
      gl.viewport(0, 0, W, H)
      // The same crop the photo uses (cover, at her chosen point), read from the photo itself so phones get their own point.
      const pos = (getComputedStyle(c!.previousElementSibling as Element).objectPosition || "50% 50%").split(" ").map((x) => parseFloat(x) / 100)
      gl.uniform2f(u("res"), W, H); gl.uniform2f(u("img"), img.naturalWidth, img.naturalHeight)
      gl.uniform2f(u("pos"), Number.isFinite(pos[0]) ? pos[0] : 0.5, Number.isFinite(pos[1]) ? pos[1] : 0.5)
      gl.uniform1f(u("time"), t / 1000); gl.uniform1f(u("amp"), 2.6 * d); gl.uniform1f(u("d"), d)
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4)
      raf = requestAnimationFrame(draw)
    }
    return () => { dead = true; io.disconnect(); cancelAnimationFrame(raf) }
  }, [src])
  return <canvas ref={ref} className="ds-water" style={ok ? undefined : { opacity: 0 }} aria-hidden />
}

// A photo fills its frame. She can move it so the right part shows, once for computers and once for phones.
// A video in a photo spot: plays on its own, round and round, with no sound until a visitor taps the speaker.
const isVideo = (v: string) => /\.(mp4|webm|mov|m4v)(\?|$)/i.test(v)
function Clip({ src }: { src: string }) {
  const ref = useRef<HTMLVideoElement>(null)
  const [sound, setSound] = useState(false)
  return (
    <>
      <video ref={ref} className="ds-vid" src={src} autoPlay muted loop playsInline preload="metadata" />
      <button type="button" className="ds-sound" aria-label={sound ? "Turn sound off" : "Turn sound on"} onClick={(e) => { e.stopPropagation(); const v = ref.current; if (!v) return; v.muted = sound; setSound(!sound); if (!sound) v.play().catch(() => {}) }}>
        <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="1.5" aria-hidden><path d="M4 9.5h3.5L12 6v12l-4.5-3.5H4z" />{sound ? <path d="M15.5 9a4.5 4.5 0 0 1 0 6M18 6.5a8 8 0 0 1 0 11" /> : <path d="M16 9.5l5 5M21 9.5l-5 5" />}</svg>
      </button>
    </>
  )
}

function Photo({ s, k, cls, edit }: { s: Section; k: string; cls: string; edit?: Edit }) {
  const v = s.f[k]
  const [moving, setMoving] = useState(false)
  const [menu, setMenu] = useState(false)
  const down = useRef(false)
  const pos = s.f[`${k}_pos`] || "50% 50%"
  const mpos = s.f[`${k}_mpos`] || pos
  const key = edit?.phone ? `${k}_mpos` : `${k}_pos`
  // How big the photo sits in its frame: 100 fills it, more zooms in. Phones keep their own once changed there.
  const zoom = Number(s.f[`${k}_zoom`] || 100), mzoom = Number(s.f[`${k}_mzoom`] || zoom)
  const zkey = edit?.phone ? `${k}_mzoom` : `${k}_zoom`
  const fx = s.f[`${k}_fx`] as "zoom" | "drift" | "water" | undefined
  // A shade over the photo so the words on it stand out, and an optional colour look. Only when she picks them.
  const dim = Number(s.f[`${k}_dim`] || 0)
  const tone = s.f[`${k}_tone`] as "cine" | "warm" | "mono" | undefined
  const at = (e: React.PointerEvent) => {
    const r = (e.currentTarget as HTMLElement).getBoundingClientRect()
    const x = Math.round(Math.max(0, Math.min(100, ((e.clientX - r.left) / r.width) * 100)))
    const y = Math.round(Math.max(0, Math.min(100, ((e.clientY - r.top) / r.height) * 100)))
    edit!.set(s.id, key, `${x}% ${y}%`)
  }
  // Removed, or never filled: the spot isn't on her page at all. While editing, a small button brings it back.
  if (s.f[`${k}_off`] === "1" || (!v && !edit)) return edit && s.f[`${k}_off`] === "1" ? <button type="button" className="ds-ph-add" onClick={() => edit.photo(s.id, k)}>+ Add photo</button> : null
  return (
    <div className={cls + (moving ? " ds-moving" : "") + (fx ? ` fx-${fx}` : "") + (tone ? ` tone-${tone}` : "") + (tone || dim ? " ph-f" : "")} style={{ "--pos": pos, "--mpos": mpos, "--zoom": zoom / 100, "--mzoom": mzoom / 100, ...(dim ? { "--dimb": 1 - dim / 100 } : {}) } as React.CSSProperties}>
      {v ? (isVideo(v) ? <Clip src={v} /> : <img src={v} alt="" />) : <span className="ds-ph-empty" />}
      {v && fx === "water" && !isVideo(v) && <Water src={v} />}
      {edit && moving && v && (
        <div className="ds-mover" onPointerDown={(e) => { down.current = true; (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId); at(e) }} onPointerMove={(e) => down.current && at(e)} onPointerUp={() => { down.current = false }}>
          <span>Drag to the part that should show{edit.phone ? " on phones" : " on computers"}</span>
          <label className="ds-zoom" onPointerDown={(e) => e.stopPropagation()}>Size
            <input type="range" min={100} max={250} step={5} defaultValue={edit.phone ? mzoom : zoom} onChange={(e) => { const box = (e.currentTarget.closest(`.${cls.split(" ")[0]}`) as HTMLElement | null); box?.style.setProperty(edit.phone ? "--mzoom" : "--zoom", String(Number(e.currentTarget.value) / 100)) }} onPointerUp={(e) => edit.set(s.id, zkey, (e.currentTarget as HTMLInputElement).value === "100" ? "" : (e.currentTarget as HTMLInputElement).value)} onKeyUp={(e) => edit.set(s.id, zkey, (e.currentTarget as HTMLInputElement).value)} />
          </label>
        </div>
      )}
      {edit && (
        <div className="ds-ph-btns">
          {!v ? <button type="button" className="ds-ph-btn" onClick={() => edit.photo(s.id, k)}>Add a photo or video</button>
            : moving ? <button type="button" className="ds-ph-btn" onClick={() => setMoving(false)}>Done</button>
            : <>
              <button type="button" className="ds-ph-btn" aria-expanded={menu} onClick={() => setMenu((m) => !m)}>{isVideo(v) ? "Video" : "Photo"} <span aria-hidden>▾</span></button>
              {menu && <>
                <span className="ds-ph-shade" onClick={() => setMenu(false)} />
                <div className="ds-ph-menu" role="menu">
                  <button type="button" role="menuitem" onClick={() => { setMenu(false); edit.photo(s.id, k) }}>{isVideo(v) ? "Change video" : "Change photo"}</button>
                  <button type="button" role="menuitem" onClick={() => { setMenu(false); setMoving(true) }}>{edit.phone ? "Move it for phones" : "Move it"}</button>
                  {!isVideo(v) && <>
                    <p>Motion</p>
                    {([["", "Still photo"], ["zoom", "Slow zoom"], ["drift", "Gentle drift"], ["water", "Water ripple"]] as const).map(([val, label]) => (
                      <button key={label} type="button" role="menuitem" className={(fx ?? "") === val ? "on" : ""} onClick={() => { setMenu(false); edit.set(s.id, `${k}_fx`, val) }}>{label}</button>))}
                  </>}
                  <p>Darken</p>
                  {([["", "None"], ["20", "A little"], ["40", "More"], ["60", "Most"]] as const).map(([val, label]) => (
                    <button key={label} type="button" role="menuitem" className={(s.f[`${k}_dim`] ?? "") === val ? "on" : ""} onClick={() => { setMenu(false); edit.set(s.id, `${k}_dim`, val) }}>{label}</button>))}
                  <p>Filter</p>
                  {([["", "None"], ["cine", "Cinematic"], ["warm", "Warm"], ["mono", "Black and white"]] as const).map(([val, label]) => (
                    <button key={label} type="button" role="menuitem" className={(tone ?? "") === val ? "on" : ""} onClick={() => { setMenu(false); edit.set(s.id, `${k}_tone`, val) }}>{label}</button>))}
                  <button type="button" role="menuitem" className="rm" onClick={() => { setMenu(false); edit.set(s.id, `${k}_off`, "1") }}>Remove</button>
                </div>
              </>}
            </>}
        </div>
      )}
    </div>
  )
}

const CSS = `
.ds-wrap{container:ds/inline-size}
.ds{--bg:#FFFFFF;--ink:#22201D;--mute:#8B867E;--line:#E7E4DF;--accent:#22201D;--btn-ink:#fff;--head:"Cormorant Garamond",Georgia,serif;--body:Jost,system-ui,sans-serif;--hw:400;--case:none;--track:0;--pad:clamp(56px,9cqw,140px);background:var(--bg);color:var(--ink);font:400 16px/1.65 var(--body);min-height:100vh}
.ds.v-cinematic{--bg:#141312;--ink:#F3EFE8;--mute:#9D978D;--line:#2E2B28;--accent:#F3EFE8;--btn-ink:#141312;--hw:400}
.ds.v-minimalist{--bg:#FFFFFF;--ink:#1A1A1A;--mute:#8A8A8A;--line:#ECECEC;--accent:#1A1A1A;--head:Jost,system-ui,sans-serif;--hw:300;--case:uppercase;--track:.06em}
.ds *{box-sizing:border-box}
.ds a{color:inherit;text-decoration:none}
.ds h1,.ds h2{font-family:var(--head);font-weight:var(--hw);text-transform:var(--case);letter-spacing:var(--track);margin:0}
.ds h1{font-size:clamp(44px,6.4cqw,104px);line-height:1.02}
.ds h2{font-size:clamp(32px,3.6cqw,56px);line-height:1.08}
.ds p{margin:0}
.ds .ds-k{display:block;font:400 11px var(--body);letter-spacing:.24em;text-transform:uppercase;color:var(--mute);margin-bottom:18px}
.ds .ds-lead{font-size:clamp(17px,1.4cqw,21px);color:var(--mute);margin-top:22px;max-width:520px}
.ds .ds-body{margin-top:22px;max-width:600px;color:var(--ink);opacity:.86;white-space:pre-line}
.ds .ds-btn{display:inline-block;margin-top:34px;background:var(--accent);color:var(--btn-ink);padding:16px 30px;font:500 11.5px var(--body);letter-spacing:.24em;text-transform:uppercase}
.ds .ds-mute{color:var(--mute)}
.ds-top{position:sticky;top:var(--ds-stick,0px);z-index:15;height:84px;display:flex;justify-content:space-between;align-items:center;padding:0 clamp(24px,5cqw,72px);color:var(--m-ink);transition:background .35s,color .35s,box-shadow .35s}
.ds-top.bar{background:var(--m-bg);box-shadow:0 1px 0 color-mix(in srgb,var(--m-ink) 12%,transparent)}
.ds-top.bar.frost{background:color-mix(in srgb,var(--m-bg) 58%,transparent);-webkit-backdrop-filter:blur(18px) saturate(1.3);backdrop-filter:blur(18px) saturate(1.3)}
.ds-top.over:not(.bar){background:transparent}
.ds-top.over:not(.bar).frost{background:color-mix(in srgb,#fff 6%,transparent);-webkit-backdrop-filter:blur(10px);backdrop-filter:blur(10px)}
.ds-top.over{margin-bottom:-84px}
.ds-top.over:not(.bar){text-shadow:0 1px 18px rgba(0,0,0,.28)}
.ds.editing .ds-top{cursor:pointer}
.ds.editing .ds-top:hover{outline:1px dashed color-mix(in srgb,var(--m-ink) 45%,transparent);outline-offset:-6px}
.ds-btn-wrap{display:inline-flex;align-items:flex-end;gap:10px;flex-wrap:wrap}
.ds-link{margin-top:34px;border:1px solid color-mix(in srgb,var(--ink) 30%,transparent);background:transparent;color:var(--ink);border-radius:999px;padding:8px 12px;font:400 11px var(--body);letter-spacing:.08em;cursor:pointer}
.ds-services{padding:var(--pad) clamp(24px,5cqw,72px)}
.ds-services.v-split{display:grid;grid-template-columns:minmax(0,.8fr) minmax(0,1.2fr);gap:clamp(32px,6cqw,110px);align-items:start}
.ds-services.v-split .ds-row{display:block;position:sticky;top:calc(var(--ds-stick,0px) + 84px + 26px)}
.ds-services.v-split>.ds-btn-wrap{grid-column:2}
.ds-services.v-stack{padding-top:clamp(40px,5cqw,80px)}
.ds-services.v-stack .ds-row{position:sticky;top:calc(var(--ds-stick,0px) + 84px);z-index:6;background:var(--bg);display:flex;align-items:baseline;gap:18px;padding:18px 0;margin:0}
.ds-services.v-stack .ds-row .ds-k{margin:0}
.ds-services.v-stack .ds-row h2{font-size:clamp(16px,1.3cqw,19px);font-family:var(--body);letter-spacing:0;text-transform:none}
.ds-stk-i{position:sticky;top:calc(var(--ds-stick,0px) + 84px + 62px);display:grid;grid-template-columns:minmax(0,1fr) minmax(240px,30%);gap:40px;min-height:min(62vh,640px);padding:clamp(20px,2cqw,30px) 0 60px;background:var(--bg);border-top:1px solid var(--ink)}

.ds-stk-n{display:block;font:var(--hw) clamp(36px,4.4cqw,72px)/1.05 var(--head);text-transform:var(--case);letter-spacing:var(--track)}
.ds-stk-m{display:block;margin-top:14px;font:400 13px/1.6 ui-monospace,"SF Mono",Menlo,monospace;letter-spacing:.06em;text-transform:uppercase;color:var(--mute)}
.ds-stk-i:has(.ds-stk-ph){grid-template-columns:minmax(0,1fr) minmax(200px,26%) minmax(220px,26%)}
.ds-stk-ph{position:relative;aspect-ratio:4/5;overflow:hidden;border-radius:var(--img-r,0);align-self:start}
.ds-stk-ph img{position:absolute;inset:0;width:100%;height:100%;object-fit:cover}
.ds-stk-r p{margin:0 0 22px;font-size:clamp(15px,1.15cqw,18px);line-height:1.6}
.ds-services.v-stack>.ds-btn-wrap{margin-top:30px}
@container ds (max-width:699px){.ds-acc-b{grid-template-columns:1fr;min-height:0;gap:18px}.ds-acc-b>span:empty{display:none}.ds-stk-i,.ds-stk-i:has(.ds-stk-ph){grid-template-columns:1fr;gap:18px;min-height:56vh}.ds-stk-ph{aspect-ratio:4/3}.ds-services.v-stack .ds-row{flex-wrap:wrap;gap:4px 12px}}
.ds-services.v-accordion .ds-row{position:sticky;top:calc(var(--ds-stick,0px) + 84px);z-index:6;background:var(--bg);padding:20px 0 18px;margin:0}
.ds-acc{border-top:1px solid var(--line)}
.ds-dep{display:block;margin-top:6px;font:400 12.5px/1.5 var(--body);color:var(--mute);letter-spacing:.02em;text-transform:none}
.ds-svc-p .ds-dep{text-align:right;margin-top:2px;font-size:11.5px}
.ds-grp-n{margin:0;padding:16px 0 14px;font:400 11px/1.4 var(--body);letter-spacing:.24em;text-transform:uppercase;color:var(--mute);background:var(--bg)}
.ds-grp+.ds-grp .ds-grp-n{margin-top:clamp(24px,3cqw,48px)}
.v-stack .ds-grp-n,.v-accordion .ds-grp-n{position:sticky;top:calc(var(--ds-stick,0px) + 84px + 62px);z-index:5;margin-top:0!important}
.v-stack .ds-grp-on .ds-stk-i{top:calc(var(--ds-stick,0px) + 84px + 62px + 46px)}
.ds-acc-i{border-bottom:1px solid var(--line)}
.ds-acc-i summary{list-style:none;display:grid;grid-template-columns:minmax(0,1fr) auto 28px;gap:24px;align-items:center;padding:clamp(30px,3.4cqw,52px) 0;cursor:pointer}
.ds-acc-i summary::-webkit-details-marker{display:none}
.ds-acc-i .ds-svc-n{font-size:clamp(24px,2.6cqw,40px)}
.ds-acc-x{position:relative;width:18px;height:18px}.ds-acc-x::before,.ds-acc-x::after{content:"";position:absolute;left:0;right:0;top:50%;border-top:1px solid currentColor;transition:transform .35s}.ds-acc-x::after{transform:rotate(90deg)}
.ds-acc-i[open] .ds-acc-x::after{transform:rotate(0)}
.ds-acc-b{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1fr) minmax(240px,30%);gap:clamp(24px,4cqw,64px);align-items:start;min-height:min(46vh,460px);padding:0 0 clamp(48px,5cqw,90px);animation:ds-open .45s ease}
.ds-acc-b .ds-stk-m{margin-top:0}
.ds-acc-b .ds-btn{margin-top:4px}
@keyframes ds-open{from{opacity:0;transform:translateY(-6px)}}
.ds-words.center{text-align:center;margin:0 auto}.ds-words.center .ds-body{margin-left:auto;margin-right:auto}
.ds-split.flip>:first-child{order:2}
/* On phones the photo comes first, whichever side it sits on a computer, unless she picks words first. */
@container ds (max-width:699px){.ds-split.flip>:first-child{order:0}.ds-split.m-words>:first-child{order:2}}
.ds-products.wide .ds-grid{grid-template-columns:repeat(2,minmax(0,1fr))}
@container ds (max-width:699px){.ds-services.v-split{grid-template-columns:1fr}.ds-services.v-split .ds-row{position:static}.ds-services.v-split>.ds-btn-wrap{grid-column:1}}
.ds-svc-list{border-top:1px solid var(--ink)}
.ds-svc{display:grid;grid-template-columns:minmax(0,1fr) auto auto;gap:24px;align-items:center;padding:22px 0;border-bottom:1px solid var(--line)}
.ds-svc-n{font:400 clamp(20px,1.8cqw,26px)/1.2 var(--head)}.ds-svc-n small{display:block;font:400 12.5px var(--body);color:var(--mute);margin-top:4px}
.v-minimalist .ds-svc-n{font:400 16px var(--body)}
.ds-svc-p{font:400 20px var(--head)}
.ds-svc-b{font:500 11px var(--body);letter-spacing:.22em;text-transform:uppercase;border-bottom:1px solid currentColor;padding-bottom:3px}
.ds-mark{font:400 22px var(--head);letter-spacing:.2em;text-transform:uppercase}
.ds-mark img{height:40px;width:auto;display:block}
.ds-top nav{display:flex;gap:28px;font-size:12px;letter-spacing:.18em;text-transform:uppercase}
.ds-hero{display:grid;grid-template-columns:minmax(0,1.1fr) minmax(0,1fr);min-height:82vh;align-items:center}
.ds-hero-ph{height:100%;min-height:60vh;position:relative;overflow:hidden}
.ds-hero-tx{padding:var(--pad) clamp(24px,6cqw,96px)}
.v-cinematic .ds-hero{grid-template-columns:1fr;position:relative;min-height:92vh}
.v-cinematic .ds-hero-ph{position:absolute;inset:0}
.v-cinematic .ds-hero-ph img{filter:none}
.v-cinematic .ds-hero-tx{position:relative;align-self:end;padding-bottom:12vh;text-shadow:0 1px 24px rgba(0,0,0,.35)}
.ds-top.over + div .ds-hero-tx{padding-top:calc(var(--pad) + 84px)}
.v-minimalist .ds-hero{grid-template-columns:1fr;min-height:0}
.v-minimalist .ds-hero-tx{order:-1;text-align:center;padding-bottom:56px}
.v-minimalist .ds-hero-tx .ds-lead{margin-inline:auto}
.v-minimalist .ds-hero-ph{min-height:70vh;margin:0 clamp(24px,5cqw,72px)}
.ds-hero-ph img,.ds-split-ph img{width:100%;height:100%;object-fit:cover;display:block;position:absolute;inset:0}
.ds-ph-empty{position:absolute;inset:0;background:color-mix(in srgb,var(--ink) 8%,var(--bg))}
.ds-words{padding:var(--pad) clamp(24px,8cqw,160px);max-width:1200px}
.v-minimalist .ds-words,.ds-quote,.ds-close{text-align:center;margin-inline:auto}
.v-minimalist .ds-words .ds-body{margin-inline:auto}
.ds-split{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1fr);gap:clamp(32px,6cqw,110px);align-items:center;padding:var(--pad) clamp(24px,5cqw,72px)}
.ds-split-ph{position:relative;aspect-ratio:4/5;overflow:hidden}
.ds-products{padding:var(--pad) clamp(24px,5cqw,72px)}
.ds-row{margin-bottom:44px}
.ds-grid{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:34px 26px}
.ds-card{display:block}
.ds-card-ph{display:block;position:relative;aspect-ratio:3/4;background:color-mix(in srgb,var(--ink) 8%,var(--bg));overflow:hidden}
.ds-card-ph img{width:100%;height:100%;object-fit:cover;display:block}
.ds-card b{display:block;font:400 20px/1.25 var(--head);margin-top:14px}
.v-minimalist .ds-card b{font:400 14px var(--body)}
.ds-card small{color:var(--mute);font-size:12.5px}
.ds-quote{padding:var(--pad) clamp(24px,10cqw,220px);max-width:1200px}
.ds-quote blockquote{font:400 clamp(28px,3cqw,44px)/1.3 var(--head);font-style:italic;margin:0 0 26px}
.v-minimalist .ds-quote blockquote{font-style:normal;font-weight:300}
.ds-close{padding:var(--pad) clamp(24px,5cqw,72px);border-top:1px solid var(--line)}
.ds-foot{display:flex;flex-wrap:wrap;gap:18px 40px;justify-content:space-between;align-items:flex-end;padding:40px clamp(24px,5cqw,72px);border-top:1px solid var(--line);font-size:12px}
.ds-foot-l{display:grid;gap:8px}.ds-foot-n{letter-spacing:.14em;text-transform:uppercase}.ds-foot-line{opacity:.75;max-width:420px;font-size:13px;letter-spacing:0}
.ds-foot-r{display:flex;flex-wrap:wrap;gap:22px;letter-spacing:.14em;text-transform:uppercase}.ds-foot-r a{border-bottom:1px solid transparent}.ds-foot-r a:hover{border-bottom-color:currentColor}
.ds.editing .ds-foot{cursor:pointer}.ds.editing .ds-foot:hover{outline:1px dashed var(--mute);outline-offset:-6px}
.ds-note{color:var(--mute);font-size:12.5px;margin-top:22px!important}
.ds.editing .ds-edit{outline:1px dashed transparent;outline-offset:6px;cursor:text;transition:outline-color .2s;min-width:40px}
.ds.editing .ds-edit:hover{outline-color:color-mix(in srgb,var(--ink) 35%,transparent)}
.ds.editing .ds-edit:focus{outline:1px solid var(--ink)}
.ds.editing .ds-edit[data-empty]:not(:focus)::before{content:attr(data-placeholder);color:var(--mute);opacity:.7}
.ds-ph-btn{position:absolute;left:50%;top:50%;transform:translate(-50%,-50%);background:rgba(255,255,255,.92);color:#22201D;border:0;border-radius:999px;padding:11px 20px;font:500 12px Jost,system-ui,sans-serif;letter-spacing:.06em;cursor:pointer;z-index:2}
.ds-hidden{opacity:.35}
.ds-tabs{display:none}
.ds-movable{position:relative}
.ds-mb{display:none}.ds-only-m{display:none}
@container ds (max-width:699px){.ds .ds-tw-m{width:var(--mtw)!important;max-width:none!important}.ds .ds-tc-m{color:var(--mtc)!important}
.ds .ds-zi{display:block}
.ds .ds-fs-m{zoom:var(--mfs)!important}
.ds .ds-al-m{text-align:var(--mal)!important}.ds .ds-tm-m{transform:translate(var(--mtx,0px),var(--mty,0px))!important}.ds-dk{display:none}.ds-mb{display:inline}.ds-only-m{display:revert}.ds-only-d{display:none}}
.ds-move{position:absolute;left:-26px;top:.15em;width:20px;height:20px;display:grid;place-items:center;font:400 14px/1 system-ui;color:var(--mute);background:var(--bg);border:1px solid var(--line);border-radius:6px;cursor:grab;opacity:0;transition:opacity .2s;user-select:none;touch-action:none;text-shadow:none;letter-spacing:0;text-transform:none}
.ds-movable:hover>.ds-move,.ds-movable:focus>.ds-move{opacity:1}
.ds-wgrip{position:absolute;top:0;bottom:0;right:-10px;width:8px;cursor:ew-resize;border-right:2px solid var(--ink,#1A1A1A);opacity:0;transition:opacity .2s;touch-action:none;user-select:none}
.ds-movable:hover>.ds-wgrip,.ds-movable:focus>.ds-wgrip{opacity:.5}
.ds-wgrip:hover{opacity:1!important}
.ds-move:active{cursor:grabbing}
.ds-gallery{padding:clamp(40px,5cqw,90px) 0}
.ds-gal-h{padding:0 clamp(24px,5cqw,72px);margin-bottom:28px}
.ds-gal-rail{position:relative}
.ds-gal{display:flex;gap:12px;overflow-x:auto;scroll-snap-type:x proximity;scrollbar-width:none;padding:0 12px}
.ds-gal::-webkit-scrollbar{display:none}
.ds-gal-i{flex:0 0 auto;height:clamp(300px,34cqw,560px);scroll-snap-align:start}
.ds-gal-i:nth-child(3n+1){width:clamp(300px,42cqw,760px)}.ds-gal-i:nth-child(3n+2){width:clamp(240px,24cqw,420px)}.ds-gal-i:nth-child(3n){width:clamp(300px,36cqw,640px)}
.ds-gal-ph{position:relative;width:100%;height:100%;overflow:hidden;border-radius:var(--img-r,0);background:color-mix(in srgb,var(--ink) 8%,var(--bg))}
.ds-gal-ph img{position:absolute;inset:0;width:100%;height:100%;object-fit:cover}
.ds-arw{position:absolute;z-index:4;top:50%;transform:translateY(-50%);width:52px;height:52px;border-radius:999px;border:0;display:grid;place-items:center;cursor:pointer;color:#fff;background:rgba(58,56,54,.5);-webkit-backdrop-filter:blur(6px);backdrop-filter:blur(6px);transition:background .25s}
.ds-arw:hover{background:rgba(40,38,36,.72)}.ds-arw.prev{left:22px}.ds-arw.next{right:22px}
@container ds (max-width:699px){.ds-gal-i{height:72cqw}.ds-gal-i:nth-child(n){width:78cqw}.ds-arw{width:42px;height:42px}.ds-arw.prev{left:12px}.ds-arw.next{right:12px}}
@container ds (max-width:699px){
  .ds-top nav{display:none}
  .ds-tabs{display:flex;position:sticky;bottom:0;z-index:20;justify-content:space-around;align-items:stretch;padding:8px 6px calc(8px + env(safe-area-inset-bottom));background:color-mix(in srgb,var(--m-bg,var(--bg)) 82%,transparent);-webkit-backdrop-filter:blur(16px) saturate(1.2);backdrop-filter:blur(16px) saturate(1.2);border-top:1px solid color-mix(in srgb,var(--ink) 10%,transparent);color:var(--m-ink,var(--ink))}
  .ds-tabs>a,.ds-more>summary{flex:1;display:grid;justify-items:center;gap:3px;font:400 10.5px var(--body);letter-spacing:.06em;padding:4px 0;list-style:none;cursor:pointer}
  .ds-more{flex:1;display:flex}.ds-more>summary::-webkit-details-marker{display:none}
  .ds-more-sheet{position:absolute;left:10px;right:10px;bottom:calc(100% + 8px);display:grid;background:var(--bg);color:var(--ink);border:1px solid var(--line);box-shadow:0 14px 40px rgba(0,0,0,.18);padding:6px 18px}
  .ds-more-sheet a{padding:14px 0;border-bottom:1px solid var(--line);font-size:15px}.ds-more-sheet a:last-child{border-bottom:0}
}
.ds .ds-btn{border-radius:var(--btn-r,0)}
.ds-split-ph,.ds-card-ph,.ds-ph-frame{border-radius:var(--img-r,0);overflow:hidden}
.ds [data-section]{position:relative;display:flex;flex-direction:column}
.ds [data-section]>*:first-child{flex:1}
.ds [data-section].ds-hset{height:var(--h);overflow:hidden}
/* A section she's made taller or shorter: the section itself fills that height (photo and all, no empty band), and its words sit in the middle so the space above and below stays even. */
.ds [data-section].ds-hset>*:not(.ds-resize):not(.ds-sec-bar){height:100%;min-height:0!important;box-sizing:border-box}
.ds [data-section].ds-hset .ds-hero-tx,.ds [data-section].ds-hset .ds-split-tx{align-self:center;padding-top:clamp(24px,4cqw,64px);padding-bottom:clamp(24px,4cqw,64px)}
@container ds (max-width:699px){.ds [data-section].ds-hset{height:auto;overflow:visible}.ds [data-section].ds-mhset{height:var(--mh);overflow:hidden}.ds [data-section].ds-mhset>*:not(.ds-resize):not(.ds-sec-bar){height:100%;min-height:0!important;box-sizing:border-box}.ds [data-section].ds-mhset .ds-hero-tx,.ds [data-section].ds-mhset .ds-split-tx{align-self:center;padding-top:32px;padding-bottom:32px}.ds:not(.editing) .ds-mhide{display:none}.ds.editing .ds-mhide{opacity:.35}}
.ds [data-section][style*="--h"]>*:first-child{min-height:0!important;height:auto!important}
.ds-resize{position:absolute;left:0;right:0;bottom:-6px;height:12px;z-index:12;cursor:ns-resize;touch-action:none;display:flex;justify-content:center;align-items:center}
.ds-resize::before{content:"";position:absolute;left:0;right:0;top:50%;border-top:1px dashed transparent}
.ds-resize span{opacity:0;background:#22201D;color:#fff;font:400 11px Jost,system-ui,sans-serif;padding:3px 10px;border-radius:999px;transition:opacity .2s;pointer-events:none}
.ds-resize:hover::before{border-top-color:#8B867E}.ds-resize:hover span{opacity:1}
.ds img,.ds video.ds-vid{object-position:var(--pos,50% 50%);scale:var(--zoom,1);transform-origin:var(--pos,50% 50%)}
.ds video.ds-vid{display:block;width:100%;height:100%;object-fit:cover}
.ds-sound{position:absolute;right:14px;bottom:14px;z-index:3;display:grid;place-items:center;width:36px;height:36px;border:0;border-radius:50%;background:rgba(20,19,18,.55);color:#fff;cursor:pointer;backdrop-filter:blur(6px)}
@container ds (max-width:699px){.ds img,.ds video.ds-vid{object-position:var(--mpos,var(--pos,50% 50%));scale:var(--mzoom,var(--zoom,1));transform-origin:var(--mpos,var(--pos,50% 50%))}}
.fx-zoom img{animation:ds-zoom 22s ease-in-out infinite alternate}
.fx-drift img{animation:ds-drift 26s ease-in-out infinite alternate;scale:1.08}
@keyframes ds-zoom{from{transform:scale(1)}to{transform:scale(1.12)}}
@keyframes ds-drift{from{transform:translate3d(-2.5%,0,0)}to{transform:translate3d(2.5%,-1.5%,0)}}
.ds-water{position:absolute;inset:0;width:100%;height:100%;pointer-events:none;border-radius:inherit}
@media (prefers-reduced-motion:reduce){.fx-zoom img,.fx-drift img{animation:none}.ds-water{display:none}}
.ds-ph-fx{appearance:none;-webkit-appearance:none;padding-right:20px!important}
.ds-ph-btns{position:absolute;left:50%;top:50%;transform:translate(-50%,-50%);display:flex;gap:8px;z-index:3}
.ds-ph-btns .ds-ph-btn{position:static;transform:none}
.ds-hero.no-ph,.v-cinematic .ds-hero.no-ph{grid-template-columns:1fr;min-height:0}
.ds-hero.no-ph .ds-hero-tx{align-self:auto;text-shadow:none;max-width:900px}
.v-cinematic .ds-hero.no-ph .ds-hero-tx{padding-bottom:var(--pad)}
.ds-split.no-ph{grid-template-columns:1fr}
.ds-split.no-ph > div:last-child{max-width:760px}
.ds-ph-add{justify-self:start;align-self:start;margin:24px clamp(24px,5cqw,72px) 0;border:1px dashed color-mix(in srgb,var(--ink) 35%,transparent);background:transparent;color:var(--ink);border-radius:999px;padding:10px 18px;font:500 12px Jost,system-ui,sans-serif;letter-spacing:.06em;cursor:pointer}
.ds-split .ds-ph-add{margin:0}
.ds-ph-shade{position:fixed;inset:0;z-index:4}
.ds-ph-menu{position:absolute;left:50%;top:calc(100% + 8px);transform:translateX(-50%);z-index:5;min-width:190px;width:min(600px,92cqw);columns:3 170px;column-gap:6px;max-height:none;overflow:visible;background:#fff;color:#22201D;border-radius:14px;padding:6px;box-shadow:0 12px 34px -10px rgba(0,0,0,.35);display:block;text-align:left}
.ds-ph-menu button{display:block;width:100%;break-inside:avoid;border:0;background:none;font:400 13.5px Jost,system-ui,sans-serif;color:#22201D;text-align:left;padding:10px 12px;border-radius:9px;cursor:pointer}
.ds-ph-menu button:hover{background:#F3F0EB}
.ds-ph-menu button.on{font-weight:500}
.ds-ph-menu button.on::after{content:" ✓";font-size:11px}
.ds-ph-menu button.rm{color:#A4453A;border-top:1px solid #EFEBE5;border-radius:0 0 9px 9px;margin-top:4px}
.ds .ph-f img,.ds .ph-f video,.ds .ph-f canvas{filter:var(--tf,) brightness(var(--dimb,1))}
.ds .tone-cine{--tf:contrast(1.14) saturate(.8) sepia(.16)}
.ds .tone-warm{--tf:sepia(.22) saturate(1.12)}
.ds .tone-mono{--tf:grayscale(1) contrast(1.06)}
.ds-ph-menu p{break-after:avoid;break-inside:avoid;margin:6px 12px 2px;font:500 10px Jost,system-ui,sans-serif;letter-spacing:.18em;text-transform:uppercase;color:#8B867E}
.ds-mover{position:absolute;inset:0;z-index:2;cursor:crosshair;touch-action:none;background:rgba(0,0,0,.18);display:flex;flex-direction:column;gap:10px;align-items:center;justify-content:flex-end;padding-bottom:18px}
.ds [data-section]>.ds-story{flex:none!important}
.ds .ds-story{position:relative;height:calc(var(--n,3) * 100vh)!important;max-height:none!important;padding:0!important;overflow:visible!important}
.ds-story-pin{position:sticky;top:calc(var(--ds-stick,0px) + 84px);height:calc(100vh - 84px - var(--ds-stick,0px));display:grid;grid-template-columns:1fr 1fr;overflow:hidden}
.ds-story-pics{position:relative;display:grid;place-items:center;overflow:visible}
.ds-story-pic{grid-area:1/1;width:min(64%,440px,calc((100vh - 280px) * .75));aspect-ratio:3/4;background:#fff;padding:clamp(8px,1.1cqw,16px);box-shadow:0 30px 60px -28px rgba(20,16,12,.35),0 2px 6px rgba(20,16,12,.06);transition:transform 1.1s cubic-bezier(.65,0,.2,1),opacity .6s ease}
.ds-story-pic.p0{transform:none}
.ds-story-pic.p1{transform:translateX(-9%) rotate(-6deg) scale(.94)}
.ds-story-pic.p2{transform:translateX(9%) rotate(5deg) scale(.94)}
.ds-story-pic .ds-story-ph,.ds-story-pic .ds-story-ph img,.ds-story-pic .ds-story-ph video{width:100%;height:100%;object-fit:cover;display:block}
.ds-story-words{display:flex;flex-direction:column;justify-content:center;padding:clamp(28px,6cqw,96px)}
.ds-story-stack{display:grid}
.ds-story-w{grid-area:1/1;opacity:0;transform:translateY(40px);transition:opacity .7s ease,transform .9s cubic-bezier(.2,.8,.2,1);pointer-events:none}
.ds-story-w.past{transform:translateY(-40px)}
.ds-story-w.on{opacity:1;transform:none;pointer-events:auto}
.ds .ds-story.ed{height:auto!important}
.ds-story.ed .ds-story-pin{position:relative;height:auto;padding:clamp(40px,6cqw,96px) 0}
.ds-story.ed .ds-story-w:not(.on){display:none}
.ds-story.ed .ds-story-pic:not(.p0){pointer-events:none}
.ds-story-steps{display:flex;flex-wrap:wrap;align-items:center;gap:8px;margin-top:28px;font:400 12.5px Jost,system-ui,sans-serif}
.ds-story-steps button{border:1px solid color-mix(in srgb,var(--ink) 25%,transparent);background:transparent;color:inherit;border-radius:999px;padding:7px 14px;font:inherit;cursor:pointer}
.ds-story-steps button.on{background:var(--ink);color:var(--bg,#fff);border-color:var(--ink)}
.ds-story-steps span{flex-basis:100%;opacity:.55;margin-top:4px}
.ds-story-form{display:grid;gap:12px;margin-top:20px;max-width:420px;font:400 12.5px Jost,system-ui,sans-serif}
.ds-story-form label{display:grid;gap:6px;opacity:.85}
.ds-story-form input,.ds-story-form textarea{font:400 15px Jost,system-ui,sans-serif;color:inherit;background:transparent;border:0;border-bottom:1px solid color-mix(in srgb,var(--ink) 30%,transparent);padding:6px 0;outline:none;resize:vertical}
.ds-story-form input:focus,.ds-story-form textarea:focus{border-bottom-color:var(--ink)}
.ds-story-dots{display:flex;gap:8px;margin-top:28px}
.ds-story-dots span{width:28px;height:2px;background:currentColor;opacity:.2;transition:opacity .4s}
.ds-story-dots span.on{opacity:.9}
@container ds (max-width:699px){.ds-story-pin{grid-template-columns:1fr;grid-template-rows:auto auto;align-content:center;gap:clamp(20px,4vh,40px)}.ds-story-pic{width:min(58%,calc(46vh * .75))}.ds-story-words{justify-content:flex-start;padding:0 28px}}
@media (prefers-reduced-motion:reduce){.ds-story-pic,.ds-story-w{transition:none}}
.ds-zoom{display:flex;align-items:center;gap:10px;background:rgba(255,255,255,.92);color:#1A1A1A;border-radius:999px;padding:6px 14px;font:500 12.5px system-ui;cursor:default}
.ds-zoom input{width:160px;accent-color:#1A1A1A}
.ds-mover span{background:rgba(20,19,18,.75);color:#fff;font:400 12px var(--body);padding:6px 12px;border-radius:999px}
.ds-moving .ds-ph-btns{top:auto;bottom:56px;transform:translateX(-50%)}
.ds [data-section]:not(:first-of-type):not([data-motion=none]){opacity:0;transition:opacity .9s ease,transform 1s cubic-bezier(.2,.7,.2,1)}
.ds [data-section][data-motion=slide]:not(:first-of-type){transform:translateX(72px)}
.ds [data-section][data-motion=rise]:not(:first-of-type){transform:translateY(48px)}
.ds [data-section].ds-in{opacity:1!important;transform:none!important}
.ds .ds-hidden.ds-in{opacity:.35!important}
.ds-wrap{overflow-x:clip}
@media (prefers-reduced-motion:reduce){.ds [data-section]{opacity:1!important;transform:none!important;transition:none!important}}
@container ds (max-width:900px){
  .ds-hero,.ds-split{grid-template-columns:1fr}
  .ds-hero-ph{min-height:56vh}
  .ds-grid{grid-template-columns:repeat(2,minmax(0,1fr))}
  .ds-top nav{gap:18px}
}
`

// Photo story: up to three photos, each with its own words. On the page it holds still while they scroll:
// each photo slides up over the last, and its words rise in with it. In the editor the three sit in a row to fill in.
function Story({ s, edit, pic, t, btn }: { s: Section; edit?: Edit; pic: (k: string, cls: string) => React.ReactNode; t: (k: string, tag?: "h1" | "h2" | "p" | "span" | "blockquote", cls?: string) => React.ReactNode; btn: (k: string) => React.ReactNode }) {
  const steps = [["photo", "title", "body"], ["photo2", "title2", "body2"], ["photo3", "title3", "body3"]] as const
  const live = steps.filter(([p, ti, b]) => edit || s.f[p] || s.f[ti] || s.f[b])
  const box = useRef<HTMLDivElement>(null)
  const [at, setAt] = useState(0)
  useEffect(() => {
    if (edit) return
    const el = box.current
    if (!el) return
    const on = () => {
      const r = el.getBoundingClientRect()
      const span = r.height - innerHeight
      const p = span > 0 ? Math.max(0, Math.min(0.999, -r.top / span)) : 0
      setAt(Math.floor(p * live.length))
    }
    on()
    // Catch the scroll wherever it happens (the page, or a scrolling box it sits in).
    document.addEventListener("scroll", on, { passive: true, capture: true }); addEventListener("resize", on)
    return () => { document.removeEventListener("scroll", on, { capture: true }); removeEventListener("resize", on) }
  }, [edit, live.length])
  return (
    <section className={"ds-story" + (edit ? " ed" : "")} ref={box} style={{ "--n": live.length } as React.CSSProperties}>
      <div className="ds-story-pin">
        <div className="ds-story-pics">
          {live.map(([p], i) => { const pos = (i - at + live.length) % live.length; return <div key={p} className={"ds-story-pic p" + pos} style={{ zIndex: live.length - pos }}>{pic(p, "ds-story-ph")}</div> })}
        </div>
        <div className="ds-story-words">
          {t("kicker", "span", "ds-k")}
          <div className="ds-story-stack">
            {live.map(([, ti, b], i) => <div key={ti} className={"ds-story-w" + (i === at ? " on" : i < at ? " past" : "")}>{t(ti, "h2")}{t(b, "p", "ds-body")}</div>)}
          </div>
          {btn("button")}
          {edit ? <div className="ds-story-steps">{live.map((_, i) => <button key={i} type="button" className={i === at ? "on" : ""} onClick={() => setAt(i)}>Photo {i + 1}</button>)}<span>Pick a photo to change it and its words. On your page they move as people scroll.</span></div> : null}
          {edit && live[at] ? <div className="ds-story-form" key={at}>
            <label>Title for photo {at + 1}<input defaultValue={(edit.phone ? s.f[`${live[at][1]}_m`] : undefined) ?? s.f[live[at][1]] ?? ""} maxLength={120} onChange={(e) => edit.set(s.id, live[at][1], e.currentTarget.value)} /></label>
            <label>Words for photo {at + 1}<textarea rows={2} defaultValue={(edit.phone ? s.f[`${live[at][2]}_m`] : undefined) ?? s.f[live[at][2]] ?? ""} maxLength={600} onChange={(e) => edit.set(s.id, live[at][2], e.currentTarget.value)} /></label>
          </div> : <div className="ds-story-dots" aria-hidden>{live.map((_, i) => <span key={i} className={i === at ? "on" : ""} />)}</div>}
        </div>
      </div>
    </section>
  )
}
