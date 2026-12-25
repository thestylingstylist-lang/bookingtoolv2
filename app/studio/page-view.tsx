"use client"

// A Design Studio page: the same view customers see, and, with `edit`, the page owners build on directly.
import type { Studio, Section } from "@/lib/studio"

export type StudioProduct = { id: string; title: string; image: string | null; price: string }
type Edit = { set: (id: string, key: string, value: string) => void; photo: (id: string, key: string) => void }
type Props = { studio: Studio; slug: string; name: string; logo: string | null; products: StudioProduct[]; edit?: Edit }

export default function StudioView({ studio, slug, name, logo, products, edit }: Props) {
  const shop = `/store/${slug}/shop`
  return (
    <div className="ds-wrap"><div className={`ds v-${studio.vibe}${edit ? " editing" : ""}`}>
      <header className="ds-top">
        <a className="ds-mark" href={`/store/${slug}`} onClick={edit ? (e) => e.preventDefault() : undefined}>{logo ? <img src={logo} alt={name} /> : name}</a>
        <nav><a href={shop}>Shop</a><a href={`/store/${slug}/members`}>Members</a></nav>
      </header>
      {studio.sections.filter((s) => edit || !s.hidden).map((s) => (
        <div key={s.id} data-section={s.id} className={s.hidden ? "ds-hidden" : undefined}>
          <Block s={s} edit={edit} shop={shop} products={products} />
        </div>
      ))}
      <footer className="ds-foot"><span>{name}</span><span className="ds-mute">Made with Marvberry</span></footer>
      <style>{CSS}</style>
    </div></div>
  )
}

