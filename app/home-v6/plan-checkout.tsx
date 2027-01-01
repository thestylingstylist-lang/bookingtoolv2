"use client"
// Checkout on the homepage: tap a plan's button and payment slides in from the right.
// They pay for that plan right there, monthly or yearly, and land on the welcome page.
import { useEffect, useMemo, useState } from "react"
import { loadStripe } from "@stripe/stripe-js"
import { Elements, PaymentElement, useElements, useStripe } from "@stripe/react-stripe-js"
import { startShop } from "../shop/actions"

const PLANS: Record<string, { name: string; month: number; year: number }> = {
  jumpstart: { name: "Business Jumpstart", month: 999, year: 10900 },
  starter: { name: "Starter", month: 2900, year: 28900 },
  growth: { name: "Growth", month: 5900, year: 58900 },
  scale: { name: "Scale", month: 12900, year: 128900 },
}
const usd = (c: number) => "$" + (c % 100 ? (c / 100).toFixed(2) : (c / 100).toLocaleString("en-US"))

export default function PlanCheckout({ stripeKey }: { stripeKey: string }) {
  const [pick, setPick] = useState<{ plan: string; yearly: boolean } | null>(null)
  const stripePromise = useMemo(() => (stripeKey ? loadStripe(stripeKey) : null), [stripeKey])

  useEffect(() => {
    const onClick = (e: MouseEvent) => {
      const b = (e.target as HTMLElement).closest<HTMLElement>("[data-plan]")
      if (!b || !PLANS[b.dataset.plan!]) return
      e.preventDefault()
      setPick({ plan: b.dataset.plan!, yearly: b.dataset.yearly === "1" })
    }
    const onKey = (e: KeyboardEvent) => { if (e.key === "Escape") setPick(null) }
    document.addEventListener("click", onClick)
    document.addEventListener("keydown", onKey)
    return () => { document.removeEventListener("click", onClick); document.removeEventListener("keydown", onKey) }
  }, [])
  useEffect(() => { document.body.style.overflow = pick ? "hidden" : ""; return () => { document.body.style.overflow = "" } }, [pick])

  const p = pick ? PLANS[pick.plan] : null
  const cents = p && pick ? (pick.yearly ? p.year : p.month) : 0

  return (
    <div className={"pc" + (pick ? " on" : "")} aria-hidden={!pick}>
      <div className="pc-back" onClick={() => setPick(null)} />
      <aside className="pc-panel" role="dialog" aria-modal="true" aria-label="Checkout">
        <button type="button" className="pc-x" onClick={() => setPick(null)} aria-label="Close">&times;</button>
        {p && pick && (
          <>
            <p className="pc-tag">{pick.plan === "jumpstart" ? "New Year special" : "Your plan"}</p>
            <h2 className="pc-h">{p.name}</h2>
            <p className="pc-amt">{usd(cents)}<span>{pick.yearly ? " a year" : " a month"}</span></p>
            <p className="pc-note">100% money-back guarantee. Cancel anytime.</p>
            {stripePromise ? (
              <Elements
                key={pick.plan + pick.yearly}
                stripe={stripePromise}
                options={{
                  mode: "subscription",
                  amount: cents,
                  currency: "usd",
                  appearance: {
                    theme: "flat",
                    variables: { colorPrimary: "#1A1A1A", colorText: "#1A1A1A", colorBackground: "#ffffff", borderRadius: "12px", fontFamily: "Jost, system-ui, sans-serif", fontSizeBase: "15px" },
                    rules: { ".Input": { border: "1px solid #E3DFD9" }, ".Tab": { border: "1px solid #E3DFD9" } },
                  },
                  fonts: [{ cssSrc: "https://fonts.googleapis.com/css2?family=Jost:wght@300;400;500&display=swap" }],
                }}
              >
                <PayForm plan={pick.plan} yearly={pick.yearly} label={`Pay ${usd(cents)} and start`} />
              </Elements>
            ) : <p className="pc-err">Payments are being connected. Please check back shortly.</p>}
          </>
        )}
      </aside>
      <style>{CSS}</style>
    </div>
  )
}

