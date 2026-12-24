"use client"

import { useMemo, useState } from "react"
import { loadStripe } from "@stripe/stripe-js"
import { Elements, PaymentElement, useElements, useStripe } from "@stripe/react-stripe-js"
import { startShop } from "./actions"

export default function ShopForm({ stripeKey, refSlug = "" }: { stripeKey: string; refSlug?: string }) {
  const stripePromise = useMemo(() => (stripeKey ? loadStripe(stripeKey) : null), [stripeKey])
  if (!stripePromise) return <p className="err">Payments are being connected. Please check back shortly.</p>
  return (
    <Elements
      stripe={stripePromise}
      options={{
        mode: "subscription",
        amount: 999,
        currency: "usd",
        appearance: {
          theme: "flat",
          variables: { colorPrimary: "#1F1C18", colorText: "#1F1C18", colorBackground: "#ffffff", borderRadius: "0px", fontFamily: "'Cutive Mono', 'Courier New', monospace", fontSizeBase: "15px" },
          rules: { ".Input": { border: "1px solid rgba(31,28,24,.18)" }, ".Tab": { border: "1px solid rgba(31,28,24,.14)" } },
        },
        fonts: [{ cssSrc: "https://fonts.googleapis.com/css2?family=Cutive+Mono&display=swap" }],
      }}
    >
      <Form refSlug={refSlug} />
    </Elements>
  )
}

function Form({ refSlug }: { refSlug: string }) {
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
      const r = await startShop({ ...f, ref: refSlug })
      if (!r.ok) return setErr(r.error)
      const { error } = await stripe.confirmPayment({ elements, clientSecret: r.clientSecret, confirmParams: { return_url: r.returnUrl } })
      if (error) setErr(error.message ?? "Your payment didn't go through. Try another card.")
    } finally {
      setBusy(false)
    }
  }

  return (
    <form onSubmit={submit} className="sf">
      <label className="f">Your name<input value={f.name} onChange={set("name")} autoComplete="name" required /></label>
      <label className="f">Email<input type="email" value={f.email} onChange={set("email")} autoComplete="email" required /></label>
      <label className="f">Business name<input value={f.business} onChange={set("business")} autoComplete="organization" /></label>
      <div className="pay"><PaymentElement options={{ layout: "tabs" }} /></div>
      {err && <p className="err" role="alert">{err}</p>}
      <button className="btn buy" type="submit" disabled={!stripe || busy}>{busy ? "Starting…" : "Start my shop · $9.99/month"}</button>
    </form>
  )
}
