"use client"

import { useMemo, useState } from "react"
import { loadStripe } from "@stripe/stripe-js"
import { Elements, PaymentElement, useElements, useStripe } from "@stripe/react-stripe-js"
import { startPurchase } from "./actions"

type Purchase = "monthly" | "year" | "atelier"

const PLANS: Record<Purchase, { item: string; label: string; note: string; cents: number; was?: number; split: boolean }> = {
  monthly: { item: "The Marvberry Suite", label: "Monthly", note: "Immediate access. Personal setup assistance included.", cents: 15000, split: false },
  year: { item: "The Marvberry Suite", label: "Prepaid year", note: "12 months for the price of 11.", cents: 165000, was: 180000, split: true },
  atelier: { item: "The Atelier", label: "Private commission", note: "Made entirely around you.", cents: 250000, split: true },
}

const SUITE = [
  ["Your paperwork, handled", "Diana drafts offers, follow-ups and agreements"],
  ["Nothing goes out without you", "You approve every message"],
  ["Clients book you, on your terms", "Your own booking page, in your brand"],
  ["A private suite for every client", "No logins, no passwords"],
  ["Signatures without the chase", "Agreements signed online"],
  ["Every deal at a glance", "Progress and next steps in one place"],
  ["Your digital business card", "Ready to share, wherever you meet people"],
  ["Ready in one call", "No setup on your end"],
]
const ATELIER = [
  ["Everything in the Suite", "Diana, booking, client suites, your digital business card"],
  ["Your brand, everywhere", "Designed around your name"],
  ["Your paperwork, built in", "Your agreements and forms"],
  ["Your process, kept", "Built the way you already work"],
  ["Room for your team", "For established agents and teams"],
  ["A private handover", "From consultation to handover, ten at a time"],
]

const usd = (c: number) => `$${(c / 100).toLocaleString("en-US", { maximumFractionDigits: 0 })}`

export default function CheckoutForm({ start, stripeKey }: { start: Purchase; stripeKey: string }) {
  const [plan, setPlan] = useState<Purchase>(start)
  const stripePromise = useMemo(() => (stripeKey ? loadStripe(stripeKey) : null), [stripeKey])
  const p = PLANS[plan]
  const options = {
    mode: plan === "monthly" ? ("subscription" as const) : ("payment" as const),
    amount: p.cents,
    currency: "usd",
    appearance: {
      theme: "flat" as const,
      variables: { colorPrimary: "#1F1C18", colorText: "#1F1C18", colorBackground: "#ffffff", borderRadius: "0px", fontFamily: "'Cutive Mono', 'Courier New', monospace", fontSizeBase: "15px" },
      rules: { ".Input": { border: "1px solid rgba(31,28,24,.18)" }, ".Tab": { border: "1px solid rgba(31,28,24,.14)" } },
    },
    fonts: [{ cssSrc: "https://fonts.googleapis.com/css2?family=Cutive+Mono&display=swap" }],
  }
  return (
    <div className="cols">
      <div>
        <p className="lab">Checkout</p>
        <h1>Get your Marvberry suite.</h1>

        <section className="sec">
          <h2>Your plan</h2>
          <div className="plans">
            {(Object.keys(PLANS) as Purchase[]).map((k) => (
              <label key={k} className={`plan${plan === k ? " on" : ""}`}>
                <input type="radio" name="plan" checked={plan === k} onChange={() => setPlan(k)} />
                <div>
                  <b>{PLANS[k].item}</b>
                  <span>{PLANS[k].label} · {PLANS[k].note}</span>
                </div>
                <div className="pr">
                  {PLANS[k].was ? <s>{usd(PLANS[k].was!)}</s> : null}
                  {usd(PLANS[k].cents)}
                  <small>{k === "monthly" ? "per month" : k === "year" ? "for 12 months" : "commission"}</small>
                </div>
              </label>
            ))}
          </div>
        </section>

        {stripePromise ? (
          <Elements key={plan} stripe={stripePromise} options={options}>
            <Form plan={plan} />
          </Elements>
        ) : (
          <p className="err">Payments are being connected. Please check back shortly.</p>
        )}
      </div>

      <aside className="sum" aria-label="Order summary">
        <p className="lab">Order summary</p>
        <div className="it">
          <div>
            <b>{p.item}</b>
            <span>{p.label}</span>
          </div>
          <div className="amt">{usd(p.was ?? p.cents)}</div>
        </div>
        <ul>
          {(plan === "atelier" ? ATELIER : SUITE).map(([t, d]) => (
            <li key={t}>{t}<small>{d}</small></li>
          ))}
        </ul>
        <div className="rows">
          <div className="row"><span>Subtotal</span><span>{usd(p.was ?? p.cents)}</span></div>
          {p.was ? <div className="row"><span>One month free</span><span>&minus;{usd(p.was - p.cents)}</span></div> : null}
          <div className="row tot"><span>Total today</span><span>{usd(p.cents)}</span></div>
        </div>
        <p className="then">
          {plan === "monthly" ? "Then $150 each month." : plan === "year" ? "After 12 months, $150 a month." : "Your consultation is booked next."}
        </p>
      </aside>
    </div>
  )
}

function Form({ plan }: { plan: Purchase }) {
  const stripe = useStripe()
  const elements = useElements()
  const [busy, setBusy] = useState(false)
  const [err, setErr] = useState("")
  const [f, setF] = useState({ fullName: "", businessName: "", email: "", password: "" })
  const set = (k: keyof typeof f) => (e: React.ChangeEvent<HTMLInputElement>) => setF({ ...f, [k]: e.target.value })

  async function submit(e: React.FormEvent) {
    e.preventDefault()
    if (!stripe || !elements) return
    setErr("")
    setBusy(true)
    try {
      const { error: checkErr } = await elements.submit()
      if (checkErr) return setErr(checkErr.message ?? "Check your payment details.")
      const r = await startPurchase({ purchase: plan, ...f })
      if (!r.ok) return setErr(r.error)
      const { error } = await stripe.confirmPayment({ elements, clientSecret: r.clientSecret, confirmParams: { return_url: r.returnUrl } })
      if (error) setErr(error.message ?? "Your payment didn't go through. Try another card.")
    } finally {
      setBusy(false)
    }
  }

  return (
    <form onSubmit={submit}>
      <section className="sec">
        <h2>Contact</h2>
        <div className="fields">
          <div className="fields two">
            <label className="f">Full name<input value={f.fullName} onChange={set("fullName")} autoComplete="name" required /></label>
            <label className="f">Business or brokerage<input value={f.businessName} onChange={set("businessName")} autoComplete="organization" /></label>
          </div>
          <label className="f">Email<input type="email" value={f.email} onChange={set("email")} autoComplete="email" required /></label>
        </div>
      </section>

      <section className="sec">
        <h2>Your account</h2>
        <label className="f">Create a password<input type="password" value={f.password} onChange={set("password")} autoComplete="new-password" minLength={8} required placeholder="At least 8 characters" /></label>
      </section>

      <section className="sec">
        <h2>Payment</h2>
        {PLANS[plan].split && <p className="split">Want to split your payment?</p>}
        <div className="pay">
          <PaymentElement options={{ layout: "tabs" }} />
        </div>
      </section>

      {err && <p className="err" role="alert">{err}</p>}
      <button className="btn buy" type="submit" disabled={!stripe || busy}>
        {busy ? "Completing…" : "Complete purchase"}
      </button>
      <p className="guar">Backed by our 30-day money-back guarantee.</p>
      <p className="fine">By completing your purchase you agree to the <a href="/terms">Terms</a>.</p>
    </form>
  )
}
