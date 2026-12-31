"use client"
// Pricing with one Monthly / Yearly switch. Monthly shows the month price only; Yearly shows the year price and the dollars saved.
import { useState } from "react"

export type Plan = { n: string; m: string; y: string; save?: string; note?: string; items: string[] }

export default function Plans({ plans, start }: { plans: Plan[]; start: string }) {
  const [yearly, setYearly] = useState(false)
  return (
    <>
      <div className="h6-sw" role="group" aria-label="Billing">
        <button type="button" aria-pressed={!yearly} onClick={() => setYearly(false)}>Monthly</button>
        <button type="button" aria-pressed={yearly} onClick={() => setYearly(true)}>Yearly</button>
      </div>
      <ol className="h6-plans">
        {plans.map((p) => (
          <li key={p.n} className="h6-plan">
            <div className="h6-plan-name">
              <h3>{p.n}</h3>
              {p.note && <p className="h6-plan-note">{p.note}</p>}
            </div>
            <ul className="h6-plan-items">{p.items.map((i) => <li key={i}>{i}</li>)}</ul>
            <div className="h6-plan-price">
              <p className="h6-amt">{yearly ? p.y : p.m}<span>{yearly ? " a year" : " a month"}</span></p>
              <p className="h6-save" aria-live="polite">{yearly && p.save ? `You save ${p.save}` : "\u00a0"}</p>
              <a href={start} className="h6-btn">Start selling</a>
            </div>
          </li>
        ))}
      </ol>
    </>
  )
}
