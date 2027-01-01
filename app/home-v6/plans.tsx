"use client"
// Pricing laid out like the live homepage: one Monthly / Yearly switch, the Jumpstart offer across
// the top, then the three plans side by side. Only one price shows at a time; the saving shows on Yearly.
import { useState } from "react"

export type Plan = { n: string; goal: string; m: string; y: string; save: string; best?: boolean; items: string[] }

export default function Plans({ plans }: { plans: Plan[]; start?: string }) {
  const [yearly, setYearly] = useState(false)
  const per = yearly ? " a year" : " a month"
  return (
    <>
      <div className="h6-sw" role="group" aria-label="Billing">
        <button type="button" aria-pressed={!yearly} onClick={() => setYearly(false)}>Monthly</button>
        <button type="button" aria-pressed={yearly} onClick={() => setYearly(true)}>Yearly</button>
      </div>
      <div className="h6-jump">
        <div>
          <p className="h6-tag">Business Jumpstart &middot; New Year special</p>
          <p className="h6-amt">{yearly ? "$109" : "$9.99"}<span>{per}</span></p>
          <p className="h6-jump-note">Limited spots.</p>
        </div>
        <button type="button" data-plan="jumpstart" data-yearly={yearly ? "1" : "0"} className="h6-btn h6-btn-lg">Claim my spot</button>
      </div>
      <div className="h6-tiers">
        {plans.map((t) => (
          <div key={t.n} className={"h6-tier" + (t.best ? " best" : "")}>
            {t.best && <p className="h6-best">Best value</p>}
            <h3>{t.n}</h3>
            <p className="h6-amt">{yearly ? t.y : t.m}<span>{per}</span></p>
            <p className="h6-yr" aria-live="polite">{yearly ? t.save : "\u00a0"}</p>
            <ul>{t.items.map((i) => <li key={i}>{i}</li>)}</ul>
            <button type="button" data-plan={t.n.toLowerCase()} data-yearly={yearly ? "1" : "0"} className={"h6-btn h6-tier-btn" + (t.best ? "" : " h6-btn-ink")}>Choose {t.n}</button>
          </div>
        ))}
      </div>
    </>
  )
}
