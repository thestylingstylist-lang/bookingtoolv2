"use client"
// "What else could you be selling?": four words across the page like a menu. The one picked
// fills the width below as a split, its words on the left and its page on the right.
// While it's on screen it moves to the next one by itself every few seconds; hovering holds it.
import { useEffect, useRef, useState } from "react"

export type Tab = { k: string; h: string; line: string; img: string; alt: string }

export default function ProductTabs({ tabs }: { tabs: Tab[] }) {
  const [on, setOn] = useState(0)
  const [hold, setHold] = useState(false)
  const [seen, setSeen] = useState(false)
  const box = useRef<HTMLDivElement>(null)
  useEffect(() => {
    const el = box.current
    if (!el) return
    const io = new IntersectionObserver(([e]) => setSeen(e.isIntersecting), { threshold: 0.3 })
    io.observe(el)
    return () => io.disconnect()
  }, [])
  useEffect(() => {
    if (!seen || hold || matchMedia("(prefers-reduced-motion: reduce)").matches) return
    const id = setTimeout(() => setOn((i) => (i + 1) % tabs.length), 4500)
    return () => clearTimeout(id)
  }, [on, seen, hold, tabs.length])
  const t = tabs[on]
  return (
    <div ref={box} onMouseEnter={() => setHold(true)} onMouseLeave={() => setHold(false)}>
      <div className="h6-tabs" role="tablist" aria-label="What you can sell">
        {tabs.map((x, i) => (
          <button key={x.k} type="button" role="tab" id={`h6-tab-${i}`} aria-selected={i === on} aria-controls="h6-tab-panel" className={i === on ? "on" : ""} onClick={() => setOn(i)}>{x.k}</button>
        ))}
      </div>
      <div className="h6-tab-panel" id="h6-tab-panel" role="tabpanel" aria-labelledby={`h6-tab-${on}`} key={t.k}>
        <div className="h6-tab-copy">
          <h3>{t.h}</h3>
          <p>{t.line}</p>
        </div>
        <img className="h6-tab-pic" src={`/home/v6/${t.img}.webp`} alt={t.alt} />
      </div>
    </div>
  )
}
