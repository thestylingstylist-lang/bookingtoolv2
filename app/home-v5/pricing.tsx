"use client"
// Pricing with one Monthly / Yearly switch. Only one price shows at a time; the saving shows when Yearly is on.
import { useState } from "react"

export type Tier = { n: string; goal: string; m: string; y: string; save: string; best?: boolean; items: string[] }

export default function Pricing({ tiers, start }: { tiers: Tier[]; start: string }) {
  const [yearly, setYearly] = useState(false)
  const per = yearly ? " a year" : " a month"
  return (
    <>
      <div className="h5-sw" role="group" aria-label="Billing">
        <button type="button" aria-pressed={!yearly} onClick={() => setYearly(false)}>Monthly</button>
        <button type="button" aria-pressed={yearly} onClick={() => setYearly(true)}>Yearly</button>
      </div>
      <div className="h5-jump">
        <div>
          <p className="h5-tag">Business Jumpstart &middot; first 20 stores</p>
          <p className="h5-amt">{yearly ? "$109" : "$9.99"}<span>{per}</span></p>
          <p className="h5-note">Everything in Starter, at the founding price, and we build your store with you. When the 20 spots are gone, Starter is $29.</p>
        </div>
        <a href={start} className="h5-btn h5-btn-lg">Hold my spot</a>
      </div>
      <div className="h5-tiers">
        {tiers.map((t) => (
          <div key={t.n} className={"h5-tier" + (t.best ? " best" : "")}>
            {t.best && <p className="h5-best">Best value</p>}
            <p className="h5-tag">{t.n}</p>
            <h3>{t.goal}</h3>
            <p className="h5-tamt">{yearly ? t.y : t.m}<span>{per}</span></p>
            <p className="h5-yr" aria-live="polite">{yearly ? t.save : "\u00a0"}</p>
            <ul>{t.items.map((i) => <li key={i}>{i}</li>)}</ul>
          </div>
        ))}
      </div>
    </>
  )
}
