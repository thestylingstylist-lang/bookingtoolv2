"use client"

// Dorraine's own page sections, laid out from her design. Her photos are used as she made them.
import { useEffect, useRef } from "react"
import type { Item } from "./store-ui"

const P = "/stores/dorraine-ministry"

export function DorraineStory({ membership, items, add, label, t }: { membership: Item | null; items: Item[]; add: (i: Item) => void; label: (i: Item) => string; t: Record<string, string> }) {
  const lines = (s: string) => s.split("\n").flatMap((l, n) => (n ? [<br key={n} />, l] : [l]))
  const row = useRef<HTMLDivElement>(null)
  const paused = useRef(false)
  const slide = (dir: number) => row.current?.scrollBy({ left: dir * row.current.clientWidth * 0.8, behavior: "smooth" })
  // The row glides on by itself, one journal at a time; it rests while someone's hand is on it.
  useEffect(() => {
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) return
    const id = setInterval(() => {
      const el = row.current
      if (!el || paused.current) return
      const card = el.querySelector<HTMLElement>(".ds-card")
      const step = card ? card.offsetWidth + 40 : 300
      if (el.scrollLeft + el.clientWidth >= el.scrollWidth - 4) el.scrollTo({ left: 0, behavior: "smooth" })
      else el.scrollBy({ left: step, behavior: "smooth" })
    }, 3200)
    return () => clearInterval(id)
  }, [])
  return (
    <div className="ds">
      <section className="ds-intro rise">
        <p>{t.intro1}</p>
        <p>{t.intro2}</p>
      </section>

      <section className="ds-split">
        <div className="ds-photo rise"><img src={t.cov_photo} alt="" /></div>
        <div className="ds-copy rise">
          <h2 className="ds-script">{t.cov_title}</h2>
          <p className="ds-mono">{lines(t.cov_line)}</p>
          <p className="ds-body">{t.cov_body}</p>
          <a className="ds-link" href="#covenant">{t.cov_link}</a>
        </div>
      </section>

      <section className="ds-royal" id="circle">
        <img src={t.royal_photo} alt="" />
        <div className="ds-over rise">
          <h2 className="ds-script">{t.royal_title}</h2>
          <p className="ds-spaced">{t.royal_sub}</p>
          <span className="ds-rule" />
          <p className="ds-body">{t.royal_body}</p>
          {membership ? <button className="ds-link" onClick={() => add(membership)}>{label(membership) === "In your cart" ? "In your cart" : t.royal_link}</button> : <span className="ds-link">{t.royal_link}</span>}
        </div>
      </section>

      <section className="ds-res" id="journals">
        <h2 className="ds-mono-h rise">{t.res_title}</h2>
        <div className="ds-rail">
        <button className="ds-arw prev" aria-label="Previous" onClick={() => slide(-1)}><svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M15 5l-7 7 7 7" /></svg></button>
        <button className="ds-arw next" aria-label="Next" onClick={() => slide(1)}><svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M9 5l7 7-7 7" /></svg></button>
        <div className="ds-cards" ref={row} onPointerEnter={() => (paused.current = true)} onPointerLeave={() => (paused.current = false)} onTouchStart={() => (paused.current = true)} onTouchEnd={() => setTimeout(() => (paused.current = false), 4000)}>
          {items.map((i) => (
            <article key={i.id} className="ds-card rise">
              <div className="ds-ph">{i.image ? <img src={i.image} alt={i.title} loading="lazy" /> : null}</div>
              <h3>{i.title}</h3>
              <p>{i.was && <s style={{ opacity: 0.5, marginRight: 8 }}>{i.was}</s>}{i.price}</p>
              {i.kind === "digital" ? <button onClick={() => add(i)}>{i.access === "free" ? "Get it free" : label(i)}</button> : i.external_url ? <a href={i.external_url} target="_blank" rel="noreferrer">Buy on Amazon</a> : null}
            </article>
          ))}
        </div>
        </div>
      </section>

      <section className="ds-enc">
        <img src={t.enc_photo} alt="" />
        <div className="ds-enc-copy rise">
          <h2 className="ds-script">{t.enc_title}</h2>
          <p className="ds-mono">{t.enc_body}</p>
        </div>
      </section>
    </div>
  )
}

