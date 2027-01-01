"use client"
// Welcome questions, one to a screen. Each answer slides the next question up (Typeform style).
// Enter moves on, the arrows go back and forth, and every answer is saved as it's given.
import { useEffect, useMemo, useRef, useState, useTransition } from "react"
import { saveWelcome } from "./actions"
import Help from "../manage/help"

export type Saved = { owner_name: string; business: string; size: string; revenue: string; selling: string; status: string; from: string; bring: string; at: string }
type Key = keyof Saved

type Q =
  | { id: string; kind: "text"; key: Key; q: (a: Saved) => string; sub?: string | ((a: Saved) => string); placeholder: string }
  | { id: string; kind: "one"; key: Key; q: (a: Saved) => string; sub?: string; options: string[] }
  | { id: string; kind: "many"; key: Key; q: (a: Saved) => string; sub?: string; options: string[] }
  | { id: string; kind: "hello" | "bring" | "stripe" | "look" | "done"; q: (a: Saved) => string; sub?: string | ((a: Saved) => string) }

const first = (n: string) => n.trim().split(/\s+/)[0] || ""
const EXISTING = "I'm bringing one over"

const QS: Q[] = [
  // When checkout already gave us both the name and the business, this is the first screen instead of asking again.
  { id: "hello", kind: "hello", q: (a) => `Welcome to Marvberry, ${first(a.owner_name)}.`, sub: (a) => `Let's get your back office set up for ${a.business}. A few quick things about you and your business, and you're in.` },
  { id: "name", kind: "text", key: "owner_name", q: () => "Welcome to Marvberry. What should we call you?", sub: "Let's get your back office set up. A few quick things about you and your business, and you're in.", placeholder: "Your name" },
  { id: "business", kind: "text", key: "business", q: (a) => `Welcome to Marvberry${first(a.owner_name) ? `, ${first(a.owner_name)}` : ""}. What's your business called?`, sub: "Let's get your back office set up. A few quick things about you and your business, and you're in.", placeholder: "Your business name" },
  { id: "size", kind: "one", key: "size", q: () => "Who's running the show with you?", options: ["Just me", "Me and a partner", "A small team", "A full crew"] },
  { id: "revenue", kind: "one", key: "revenue", q: () => "Where do you hope the business lands this year?", sub: "A rough guess is perfect. This stays private.", options: ["Under $50K", "$50K to $250K", "$250K to $1M", "Over $1M"] },
  { id: "selling", kind: "many", key: "selling", q: () => "What are we setting up for you?", sub: "Pick everything you'd like to offer.", options: ["Shop", "Booking", "Coaching", "Community"] },
  { id: "status", kind: "one", key: "status", q: () => "Is this your first store, or are you bringing one over?", options: ["This is my first", EXISTING] },
  { id: "from", kind: "one", key: "from", q: () => "Love it. Where does it live now?", options: ["Shopify", "Acuity", "Wix", "Calendly", "Somewhere else"] },
  { id: "bring", kind: "bring", q: (a) => `Let's move your store over${a.from && a.from !== "Somewhere else" ? ` from ${a.from}` : ""}.` },
  { id: "stripe", kind: "stripe", q: () => "Now let's get you paid.", sub: "Connect your Stripe, and the money from every sale goes straight to your bank." },
  { id: "look", kind: "look", q: () => "Now the fun part. Pick your look.", sub: "Choose a design, and see your own business in it." },
  { id: "done", kind: "done", q: (a) => `${a.business || "Your business"} is ready.` },
]

const IMPORT: Record<string, { href: string; how: string; button: string }> = {
  Shopify: { href: "/shop/manage/products/import", how: "Download your products file from Shopify, then drop it in. Your products, photos, descriptions and prices come straight across.", button: "Bring my products over" },
  Wix: { href: "/shop/manage/products/import", how: "Download your products file from Wix, then drop it in. Your products, photos, descriptions and prices come straight across.", button: "Bring my products over" },
  Acuity: { href: "/shop/manage/services/import", how: "Paste your Acuity booking link. Your services, prices and times come straight across.", button: "Bring my services over" },
}

