"use client"
// A words-only post, set like an editorial carousel: the first thought large and tight, the rest on cards you swipe to.
import { useState, type ReactNode } from "react"
import "@fontsource/jost/600.css"
import "@fontsource/jost/400.css"
import "@fontsource/cormorant-garamond/400.css"
import "@fontsource/cormorant-garamond/400-italic.css"

const size = (t: string) => { const n = t.replace(/\s+/g, " ").length; return n <= 28 ? 15 : n <= 60 ? 11.5 : n <= 110 ? 9 : n <= 180 ? 7.2 : 5.8 }

// The last line, or the last word of a single line, set in italic: the one editorial touch she doesn't have to think about.
function lead(s: string): ReactNode {
  const lines = s.split("\n")
  if (lines.length > 1) return <>{lines.slice(0, -1).join("\n")}{"\n"}<em>{lines[lines.length - 1]}</em></>
  const w = s.split(" ")
  return w.length >= 3 ? <>{w.slice(0, -1).join(" ")} <em>{w[w.length - 1]}</em></> : s
}

export function slidesOf(text: string): string[] {
  const parts = text.replace(/\r/g, "").split(/\n\s*\n/).map((p) => p.trim()).filter(Boolean)
  if (!parts.length) return []
  const out = [parts[0]]
  let cur = ""
  for (const p of parts.slice(1)) {
    if (cur && (cur + "\n\n" + p).length > 300) { out.push(cur); cur = p } else cur = cur ? cur + "\n\n" + p : p
  }
  if (cur) out.push(cur)
  return out
}

// The looks an owner can pick for a words-only post. Each is finished: she only types.
export const LOOKS: [string, string][] = [["editorial", "Editorial"], ["statement", "Statement"], ["ink", "Ink"], ["sand", "Sand"], ["frame", "Frame"]]
export const lookOf = (v: unknown) => (LOOKS.some(([k]) => k === v) ? (v as string) : "editorial")

export default function WordsCard({ text, foot, look = "editorial", className = "" }: { text: string; foot?: ReactNode; look?: string | null; className?: string }) {
  const st = lookOf(look) === "statement"
  const all = slidesOf(text)
  // The line under the headline sits on the same card, like a magazine page; anything longer swipes on.
  const aside = all.length > 1 && all[1].length <= 260 ? all[1] : null
  const slides = aside ? [all[0], ...all.slice(2)] : all
  const [on, setOn] = useState(0)
  return (
    <div className={`wc wc-${lookOf(look)} ${className}`}>
      <style>{CSS}</style>
      <div className="wc-track" onScroll={(e) => setOn(Math.round(e.currentTarget.scrollLeft / e.currentTarget.clientWidth))}>
        {(slides.length ? slides : [""]).map((s, i) => (
          <div key={i} className={"wc-slide" + (i ? " wc-more" : "")}>
            {i === 0 ? <p className="wc-big" style={{ fontSize: `${size(s) * (st ? 0.92 : 1)}cqw` }}>{st ? s : lead(s)}</p> : <p className="wc-body">{s}</p>}
            {i === 0 && aside && <p className="wc-aside">{aside}</p>}
            {i === 0 && slides.length > 1 && <span className="wc-swipe">Swipe &rarr;</span>}
          </div>
        ))}
      </div>
      {slides.length > 1 && <div className="wc-dots">{slides.map((_, i) => <i key={i} className={i === on ? "on" : ""} />)}</div>}
      {foot && <div className="wc-foot">{foot}</div>}
    </div>
  )
}

const CSS = `
.wc{position:relative;width:100%;height:100%;container-type:inline-size;background:#FBF9F5;color:#1C1B1A}
.wc-track{display:flex;height:100%;overflow-x:auto;scroll-snap-type:x mandatory;scrollbar-width:none}
.wc-track::-webkit-scrollbar{display:none}
.wc-slide{flex:0 0 100%;height:100%;scroll-snap-align:center;display:flex;flex-direction:column;align-items:center;justify-content:center;padding:14cqw 11cqw 18cqw;text-align:center;position:relative}
.wc-big{margin:0;font-family:"Cormorant Garamond",Georgia,serif;font-weight:400;line-height:.98;letter-spacing:-.025em;white-space:pre-line;overflow-wrap:break-word;max-width:100%}
.wc-big em{font-style:italic;letter-spacing:-.01em;text-decoration:underline;text-decoration-thickness:.045em;text-underline-offset:.14em}
.wc-body{margin:0;font-family:"Cormorant Garamond",Georgia,serif;font-size:6cqw;line-height:1.3;white-space:pre-line;text-align:left;width:100%}
.wc-aside{margin:7cqw auto 0;max-width:78%;font:400 3.7cqw/1.45 "Cormorant Garamond",Georgia,serif;white-space:pre-line}
.wc-more{justify-content:center}
.wc-swipe{position:absolute;bottom:9cqw;right:9cqw;font:italic 400 4cqw/1 "Cormorant Garamond",Georgia,serif;color:#8A857D}
.wc-dots{position:absolute;left:0;right:0;top:5cqw;display:flex;justify-content:center;gap:5px}
.wc-dots i{width:5px;height:5px;border-radius:50%;background:rgba(28,27,26,.2)}
.wc-dots i.on{background:#1C1B1A}
.wc-foot{position:absolute;left:0;right:0;bottom:7cqw;display:flex;justify-content:center;pointer-events:none}
.wc-foot>*{pointer-events:auto}
.wc-statement{background:#F1ECE3}.wc-statement .wc-slide{align-items:flex-start;justify-content:center;text-align:left;padding:12cqw 8cqw 18cqw}
.wc-statement .wc-big{font-family:Jost,system-ui,sans-serif;font-weight:600;letter-spacing:-.055em;line-height:.9}
.wc-statement .wc-aside{margin:5cqw 0 0;align-self:flex-end;max-width:52%;text-align:right;font:400 2.9cqw/1.35 Jost,system-ui,sans-serif;text-transform:uppercase;letter-spacing:.01em;white-space:pre-line}
.wc-statement .wc-body{font-family:Jost,system-ui,sans-serif;font-size:4.6cqw;line-height:1.4}
.wc-ink{background:#1C1B1A;color:#F3EEE6}.wc-ink .wc-dots i{background:rgba(243,238,230,.25)}.wc-ink .wc-dots i.on{background:#F3EEE6}.wc-ink .wc-swipe{color:#A39C91}.wc-ink .wc-big em{color:#D9C7A6}
.wc-ink .wc-foot,.wc-ink .wc-foot *{color:#F3EEE6!important}.wc-ink .wc-foot span span{background:#F3EEE6!important;color:#1C1B1A!important}
.wc-sand{background:#E8DFD2}.wc-sand .wc-big{font-style:italic;letter-spacing:-.015em}.wc-sand .wc-big em{font-style:normal;text-decoration:none}
.wc-frame{background:#FBF9F5}.wc-frame::before{content:"";position:absolute;inset:5cqw;border:1px solid rgba(28,27,26,.35);pointer-events:none;z-index:1}.wc-frame .wc-aside{position:relative;z-index:2}.wc-sand .wc-aside{font-style:normal}.wc-frame .wc-big{text-transform:uppercase;letter-spacing:.04em;line-height:1.08;scale:.82}.wc-frame .wc-big em{text-transform:none;text-decoration:none;letter-spacing:0;display:block;margin-top:.15em}
`
