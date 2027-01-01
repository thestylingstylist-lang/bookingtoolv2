"use client"
// Checkout for a Marvberry plan, like a store's cart: it slides in from the right and fills the screen,
// with the plan and total on the left and details and payment on the right. They pay for that plan, monthly or yearly, and land on the welcome page.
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
  const stripePromise = useMemo(() => (stripeKey ? loadStripe(stripeKey) : null), [stripeKey])
  const [pick, setPick] = useState<{ plan: string; yearly: boolean } | null>(null)
  const [prefill, setPrefill] = useState({ name: "", email: "", business: "" })

  // A personal link from a Marvberry email (?checkout=jumpstart&name=&email=&business=) opens checkout straight away, filled in.
  useEffect(() => {
    const q = new URLSearchParams(location.search)
    const plan = q.get("checkout") ?? ""
    if (!PLANS[plan]) return
    setPrefill({ name: (q.get("name") ?? "").slice(0, 80), email: (q.get("email") ?? "").slice(0, 120), business: (q.get("business") ?? "").slice(0, 80) })
    setPick({ plan, yearly: q.get("billing") === "yearly" })
  }, [])

  // Any plan button opens checkout; it slides in from the right like the shop's bag, and fills the screen.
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

  const key = pick && PLANS[pick.plan] ? pick.plan : "jumpstart"
  const yearly = !!pick?.yearly
  const p = PLANS[key]
  const cents = yearly ? p.year : p.month
  return (
    <div className={"pc" + (pick ? " on" : "")} aria-hidden={!pick}>
      <div className="pc-sheet" role="dialog" aria-modal="true" aria-label="Checkout">
        <header className="pc-top">
          <span className="pc-logo"><img src="/marvberry-wordmark.png" alt="Marvberry" /></span>
          <button type="button" className="pc-back" onClick={() => setPick(null)}>&larr; Back to plans</button>
        </header>
        {pick && (
          <main className="pc-main">
            <section className="pc-sum">
              <p className="pc-tag">{key === "jumpstart" ? "New Year special" : "Your plan"}</p>
              <h1 className="pc-h">{p.name}</h1>
              <p className="pc-amt">{usd(cents)}<span>{yearly ? " a year" : " a month"}</span></p>
              <button type="button" className="pc-switch" onClick={() => setPick({ plan: key, yearly: !yearly })}>{yearly ? "Pay monthly instead" : "Pay yearly instead"}</button>
              <div className="pc-lines">
                <p><span>{p.name}, {yearly ? "yearly" : "monthly"}</span><span>{usd(cents)}</span></p>
                <p className="pc-total"><span>Due today</span><span>{usd(cents)}</span></p>
              </div>
              <p className="pc-note">100% money-back guarantee. Cancel anytime.</p>
            </section>
            <section className="pc-pay-col">
              <h2 className="pc-h2">Your details</h2>
              {stripePromise ? (
                <Elements
                  key={key + yearly}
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
                  <PayForm plan={key} yearly={yearly} label={`Pay ${usd(cents)} and start`} prefill={prefill} />
                </Elements>
              ) : <p className="pc-err">Payments are being connected. Please check back shortly.</p>}
            </section>
          </main>
        )}
      </div>
      <style>{CSS}</style>
    </div>
  )
}

function PayForm({ plan, yearly, label, prefill }: { plan: string; yearly: boolean; label: string; prefill: { name: string; email: string; business: string } }) {
  const stripe = useStripe()
  const elements = useElements()
  const [busy, setBusy] = useState(false)
  const [err, setErr] = useState("")
  const [f, setF] = useState(prefill)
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
.pc{position:fixed;inset:0;z-index:90;pointer-events:none;color:#1A1A1A;font-family:Jost,system-ui,sans-serif;font-weight:300}
.pc.on{pointer-events:auto}
.pc-sheet{position:absolute;inset:0;overflow-y:auto;background:#F7F4EF;transform:translateX(100%);transition:transform .5s cubic-bezier(.2,.8,.2,1)}
.pc.on .pc-sheet{transform:none}
@media (prefers-reduced-motion:reduce){.pc-sheet{transition:none}}
.pc-top{display:flex;align-items:center;justify-content:space-between;padding:22px clamp(20px,5vw,80px)}
.pc-logo img{height:26px;width:auto;display:block}
.pc-back{border:0;background:none;font:inherit;cursor:pointer;color:#6B655C;font-size:14.5px;text-decoration:none}.pc-back:hover{color:#1A1A1A}
.pc-main{display:grid;grid-template-columns:minmax(0,5fr) minmax(0,6fr);gap:clamp(40px,7vw,120px);max-width:1280px;margin:0 auto;padding:clamp(32px,5vw,72px) clamp(20px,5vw,80px) clamp(72px,8vw,120px);align-items:start}
.pc-tag{margin:0;font-size:12px;font-weight:500;letter-spacing:.18em;text-transform:uppercase;color:#6B655C}
.pc-h{margin:14px 0 0;font-family:"Cormorant Garamond",Georgia,serif;font-weight:400;font-size:clamp(44px,5vw,72px);line-height:1.02}
.pc-amt{margin:22px 0 0;font-size:clamp(40px,4vw,56px);line-height:1;letter-spacing:-.02em;font-variant-numeric:lining-nums}
.pc-amt span{font-size:16px;letter-spacing:0;color:#6B655C}
.pc-switch{display:inline-block;margin-top:14px;border:0;background:none;padding:0;font:inherit;font-size:14px;color:#1A1A1A;text-decoration:underline;text-underline-offset:4px;cursor:pointer}
.pc-lines{margin-top:40px;border-top:1px solid #1A1A1A}
.pc-lines p{display:flex;justify-content:space-between;margin:0;padding:16px 0;border-bottom:1px solid #E3DFD9;font-size:16px}
.pc-total{font-weight:500}
.pc-note{margin:18px 0 0;font-size:14px;color:#6B655C}
.pc-pay-col{background:#fff;border-radius:28px;padding:clamp(28px,4vw,48px)}
.pc-h2{margin:0 0 24px;font-family:"Cormorant Garamond",Georgia,serif;font-weight:400;font-size:32px}
.pc-form{display:grid;gap:16px}
.pc-form label{display:grid;gap:6px;font-size:13px;color:#6B655C}
.pc-form input{font:inherit;font-size:15px;color:#1A1A1A;background:#fff;border:1px solid #E3DFD9;border-radius:12px;padding:13px 14px;outline:none}
.pc-form input:focus{border-color:#1A1A1A}
.pc-pay{margin-top:4px}
.pc-err{margin:0;color:#A3392F;font-size:14px}
.pc-btn{margin-top:8px;border:0;border-radius:999px;background:#1A1A1A;color:#fff;font:500 15px Jost,system-ui,sans-serif;letter-spacing:.06em;padding:18px 24px;cursor:pointer}
.pc-btn:disabled{opacity:.6;cursor:default}
@media (max-width:900px){.pc-main{grid-template-columns:1fr}}
`