export default function Welcome({ saved, slug, connect, connected, back }: { saved: Saved; slug: string; connect: string; connected: boolean; back: "" | "connected" | "again" }) {
  const [a, setA] = useState<Saved>(saved)
  // They typed their name at checkout, so we greet them by it and don't ask again.
  const [knewName] = useState(!!saved.owner_name.trim())
  const [knewBusiness] = useState(!!saved.business.trim() && saved.business.trim() !== "My business")
  // Never ask for what checkout already gave us.
  const flowFor = (status: string) => QS.filter((x) => {
    if (x.id === "from" || x.id === "bring") return status === EXISTING
    if (x.id === "name") return !knewName
    if (x.id === "business") return !knewBusiness
    if (x.id === "hello") return knewName && knewBusiness
    return true
  })
  const flow = useMemo(() => flowFor(a.status), [a.status])
  const startAt = () => {
    if (back) return Math.max(0, flow.findIndex((q) => q.id === "stripe"))
    const i = flow.findIndex((q) => q.id === a.at)
    return i >= 0 ? i : 0
  }
  const [at, setAt] = useState(startAt)
  const [dir, setDir] = useState<1 | -1>(1)
  const [err, setErr] = useState("")
  const [help, setHelp] = useState(false)
  const [, start] = useTransition()
  const input = useRef<HTMLInputElement>(null)
  const q = flow[Math.min(at, flow.length - 1)]

  const save = (patch: Partial<Record<Key | "onboard", string>>) => start(() => { saveWelcome(patch) })
  const go = (to: number) => {
    const n = Math.max(0, Math.min(flow.length - 1, to))
    if (n === at) return
    setErr("")
    setDir(n > at ? 1 : -1)
    setAt(n)
    save({ at: flow[n].id, ...(flow[n].kind === "done" ? { onboard: "done" } : {}) })
  }
  const next = () => {
    if ("key" in q && q.kind === "text" && !a[q.key].trim()) { setErr(q.id === "name" ? "Tell us your name." : "Tell us your business name."); return }
    if ("key" in q && q.kind !== "text" && !a[q.key]) { setErr(q.kind === "many" ? "Choose at least one." : "Choose one."); return }
    go(at + 1)
  }
  const pick = (key: Key, v: string, many: boolean) => {
    if (many) {
      const set = new Set(a[key].split(",").filter(Boolean))
      set.has(v) ? set.delete(v) : set.add(v)
      const val = [...set].join(",")
      setA((x) => ({ ...x, [key]: val }))
      save({ [key]: val })
      return
    }
    setA((x) => ({ ...x, [key]: v }))
    save({ [key]: v })
    setErr("")
    // A single choice moves on by itself, like Typeform.
    setTimeout(() => {
      const f = flowFor(key === "status" ? v : a.status)
      const n = Math.min(f.length - 1, f.findIndex((x) => x.id === q.id) + 1)
      setDir(1); setAt(n); save({ at: f[n].id })
    }, 380)
  }

  useEffect(() => { if (q.kind === "text") setTimeout(() => input.current?.focus(), 450) }, [q.id, q.kind])
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (help) return
      if (e.key === "Enter" && !e.shiftKey) { if (q.kind === "text" || q.kind === "many" || q.kind === "hello") { e.preventDefault(); next() } return }
      if (q.kind === "one" || q.kind === "many") {
        const i = "ABCDEFG".indexOf(e.key.toUpperCase())
        if (i >= 0 && i < q.options.length && !(e.target instanceof HTMLInputElement)) pick(q.key, q.options[i], q.kind === "many")
      }
    }
    addEventListener("keydown", onKey)
    return () => removeEventListener("keydown", onKey)
  })

  const imp = IMPORT[a.from]
  const link = `marvberry.com/store/${slug}`
  const progress = Math.round((at / (flow.length - 1)) * 100)

  return (
    <div className="wf">
      <div className="wf-bar" aria-hidden><span style={{ width: `${progress}%` }} /></div>
      <header className="wf-top"><img src="/marvberry-wordmark.png" alt="Marvberry" /><span className="wf-lab">Setting up your back office</span></header>

      <main className="wf-stage">
        <section key={q.id} className={"wf-q " + (dir === 1 ? "up" : "down")} aria-live="polite">
          {q.kind !== "done" && <p className="wf-n">{at + 1}<span aria-hidden>&rarr;</span></p>}
          <h1 className="wf-h">{q.q(a)}</h1>
          {q.sub && <p className="wf-sub">{typeof q.sub === "function" ? q.sub(a) : q.sub}</p>}

          {q.kind === "text" && (
            <input ref={input} className="wf-in" value={a[q.key]} placeholder={q.placeholder} autoComplete={q.id === "name" ? "name" : "organization"}
              onChange={(e) => { const v = e.target.value; setA((x) => ({ ...x, [q.key]: v })); setErr("") }}
              onBlur={() => save({ [q.key]: a[q.key] })} />
          )}

          {(q.kind === "one" || q.kind === "many") && (
            <div className="wf-opts" role={q.kind === "many" ? "group" : "radiogroup"}>
              {q.options.map((o, i) => {
                const on = q.kind === "many" ? a[q.key].split(",").includes(o) : a[q.key] === o
                return (
                  <button key={o} type="button" role={q.kind === "many" ? "checkbox" : "radio"} aria-checked={on} className={"wf-opt" + (on ? " on" : "")} onClick={() => pick(q.key, o, q.kind === "many")}>
                    <span className="wf-key">{"ABCDEFG"[i]}</span>{o}{on && <span className="wf-tick" aria-hidden>&#10003;</span>}
                  </button>
                )
              })}
            </div>
          )}

          {q.kind === "hello" && (
            <div className="wf-row"><button type="button" className="wf-btn" onClick={() => go(at + 1)}>Let&rsquo;s begin</button></div>
          )}

          {q.kind === "bring" && (
            <div className="wf-block">
              <p className="wf-sub">{imp ? imp.how : "Tell us where your store is now, and we'll bring it over with you."}</p>
              <div className="wf-row">
                {imp
                  ? <a className="wf-btn" href={imp.href} onClick={() => save({ bring: "now", at: "stripe" })}>{imp.button}</a>
                  : <button type="button" className="wf-btn" onClick={() => { save({ bring: "help" }); setHelp(true) }}>Bring it over with us</button>}
                <button type="button" className="wf-later" onClick={() => { setA((x) => ({ ...x, bring: "later" })); save({ bring: "later" }); go(at + 1) }}>Do it later</button>
              </div>
              {imp && <button type="button" className="wf-help" onClick={() => setHelp(true)}>Need help bringing it over?</button>}
            </div>
          )}

          {q.kind === "stripe" && (
            <div className="wf-block">
              {connected ? <p className="wf-good">&#10003; Your Stripe is connected.</p> : back === "again" ? <p className="wf-sub">Stripe wasn&rsquo;t connected that time. Pick up where you left off.</p> : null}
              <div className="wf-row">
                {connected ? <button type="button" className="wf-btn" onClick={() => go(at + 1)}>Continue</button> : <a className="wf-btn" href={connect}>Connect your Stripe</a>}
                {!connected && <button type="button" className="wf-later" onClick={() => go(at + 1)}>Do it later</button>}
              </div>
            </div>
          )}

          {q.kind === "look" && (
            <div className="wf-block">
              <div className="wf-row">
                <a className="wf-btn" href="/shop/manage/page" onClick={() => save({ at: "done" })}>Choose my look</a>
                <button type="button" className="wf-later" onClick={() => go(at + 1)}>Do it later</button>
              </div>
            </div>
          )}

          {q.kind === "done" && (
            <div className="wf-block">
              <p className="wf-sub">Your store lives at <b>{link}</b>. Everything you set aside is waiting in your back office.</p>
              <div className="wf-row"><a className="wf-btn" href="/shop/manage">Open my back office</a></div>
            </div>
          )}

          {(q.kind === "text" || q.kind === "many") && (
            <div className="wf-row">
              <button type="button" className="wf-btn" onClick={next}>OK <span aria-hidden>&#10003;</span></button>
              <span className="wf-hint">press <b>Enter &#8629;</b></span>
            </div>
          )}
          {err && <p className="wf-err" role="alert">{err}</p>}
        </section>
      </main>

      <nav className="wf-nav" aria-label="Move between questions">
        <button type="button" onClick={() => go(at - 1)} disabled={at === 0} aria-label="Previous question">&#8963;</button>
        <button type="button" onClick={next} disabled={at >= flow.length - 1 || q.kind === "hello" || q.kind === "bring" || q.kind === "stripe" || q.kind === "look"} aria-label="Next question">&#8964;</button>
      </nav>

      <Help open={help} setOpen={setHelp} topic={help && a.from ? `Bringing my store over from ${a.from}` : undefined} />
      <style>{CSS}</style>
    </div>
  )
}

const CSS = String.raw`
html,body{margin:0;background:#fff}
.wf{min-height:100vh;display:flex;flex-direction:column;color:#1A1A1A;font:300 17px/1.6 Jost,system-ui,sans-serif;-webkit-font-smoothing:antialiased;background:#fff}
.wf-bar{position:fixed;top:0;left:0;right:0;height:3px;background:#E8E3DB;z-index:5}
.wf-bar span{display:block;height:100%;background:#1A1A1A;transition:width .5s cubic-bezier(.2,.8,.2,1)}
.wf-top{padding:26px clamp(20px,5vw,80px)}
.wf-top{display:flex;align-items:center;justify-content:space-between;gap:16px}
.wf-top img{height:26px;width:auto;display:block}
.wf-lab{font-size:12px;font-weight:500;letter-spacing:.16em;text-transform:uppercase;color:#6B655C}
.wf-stage{flex:1;display:flex;align-items:center;padding:0 clamp(20px,8vw,160px) clamp(80px,12vh,140px);overflow:hidden}
.wf-q{width:100%;max-width:820px}
.wf-q.up{animation:wfUp .6s cubic-bezier(.2,.8,.2,1) both}
.wf-q.down{animation:wfDown .6s cubic-bezier(.2,.8,.2,1) both}
@keyframes wfUp{from{opacity:0;transform:translateY(70px)}to{opacity:1;transform:none}}
@keyframes wfDown{from{opacity:0;transform:translateY(-70px)}to{opacity:1;transform:none}}
.wf-n{margin:0 0 14px;font-size:14px;font-weight:500;color:#6B655C;display:flex;gap:8px;align-items:center}
.wf-h{margin:0;font-family:"Cormorant Garamond",Georgia,serif;font-weight:400;font-size:clamp(34px,4.4vw,60px);line-height:1.08;letter-spacing:-.01em;text-wrap:balance}
.wf-sub{margin:16px 0 0;font-size:clamp(17px,1.5vw,20px);color:#6B655C;max-width:640px}
.wf-sub b{color:#1A1A1A;font-weight:500}
.wf-in{display:block;width:100%;margin-top:40px;border:0;border-bottom:1.5px solid #CFC9BF;background:transparent;padding:0 0 12px;font:300 clamp(24px,2.6vw,34px) Jost,system-ui,sans-serif;color:#1A1A1A;outline:none;border-radius:0}
.wf-in:focus{border-bottom-color:#1A1A1A}
.wf-in::placeholder{color:#BDB6AB}
.wf-opts{display:grid;gap:12px;margin-top:36px;max-width:520px}
.wf-opt{display:flex;align-items:center;gap:16px;width:100%;text-align:left;border:1px solid #D9D3C9;background:#fff;border-radius:14px;padding:15px 18px;font:400 18px Jost,system-ui,sans-serif;color:#1A1A1A;cursor:pointer;transition:border-color .2s,background .2s,transform .15s}
.wf-opt:hover{border-color:#1A1A1A}
.wf-opt:active{transform:scale(.99)}
.wf-opt.on{border-color:#1A1A1A;background:#1A1A1A;color:#fff}
.wf-key{display:grid;place-items:center;flex:none;width:28px;height:28px;border:1px solid currentColor;border-radius:8px;font-size:12.5px;font-weight:500;opacity:.7}
.wf-tick{margin-left:auto}
.wf-block{margin-top:8px}
.wf-row{display:flex;flex-wrap:wrap;align-items:center;gap:22px;margin-top:36px}
.wf-btn{display:inline-flex;align-items:center;gap:10px;border:0;border-radius:999px;background:#1A1A1A;color:#fff;font:500 15px Jost,system-ui,sans-serif;letter-spacing:.04em;padding:17px 30px;cursor:pointer;text-decoration:none}
.wf-btn:hover{opacity:.9}
.wf-later{border:0;background:none;padding:0;font:inherit;font-size:15px;color:#6B655C;cursor:pointer;text-decoration:underline;text-underline-offset:4px}
.wf-later:hover{color:#1A1A1A}
.wf-help{display:block;margin-top:26px;border:0;background:none;padding:0;font:inherit;font-size:14.5px;color:#1A1A1A;cursor:pointer;text-decoration:underline;text-underline-offset:4px}
.wf-hint{font-size:13px;color:#8A847A}
.wf-hint b{font-weight:500;color:#1A1A1A}
.wf-good{margin:20px 0 0;font-size:17px}
.wf-err{margin:18px 0 0;display:inline-block;background:#F8E1D8;color:#8A3B22;border-radius:8px;padding:6px 12px;font-size:14px}
.wf-nav{position:fixed;right:clamp(16px,3vw,40px);bottom:clamp(16px,3vw,36px);display:flex;gap:2px;z-index:4}
.wf-nav button{width:44px;height:40px;border:0;background:#1A1A1A;color:#fff;font-size:18px;line-height:1;cursor:pointer}
.wf-nav button:first-child{border-radius:10px 0 0 10px}.wf-nav button:last-child{border-radius:0 10px 10px 0}
.wf-nav button:disabled{opacity:.35;cursor:default}
@media (max-width:640px){.wf-opts{max-width:none}.wf-row{gap:18px}.wf-hint{display:none}}
@media (prefers-reduced-motion:reduce){.wf-q.up,.wf-q.down{animation:none}.wf-bar span{transition:none}}
`
