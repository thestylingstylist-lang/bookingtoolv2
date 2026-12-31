"use client"
// "What else could you be selling?": four words across the page like a menu. The one picked
// fills the width below as a split, its words on the left and its page on the right.
import { useState } from "react"

export type Tab = { k: string; h: string; line: string; img: string; alt: string }

export default function ProductTabs({ tabs }: { tabs: Tab[] }) {
  const [on, setOn] = useState(0)
  const t = tabs[on]
  return (
    <>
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
    </>
  )
}