function Block({ s, edit, shop, products }: { s: Section; edit?: Edit; shop: string; products: StudioProduct[] }) {
  const t = (key: string, tag: "h1" | "h2" | "p" | "span" | "blockquote" = "p", cls = "") => <T s={s} k={key} tag={tag} cls={cls} edit={edit} />
  const btn = (key: string) => (s.f[key] || edit ? <a className="ds-btn" href={shop} onClick={edit ? (e) => e.preventDefault() : undefined}>{t(key, "span")}</a> : null)
  const pic = (key: string, cls: string) => <Photo s={s} k={key} cls={cls} edit={edit} />
  switch (s.type) {
    case "hero":
      return (
        <section className="ds-hero">
          {pic("photo", "ds-hero-ph")}
          <div className="ds-hero-tx">{t("kicker", "span", "ds-k")}{t("title", "h1")}{t("line", "p", "ds-lead")}{btn("button")}</div>
        </section>
      )
    case "words":
      return <section className="ds-words">{t("kicker", "span", "ds-k")}{t("title", "h2")}{t("body", "p", "ds-body")}</section>
    case "split":
      return (
        <section className="ds-split">
          {pic("photo", "ds-split-ph")}
          <div>{t("kicker", "span", "ds-k")}{t("title", "h2")}{t("body", "p", "ds-body")}{btn("button")}</div>
        </section>
      )
    case "products":
      return (
        <section className="ds-products">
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
    case "quote":
      return <section className="ds-quote">{t("quote", "blockquote")}{t("by", "span", "ds-k")}</section>
    case "closing":
      return <section className="ds-close">{t("title", "h2")}{btn("button")}</section>
  }
}

// Words they click and type into. Empty words disappear from the live page.
function T({ s, k, tag: Tag, cls, edit }: { s: Section; k: string; tag: "h1" | "h2" | "p" | "span" | "blockquote"; cls: string; edit?: Edit }) {
  const v = s.f[k] ?? ""
  if (!edit) return v ? <Tag className={cls || undefined}>{v}</Tag> : null
  return (
    <Tag
      key={`${s.id}-${k}-${v}`}
      className={`${cls} ds-edit`}
      contentEditable
      suppressContentEditableWarning
      data-empty={v ? undefined : "1"}
      data-placeholder={`Add ${k === "kicker" ? "a small word" : k}`}
      onBlur={(e) => { const nv = (e.currentTarget as HTMLElement).innerText.replace(/\n{3,}/g, "\n\n").trim(); if (nv !== v) edit.set(s.id, k, nv) }}
      onKeyDown={(e) => { if (e.key === "Enter" && Tag !== "p" && Tag !== "blockquote") { e.preventDefault(); (e.currentTarget as HTMLElement).blur() } }}
    >
      {v}
    </Tag>
  )
}

// Their photos, shown as they are. In the editor, tap to change.
function Photo({ s, k, cls, edit }: { s: Section; k: string; cls: string; edit?: Edit }) {
  const v = s.f[k]
  return (
    <div className={cls}>
      {v ? <img src={v} alt="" /> : <span className="ds-ph-empty" />}
      {edit && <button type="button" className="ds-ph-btn" onClick={() => edit.photo(s.id, k)}>{v ? "Change photo" : "Add a photo"}</button>}
    </div>
  )
}

const CSS = `
.ds-wrap{container:ds/inline-size}
.ds{--bg:#F6F3EE;--ink:#22201D;--mute:#8B867E;--line:#E2DDD5;--accent:#22201D;--btn-ink:#fff;--head:"Cormorant Garamond",Georgia,serif;--body:Jost,system-ui,sans-serif;--hw:400;--case:none;--track:0;--pad:clamp(56px,9cqw,140px);background:var(--bg);color:var(--ink);font:400 16px/1.65 var(--body);min-height:100vh}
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
.ds-top{display:flex;justify-content:space-between;align-items:center;padding:28px clamp(24px,5cqw,72px)}
.ds-mark{font:400 22px var(--head);letter-spacing:.2em;text-transform:uppercase}
.ds-mark img{height:40px;width:auto;display:block}
.ds-top nav{display:flex;gap:28px;font-size:12px;letter-spacing:.18em;text-transform:uppercase}
.ds-hero{display:grid;grid-template-columns:minmax(0,1.1fr) minmax(0,1fr);min-height:82vh;align-items:center}
.ds-hero-ph{height:100%;min-height:60vh;position:relative}
.ds-hero-tx{padding:var(--pad) clamp(24px,6cqw,96px)}
.v-cinematic .ds-hero{grid-template-columns:1fr;position:relative;min-height:92vh}
.v-cinematic .ds-hero-ph{position:absolute;inset:0}
.v-cinematic .ds-hero-ph img{filter:none}
.v-cinematic .ds-hero-tx{position:relative;align-self:end;padding-bottom:12vh;text-shadow:0 1px 24px rgba(0,0,0,.35)}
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
.ds-split-ph{position:relative;aspect-ratio:4/5}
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
.ds-foot{display:flex;justify-content:space-between;padding:32px clamp(24px,5cqw,72px);border-top:1px solid var(--line);font-size:12px;letter-spacing:.14em;text-transform:uppercase}
.ds-note{color:var(--mute);font-size:12.5px;margin-top:22px!important}
.ds.editing .ds-edit{outline:1px dashed transparent;outline-offset:6px;cursor:text;transition:outline-color .2s;min-width:40px}
.ds.editing .ds-edit:hover{outline-color:color-mix(in srgb,var(--ink) 35%,transparent)}
.ds.editing .ds-edit:focus{outline:1px solid var(--ink)}
.ds.editing .ds-edit[data-empty]:not(:focus)::before{content:attr(data-placeholder);color:var(--mute);opacity:.7}
.ds-ph-btn{position:absolute;left:50%;top:50%;transform:translate(-50%,-50%);background:rgba(255,255,255,.92);color:#22201D;border:0;border-radius:999px;padding:11px 20px;font:500 12px Jost,system-ui,sans-serif;letter-spacing:.06em;cursor:pointer;z-index:2}
.ds-hidden{opacity:.35}
@container ds (max-width:900px){
  .ds-hero,.ds-split{grid-template-columns:1fr}
  .ds-hero-ph{min-height:56vh}
  .ds-grid{grid-template-columns:repeat(2,minmax(0,1fr))}
  .ds-top nav{gap:18px}
}
`