export const DORRAINE_CSS = String.raw`
.st .ds-intro{background:url(${P}/paper-band.jpg) center bottom/cover;padding:110px 24px 150px;text-align:center}
.st .ds-intro p{max-width:760px;margin:0 auto 26px;font:400 15px/1.75 "Courier Prime",monospace;color:#2B2520}
.st .ds-split{display:grid;grid-template-columns:52% 48%;background:#fff;padding:10px 0 10px 10px;align-items:center}
.st .ds-photo img{display:block;width:100%;aspect-ratio:427/453;object-fit:cover;object-position:45% 40%}
.st .ds-copy{text-align:center;padding:40px 6vw}
.st .ds-script{margin:0;font:400 clamp(34px,3.4vw,52px)/1.1 var(--script);color:#2B2520}
.st .ds-mono{margin:16px 0 0;font:400 16px/1.6 "Courier Prime",monospace;letter-spacing:.04em;color:#2B2520}
.st .ds-body{margin:22px auto 0;max-width:520px;font:400 17px/1.5 var(--body);color:#3B332B}
.st .ds-link{display:inline-block;margin-top:26px;font:400 22px var(--body);color:inherit;text-decoration:none;background:none;border:0;cursor:pointer;padding:8px 0;border-bottom:1px solid transparent}
.st .ds-link:hover{border-bottom-color:currentColor}
.st .ds-royal{position:relative;z-index:2;height:56vw;min-height:520px;overflow:hidden;color:#F7F0E4}
.st .ds-royal>img,.st .ds-enc>img{position:absolute;inset:0;width:100%;height:100%;object-fit:cover}
.st .ds-over{position:absolute;inset:0;display:flex;flex-direction:column;align-items:center;justify-content:center;text-align:center;padding:0 24px;margin-top:-4vw}
.st .ds-royal .ds-script{color:#F7F0E4;font-size:clamp(48px,5.6vw,84px)}
.st .ds-spaced{margin:6px 0 0;font:400 clamp(16px,1.5vw,22px) "Courier Prime",monospace;letter-spacing:.42em;padding-left:.42em}
.st .ds-rule{width:120px;height:1px;background:rgba(247,240,228,.8);margin:16px 0 6px}
.st .ds-royal .ds-body{color:#F2EADF;max-width:500px;text-shadow:0 1px 10px rgba(40,25,20,.35)}
.st .ds-res{background:#F8F0E3;padding:80px max(3vw,20px) 130px}
.st .ds-res{position:relative}.st .ds-mono-h{margin:0 0 50px;font:400 26px "Courier Prime",monospace;color:#2B2520}
.st .ds-rail{position:relative;--cw:clamp(220px,21vw,300px)}
.st .ds-arw{position:absolute;z-index:3;top:calc(var(--cw) * 215 / 166 / 2);transform:translateY(-50%);width:54px;height:54px;border-radius:999px;border:0;display:grid;place-items:center;cursor:pointer;color:#fff;background:rgba(58,56,54,.55);-webkit-backdrop-filter:blur(6px);backdrop-filter:blur(6px);transition:background .25s}
.st .ds-arw:hover{background:rgba(40,38,36,.72)}
.st .ds-arw.prev{left:10px}.st .ds-arw.next{right:10px}
.st .ds-cards{display:flex;gap:40px;overflow-x:auto;scroll-snap-type:x mandatory;padding:0 0 18px;scrollbar-width:thin;-webkit-overflow-scrolling:touch}
.st .ds-card{flex:0 0 clamp(220px,21vw,300px);scroll-snap-align:start;text-align:center;display:flex;flex-direction:column}
.st .ds-ph{aspect-ratio:166/215;background:#E9DFD0;overflow:hidden}
.st .ds-ph img{display:block;width:100%;height:100%;object-fit:cover;transition:transform 1s ease}
.st .ds-card:hover .ds-ph img{transform:scale(1.04)}
.st .ds-card h3{margin:16px 0 0;font:400 18px/1.3 var(--serif);text-transform:capitalize}
.st .ds-card p{margin:6px 0 0;font:italic 400 17px var(--body)}
.st .ds-card button,.st .ds-card a{margin:12px auto 0;display:inline-flex;align-items:center;min-height:44px;padding:0 20px;background:none;border:1px solid #2B2520;font:400 10px var(--sans);letter-spacing:.3em;text-transform:uppercase;cursor:pointer;color:#2B2520;text-decoration:none}
.st .ds-enc{position:relative;height:56vw;min-height:560px;overflow:hidden;color:#F7F0E4}
.st .ds-enc>img{object-position:50% 4%}
.st .ds-enc-copy{position:absolute;right:6vw;bottom:9%;width:min(440px,40%);text-align:center}
.st .ds-enc .ds-script{color:#F7F0E4;font-size:clamp(30px,2.6vw,40px);text-shadow:0 1px 14px rgba(30,20,10,.45)}
.st .ds-enc .ds-mono{color:#F7F0E4;text-align:left;font-size:14px;text-shadow:0 1px 10px rgba(30,20,10,.6)}
@media(min-width:700px){.st .ds-split{position:sticky;top:0;z-index:1}.st .ds-res,.st .ds-enc,.st .foot{position:relative;z-index:2}.st .ds-royal{box-shadow:0 -24px 60px rgba(30,20,10,.18)}}
@media(max-width:699px){
  .st .ds-intro{padding:70px 22px 110px}.st .ds-intro p{font-size:14px}
  .st .ds-split{grid-template-columns:1fr;padding:0}.st .ds-copy{padding:44px 24px 60px}
  .st .ds-royal{height:auto;min-height:640px}.st .ds-over{margin-top:0}
  .st .ds-mono-h{margin-bottom:70px;font-size:22px}.st .ds-rail{--cw:72vw}.st .ds-arw{width:46px;height:46px}.st .ds-card{flex-basis:72vw}
  .st .ds-enc{height:auto;min-height:0;display:flex;flex-direction:column}.st .ds-enc>img{position:static;height:110vw}
  .st .ds-enc-copy{position:static;width:auto;padding:36px 24px 50px;background:#2B2520}.st .ds-enc .ds-mono{text-align:center}
}
`
