"use client"
// Start here: the first thing a new owner sees. One step at a time, each with one button that does it.
import { useState, useTransition } from "react"
import { markStep, hideStart } from "./actions"

export type Step = { key: string; title: string; text: string; button: string; href?: string; copy?: string; newTab?: boolean; done: boolean }

export default function StartHere({ name, steps }: { name: string; steps: Step[] }) {
  const firstOpen = Math.max(0, steps.findIndex((s) => !s.done))
  const [at, setAt] = useState(firstOpen)
  const [done, setDone] = useState<Set<string>>(new Set(steps.filter((s) => s.done).map((s) => s.key)))
  const [copied, setCopied] = useState(false)
  const [gone, setGone] = useState(false)
  const [, start] = useTransition()
  if (gone) return null
  const s = steps[at]
  const all = steps.every((x) => done.has(x.key))
  const finish = (k: string) => {
    setDone((d) => new Set(d).add(k))
    start(() => { markStep(k) })
    const next = steps.findIndex((x, i) => i > at && !done.has(x.key) && x.key !== k)
    if (next >= 0) setTimeout(() => setAt(next), 350)
  }
  const go = () => {
    if (s.copy) { navigator.clipboard?.writeText(s.copy).catch(() => {}); setCopied(true); setTimeout(() => setCopied(false), 2200) }
    if (s.href) { if (s.newTab) window.open(s.href, "_blank", "noopener"); else window.location.href = s.href }
    if (!s.done) finish(s.key)
  }

  return (
    <section className="sh">
      <div className="sh-top">
        <div>
          <p className="sh-k">Start here</p>
          <h2 className="sh-h">{all ? `${name} is ready.` : "How Marvberry works, in a few steps"}</h2>
        </div>
        <button type="button" className="sh-hide" onClick={() => { setGone(true); start(() => { hideStart() }) }}>{all ? "Close" : "Hide for now"}</button>
      </div>
      <ol className="sh-steps">
        {steps.map((x, i) => (
          <li key={x.key}>
            <button type="button" onClick={() => setAt(i)} className={(i === at ? "on " : "") + (done.has(x.key) ? "ok" : "")}>
              <span className="sh-n">{done.has(x.key) ? "✓" : i + 1}</span><span className="sh-t">{x.title}</span>
            </button>
          </li>
        ))}
      </ol>
      {all ? (
        <div className="sh-body"><p className="sh-p">You&rsquo;ve seen how it all fits together. From here, your day shows up below: bookings, clients and anything that needs you.</p></div>
      ) : (
        <div className="sh-body" key={s.key}>
          <p className="sh-step">Step {at + 1} of {steps.length}</p>
          <p className="sh-title">{s.title}</p>
          <p className="sh-p">{s.text}</p>
          <div className="sh-row">
            <button type="button" className="sh-btn" onClick={go}>{s.copy && copied ? "Copied" : s.button}</button>
            {!done.has(s.key) ? <button type="button" className="sh-link" onClick={() => finish(s.key)}>I&rsquo;ve done this</button>
              : at < steps.length - 1 && <button type="button" className="sh-link" onClick={() => setAt(at + 1)}>Next step</button>}
          </div>
        </div>
      )}
      <style>{`
        .sh{border-radius:24px;background:#fff;padding:clamp(24px,3.4vw,40px);box-shadow:0 1px 2px rgba(22,21,26,.04)}
        .sh-top{display:flex;flex-wrap:wrap;align-items:flex-start;justify-content:space-between;gap:16px}
        .sh-k{margin:0;font-size:11px;font-weight:500;letter-spacing:.2em;text-transform:uppercase;color:#8a857d}
        .sh-h{margin:8px 0 0;font-family:'Cormorant Garamond',Georgia,serif;font-weight:400;font-size:clamp(28px,3vw,36px);line-height:1.08;color:#16151A}
        .sh-hide{border:0;background:none;font-size:13px;color:#8a857d;cursor:pointer;padding:4px 0}
        .sh-steps{list-style:none;margin:26px 0 0;padding:0;display:grid;grid-template-columns:repeat(${steps.length},minmax(0,1fr));gap:8px}
        .sh-steps button{width:100%;display:flex;align-items:center;gap:10px;border:0;background:none;padding:12px 0 0;border-top:2px solid #ECE8E2;text-align:left;cursor:pointer;color:#8a857d;font-size:13px}
        .sh-steps button.on{border-top-color:#16151A;color:#16151A}
        .sh-steps button.ok .sh-n{background:#C6EE6A;color:#16151A}
        .sh-n{flex:none;display:grid;place-items:center;width:24px;height:24px;border-radius:50%;background:#F4F2EF;font-size:11.5px;color:#16151A}
        .sh-t{line-height:1.3}
        .sh-body{margin-top:26px;max-width:640px;animation:shIn .35s ease both}
        @keyframes shIn{from{opacity:0;transform:translateY(6px)}to{opacity:1;transform:none}}
        .sh-step{margin:0;font-size:12px;color:#8a857d}
        .sh-title{margin:6px 0 0;font-family:'Cormorant Garamond',Georgia,serif;font-size:clamp(24px,2.4vw,30px);color:#16151A}
        .sh-p{margin:8px 0 0;font-size:15.5px;line-height:1.65;color:#5C5852}
        .sh-row{display:flex;flex-wrap:wrap;align-items:center;gap:20px;margin-top:22px}
        .sh-btn{border:0;border-radius:999px;background:#16151A;color:#fff;padding:13px 26px;font-size:14px;cursor:pointer}
        .sh-link{border:0;background:none;font-size:13.5px;color:#16151A;text-decoration:underline;text-underline-offset:4px;cursor:pointer}
        @media (max-width:640px){.sh-steps{grid-template-columns:repeat(${steps.length},minmax(0,1fr))}.sh-t{display:none}}
        @media (prefers-reduced-motion: reduce){.sh-body{animation:none}}
      `}</style>
    </section>
  )
}