function PayForm({ plan, yearly, label }: { plan: string; yearly: boolean; label: string }) {
  const stripe = useStripe()
  const elements = useElements()
  const [busy, setBusy] = useState(false)
  const [err, setErr] = useState("")
  const [f, setF] = useState({ name: "", email: "", business: "" })
  const set = (k: keyof typeof f) => (e: React.ChangeEvent<HTMLInputElement>) => setF({ ...f, [k]: e.target.value })

  async function submit(e: React.FormEvent) {
    e.preventDefault()
    if (!stripe || !elements) return
    setErr("")
    setBusy(true)
    try {
      const { error: checkErr } = await elements.submit()
      if (checkErr) return setErr(checkErr.message ?? "Check your payment details.")
      const r = await startShop({ ...f, plan, yearly })
      if (!r.ok) return setErr(r.error)
      const { error } = await stripe.confirmPayment({ elements, clientSecret: r.clientSecret, confirmParams: { return_url: r.returnUrl } })
      if (error) setErr(error.message ?? "Your payment didn\u2019t go through. Try another card.")
    } finally {
      setBusy(false)
    }
  }

  return (
    <form onSubmit={submit} className="pc-form">
      <label>Your name<input value={f.name} onChange={set("name")} autoComplete="name" required /></label>
      <label>Email<input type="email" value={f.email} onChange={set("email")} autoComplete="email" required /></label>
      <label>Business name<input value={f.business} onChange={set("business")} autoComplete="organization" /></label>
      <div className="pc-pay"><PaymentElement options={{ layout: "tabs" }} /></div>
      {err && <p className="pc-err" role="alert">{err}</p>}
      <button className="pc-btn" type="submit" disabled={!stripe || busy}>{busy ? "Starting\u2026" : label}</button>
    </form>
  )
}

const CSS = String.raw`
.pc{position:fixed;inset:0;z-index:90;pointer-events:none}
.pc.on{pointer-events:auto}
.pc-back{position:absolute;inset:0;background:rgba(28,27,25,.45);opacity:0;transition:opacity .3s}
.pc.on .pc-back{opacity:1}
.pc-panel{position:absolute;right:0;top:0;height:100%;width:min(560px,100vw);overflow-y:auto;background:#F7F4EF;color:#1A1A1A;padding:64px clamp(24px,4vw,48px) 48px;transform:translateX(100%);transition:transform .45s cubic-bezier(.2,.8,.2,1);font-family:Jost,system-ui,sans-serif;font-weight:300}
.pc.on .pc-panel{transform:none}
.pc-x{position:absolute;top:18px;right:20px;border:0;background:none;font-size:30px;line-height:1;color:#6B655C;cursor:pointer}
.pc-tag{margin:0;font-size:12px;font-weight:500;letter-spacing:.18em;text-transform:uppercase;color:#6B655C}
.pc-h{margin:12px 0 0;font-family:"Cormorant Garamond",Georgia,serif;font-weight:400;font-size:44px;line-height:1.05}
.pc-amt{margin:18px 0 0;font-size:40px;line-height:1;letter-spacing:-.02em;font-variant-numeric:lining-nums}
.pc-amt span{font-size:15px;letter-spacing:0;color:#6B655C}
.pc-note{margin:12px 0 28px;font-size:14px;color:#6B655C}
.pc-form{display:grid;gap:16px}
.pc-form label{display:grid;gap:6px;font-size:13px;color:#6B655C}
.pc-form input{font:inherit;font-size:15px;color:#1A1A1A;background:#fff;border:1px solid #E3DFD9;border-radius:12px;padding:13px 14px;outline:none}
.pc-form input:focus{border-color:#1A1A1A}
.pc-pay{margin-top:4px}
.pc-err{margin:0;color:#A3392F;font-size:14px}
.pc-btn{margin-top:8px;border:0;border-radius:999px;background:#1A1A1A;color:#fff;font:500 15px Jost,system-ui,sans-serif;letter-spacing:.06em;padding:18px 24px;cursor:pointer}
.pc-btn:disabled{opacity:.6;cursor:default}
@media (prefers-reduced-motion:reduce){.pc-panel,.pc-back{transition:none}}
`
