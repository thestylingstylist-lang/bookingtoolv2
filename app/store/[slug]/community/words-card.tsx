"use client"
// A words-only post, set like a designed carousel card. The owner types and picks a look; the type does the rest.
// Looks follow the references Alecia chose. A look can carry one of her brand colours: "luxe:#E8DFD2".
import { useState, type ReactNode } from "react"
import "@fontsource/inter/400.css"
import "@fontsource/inter/500.css"
import "@fontsource/inter/700.css"
import "@fontsource/instrument-serif/400.css"
import "@fontsource/instrument-serif/400-italic.css"
import "@fontsource/playfair-display/400.css"
import "@fontsource/playfair-display/400-italic.css"
import "@fontsource/mrs-saint-delafield/400.css"
import "@fontsource/caveat/400.css"
import "@fontsource/courier-prime/400.css"
import "@fontsource/cormorant-garamond/400.css"

export const LOOKS: [string, string][] = [["moments", "Moments"], ["statement", "Statement"], ["luxe", "Luxe"], ["silence", "Quiet"], ["magazine", "Magazine"], ["notebook", "Notebook"]]
const KEYS = LOOKS.map(([k]) => k)
export const parseLook = (v: unknown): { k: string; bg: string | null } => {
  const [k, bg] = typeof v === "string" ? v.split(":") : []
  return { k: KEYS.includes(k) ? k : "luxe", bg: bg && /^#[0-9a-f]{6}$/i.test(bg) ? bg : null }
}
export const lookOf = (v: unknown) => parseLook(v).k
export const cleanLook = (v: unknown) => { const { k, bg } = parseLook(v); return bg ? `${k}:${bg}` : k }
const dark = (hex: string) => { const n = parseInt(hex.slice(1), 16); return (0.299 * (n >> 16) + 0.587 * ((n >> 8) & 255) + 0.114 * (n & 255)) < 140 }

// Paragraphs are split on blank lines. The first is the headline; the next one or two sit on the same card if short; the rest swipe on.
function split(text: string) {
  const parts = text.replace(/\r/g, "").split(/\n\s*\n/).map((p) => p.trim()).filter(Boolean)
  const head = parts[0] ?? ""
  let i = 1
  const sub = parts[i] && parts[i].length <= 90 && parts.length > 2 ? parts[i++] : null
  const body = parts[i] && parts[i].length <= 360 ? parts[i++] : null
  const more: string[] = []
  let cur = ""
  for (const p of parts.slice(i)) { if (cur && (cur + "\n\n" + p).length > 320) { more.push(cur); cur = p } else cur = cur ? cur + "\n\n" + p : p }
  if (cur) more.push(cur)
  return { head, sub, body, more }
}
const fit = (t: string, big: number) => { const n = t.replace(/\s+/g, " ").length; return big * (n <= 14 ? 1 : n <= 26 ? 0.8 : n <= 45 ? 0.62 : n <= 80 ? 0.48 : n <= 130 ? 0.38 : 0.3) }

function Head({ k, t }: { k: string; t: string }) {
  const lines = t.split("\n").map((l) => l.trim()).filter(Boolean)
  const words = t.split(/\s+/)
  if (k === "magazine") {
    const L = lines.length >= 3 ? lines : words.length >= 4 ? [words[0], words.slice(1, -2).join(" "), words.slice(-2).join(" ")] : [t]
    if (L.length < 3) return <span className="m-mid" style={{ fontSize: `${fit(t, 30)}cqw` }}>{t}</span>
    return <><span className="m-top" style={{ fontSize: `${Math.min(15, 100 / Math.max(4, L[0].length))}cqw` }}>{L[0]}</span><span className="m-mid" style={{ fontSize: `${Math.min(fit(L.slice(1, -1).join(" "), 26), 150 / Math.max(4, L.slice(1, -1).join(" ").length))}cqw` }}>{L.slice(1, -1).join("\n")}</span><span className="m-end" style={{ fontSize: `${Math.min(15, 110 / Math.max(4, L[L.length - 1].length))}cqw` }}>{L[L.length - 1]}</span></>
  }
  if (k === "silence") {
    // One word in italic, near the middle: the longest one.
    const w = words.reduce((a, b, i) => (b.replace(/\W/g, "").length > words[a].replace(/\W/g, "").length && i > 0 ? i : a), words.length > 2 ? 1 : 0)
    return <>{words.map((x, i) => <span key={i}>{i ? " " : ""}{i === w && words.length > 2 ? <em>{x}</em> : x}</span>)}</>
  }
  if (k === "moments" || k === "luxe") {
    // The last line, or the last word, in italic.
    if (lines.length > 1) return <>{lines.slice(0, -1).join("\n")}{"\n"}<em>{lines[lines.length - 1]}</em></>
    if (words.length >= 3) return <>{k === "luxe" ? words.slice(0, Math.ceil(words.length / 2)).join(" ") + "\n" : words.slice(0, -1).join(" ") + " "}<em>{k === "luxe" ? words.slice(Math.ceil(words.length / 2)).join(" ") : words[words.length - 1]}</em></>
  }
  return <>{t}</>
}

const BIG: Record<string, number> = { moments: 24, statement: 22, luxe: 20, silence: 14, magazine: 26, notebook: 9 }

// Notebook: a page in a binder. Title in capitals with a handwritten line under it; lines that start with a dash are handwritten.
function Notebook({ text }: { text: string }) {
  const parts = text.replace(/\r/g, "").split(/\n\s*\n/).map((p) => p.trim()).filter(Boolean)
  const [title = "", ...rest] = parts
  const [t1, ...t2] = title.split("\n")
  const n = rest.join(" ").length
  const fs = n < 160 ? 4.6 : n < 320 ? 3.8 : 3.2
  return (
    <div className="nb-page">
      <span className="nb-num">[01]</span>
      <p className="nb-title" style={{ fontSize: `${Math.min(7.2, 140 / Math.max(10, t1.length))}cqw` }}>{t1}</p>
      {t2.length > 0 && <p className="nb-hand nb-tag">{t2.join("\n")}</p>}
      {rest.map((p, i) => <div key={i} className="nb-para" style={{ fontSize: `${fs}cqw` }}>{p.split("\n").map((l, j) => /^[-–—•]/.test(l.trim()) ? <p key={j} className="nb-hand nb-li">{"— " + l.trim().replace(/^[-–—•]\s*/, "")}</p> : <p key={j}>{l}</p>)}</div>)}
    </div>
  )
}

export default function WordsCard({ text, foot, look, className = "" }: { text: string; foot?: ReactNode; look?: string | null; className?: string }) {
  const { k, bg } = parseLook(look)
  const { head, sub, body, more } = split(text)
  const [on, setOn] = useState(0)
  const slides = 1 + more.length
  const style = bg ? ({ background: bg, color: dark(bg) ? "#F6F2EB" : "#1C1B1A" } as const) : undefined
  if (k === "notebook") return (
    <div className={`wc wc-notebook ${className}`} style={style}>
      <style>{CSS}</style>
      <i className="nb-spine" /><i className="nb-ring" style={{ top: "9%" }} /><i className="nb-ring" style={{ top: "47%" }} /><i className="nb-ring" style={{ top: "86%" }} />
      <Notebook text={text} />
      {foot && <div className="wc-foot">{foot}</div>}
    </div>
  )
  return (
    <div className={`wc wc-${k} ${className}`} style={style}>
      <style>{CSS}</style>
      <div className="wc-track" onScroll={(e) => setOn(Math.round(e.currentTarget.scrollLeft / e.currentTarget.clientWidth))}>
        <div className="wc-slide">
          <p className="wc-big" style={k === "magazine" ? undefined : { fontSize: `${fit(head, BIG[k])}cqw` }}><Head k={k} t={head} /></p>
          {sub && <p className="wc-sub">{sub}</p>}
          {body && <p className="wc-body">{body}</p>}
          {slides > 1 && <span className="wc-swipe">Swipe &rarr;</span>}
        </div>
        {more.map((m, i) => <div key={i} className="wc-slide wc-more"><p className="wc-body">{m}</p></div>)}
      </div>
      {slides > 1 && <div className="wc-dots">{Array.from({ length: slides }, (_, i) => <i key={i} className={i === on ? "on" : ""} />)}</div>}
      {foot && <div className="wc-foot">{foot}</div>}
    </div>
  )
}

const CSS = `
.wc{position:relative;width:100%;height:100%;container-type:inline-size;background:#FBFAF7;color:#1C1B1A;overflow:hidden}
.wc-track{display:flex;height:100%;overflow-x:auto;scroll-snap-type:x mandatory;scrollbar-width:none}
.wc-track::-webkit-scrollbar{display:none}
.wc-slide{flex:0 0 100%;height:100%;scroll-snap-align:center;display:flex;flex-direction:column;align-items:center;justify-content:center;padding:12cqw 10cqw 18cqw;text-align:center;position:relative}
.wc p{margin:0;white-space:pre-line;overflow-wrap:break-word;max-width:100%}
.wc-big{color:inherit}
.wc-swipe{position:absolute;bottom:8cqw;right:8cqw;font:italic 400 3.6cqw/1 "Playfair Display",Georgia,serif;opacity:.55}
.wc-dots{position:absolute;left:0;right:0;top:5cqw;display:flex;justify-content:center;gap:5px}
.wc-dots i{width:5px;height:5px;border-radius:50%;background:currentColor;opacity:.22}.wc-dots i.on{opacity:1}
.wc-foot{position:absolute;left:0;right:0;bottom:6.5cqw;display:flex;justify-content:center;pointer-events:none}
.wc-foot>*{pointer-events:auto}
.wc-more .wc-body{font:400 5.4cqw/1.38 "Playfair Display",Georgia,serif;text-align:left;width:100%}

/* Moments: tall, tight serif; last word italic and underlined; a handwritten note under it. */
.wc-moments .wc-big{font-family:"Instrument Serif",Georgia,serif;font-weight:400;line-height:.8;letter-spacing:-.045em}
.wc-moments .wc-big em{font-style:italic;text-decoration:underline;text-decoration-thickness:.06em;text-underline-offset:.1em}
.wc-moments .wc-sub,.wc-moments .wc-body{align-self:flex-end;margin:3cqw 6cqw 0 0;font:400 9cqw/1 "Mrs Saint Delafield",cursive;transform:rotate(-9deg);max-width:70%}
.wc-moments .wc-sub+.wc-body{font:400 3.4cqw/1.5 Inter,system-ui,sans-serif;transform:none;align-self:center;margin:8cqw 0 0;text-align:center}

/* Statement: heavy sans, left; the next line small, in capitals, set off to the right. */
.wc-statement{background:#F1ECE3}
.wc-statement .wc-slide{align-items:flex-start;text-align:left;padding:12cqw 7cqw 18cqw}
.wc-statement .wc-big{font-family:Inter,system-ui,sans-serif;font-weight:700;line-height:.92;letter-spacing:-.065em}
.wc-statement .wc-sub,.wc-statement .wc-body{align-self:flex-end;margin:3.5cqw 0 0;max-width:50%;text-align:right;font:400 2.9cqw/1.3 Inter,system-ui,sans-serif;text-transform:uppercase}

/* Luxe: classic serif, the second half in italic, a short paragraph under it. */
.wc-luxe{background:#FFFFFF}
.wc-luxe .wc-big{font-family:"Playfair Display",Georgia,serif;line-height:.92;letter-spacing:-.045em}
.wc-luxe .wc-big em{font-style:italic}
.wc-luxe .wc-sub{margin-top:5cqw;font:italic 400 4cqw/1.3 "Playfair Display",Georgia,serif}
.wc-luxe .wc-body{margin-top:7cqw;max-width:84%;font:400 3.5cqw/1.42 "Playfair Display",Georgia,serif}

/* Quiet: one line, one word in italic, a spaced-out sans paragraph. */
.wc-silence{background:#FFFFFF}
.wc-silence .wc-big{font-family:"Instrument Serif",Georgia,serif;line-height:.95;letter-spacing:-.035em}
.wc-silence .wc-big em{font-style:italic}
.wc-silence .wc-sub{margin-top:4cqw;font:italic 400 4.2cqw/1.3 "Instrument Serif",Georgia,serif}
.wc-silence .wc-body{margin-top:7cqw;max-width:78%;font:500 3.3cqw/1.45 Inter,system-ui,sans-serif;letter-spacing:.06em}
.wc-silence .wc-foot{text-transform:uppercase;letter-spacing:.14em}

/* Magazine: a small line in capitals, a huge middle, an italic line in capitals, then a subtitle and a paragraph. */
.wc-magazine{background:#F5F3EF}.wc-magazine .wc-slide{padding-bottom:22cqw}
.wc-magazine .wc-big{display:flex;flex-direction:column;align-items:center;font-family:"Playfair Display",Georgia,serif;letter-spacing:-.05em}
.wc-magazine .m-top{text-transform:uppercase;line-height:.9;margin-bottom:-.12em;letter-spacing:-.02em}
.wc-magazine .m-mid{line-height:.82;white-space:nowrap}
.wc-magazine .m-top,.wc-magazine .m-end{white-space:nowrap}.wc-magazine .m-end{font-style:italic;text-transform:uppercase;line-height:.9;margin-top:.02em;align-self:flex-end;margin-right:4%}
.wc-magazine .wc-sub{margin-top:4cqw;font:italic 400 4.2cqw/1.25 "Playfair Display",Georgia,serif}
.wc-notebook{background:#F7F6F3}.wc-notebook .wc-foot{left:18%}
.nb-spine{position:absolute;left:12.5%;top:0;bottom:0;width:1.2px;background:#3A3835;opacity:.8}
.nb-ring{position:absolute;left:5%;width:15%;height:5.2cqw;border:.85cqw solid #BDB8B0;border-top-color:#E4E1DC;border-radius:999px;transform:translateY(-50%);box-shadow:0 .4cqw .6cqw rgba(0,0,0,.18)}
.nb-ring::before{content:"";position:absolute;left:-2.6cqw;top:50%;width:2.2cqw;height:2.2cqw;border-radius:50%;background:#2B2A28;transform:translateY(-50%)}
.nb-page{position:absolute;left:18%;right:5%;top:0;bottom:0;display:flex;flex-direction:column;align-items:center;justify-content:center;text-align:center;padding:12cqw 3cqw 16cqw}
.nb-num{position:absolute;top:7cqw;font:400 2.6cqw/1 "Courier Prime",ui-monospace,monospace;letter-spacing:.08em}
.nb-title{font:400 7cqw/1 "Cormorant Garamond",Georgia,serif;text-transform:uppercase;letter-spacing:.01em}
.nb-hand{font-family:Caveat,cursive}
.nb-tag{font-size:6.2cqw;line-height:1;margin-top:.4cqw}
.nb-para{margin-top:5.5cqw;font-family:"Cormorant Garamond",Georgia,serif;line-height:1.3}
.nb-li{font-size:1.45em;line-height:1.25}
.wc-magazine .wc-body{margin-top:5cqw;max-width:80%;font:400 3.2cqw/1.5 Inter,system-ui,sans-serif}
`
