"use client"

import { useMemo, useState } from "react"
import { loadStripe } from "@stripe/stripe-js"
import { Elements, PaymentElement, useElements, useStripe } from "@stripe/react-stripe-js"
import { joinWaitlist, confirmHold } from "./actions"

// The invited person's choice: hold a spot with a saved card (nothing charged today), or just leave their email.
export default function WaitlistForm({ stripeKey, refSlug, inviter }: { stripeKey: string; refSlug: string; inviter: string }) {
  const stripePromise = useMemo(() => (stripeKey ? loadStripe(stripeKey) : null), [stripeKey])
  if (!stripePromise) return <p className="err">The list opens shortly. Please check back soon.</p>
  return (
    <Elements stripe={stripePromise} options={{ mode: "setup", currency: "usd", appearance: { theme: "flat", variables: { colorPrimary: "#1F1C18", colorText: "#1F1C18", colorBackground: "#ffffff", borderRadius: "0px", fontFamily: "'Cutive Mono', 'Courier New', monospace", fontSizeBase: "15px" }, rules: { ".Input": { border: "1px solid rgba(31,28,24,.18)" }, ".Tab": { border: "1px solid rgba(31,28,24,.14)" } } }, fonts: [{ cssSrc: "https://fonts.googleapis.com/css2?family=Cutive+Mono&display=swap" }] }}>
      <Form refSlug={refSlug} inviter={inviter} />
    </Elements>
  )
}

function Form({ refSlug, inviter }: { refSlug: string; inviter: string }) {
  const stripe = useStripe()
  const elements = useElements()
  const [hold, setHold] = useState(true)
  const [busy, setBusy] = useState(false)
  const [err, setErr] = useState("")
  const [done, setDone] = useState<"" | "held" | "email">("")
  const [f, setF] = useState({ name: "", email: "", business: "" })
  const set = (k: keyof typeof f) => (e: React.ChangeEvent<HTMLInputElement>) => setF({ ...f, [k]: e.target.value })

  async function submit(e: React.FormEvent) {
    e.preventDefault()
    setErr("")
    setBusy(true)
    try {
      if (hold) {
        if (!stripe || !elements) return
        const { error: checkErr } = await elements.submit()
        if (checkErr) return setErr(checkErr.message ?? "Check your card details.")
        const r = await joinWaitlist({ ...f, ref: refSlug, hold: true })
        if (!r.ok) return setErr(r.error)
        const { error, setupIntent } = await stripe.confirmSetup({ elements, clientSecret: r.secret!, redirect: "if_required", confirmParams: { return_url: `${location.origin}/shop?ref=${refSlug}` } })
        if (error) return setErr(error.message ?? "Your card didn't save. Try another card.")
        const ok = await confirmHold(setupIntent!.id, refSlug)
        if (!ok.ok) return setErr("Your card didn't save. Please try again.")
        setDone("held")
      } else {
        const r = await joinWaitlist({ ...f, ref: refSlug, hold: false })
        if (!r.ok) return setErr(r.error)
        setDone("email")
      }
    } finally {
      setBusy(false)
    }
  }

  if (done) return (
    <div className="sf wl-done">
      <p className="lab">{done === "held" ? "Your spot is held" : "You're on the list"}</p>
      <h2>Thank you, {f.name.split(/\s+/)[0] || "friend"}.</h2>
      <p>{done === "held" ? "Nothing has been charged. When your spot opens, someone from Marvberry will reach out to you personally and start building your store with you. Your first payment goes through that day." : "We'll email you as soon as spots open in the new year, while there are spots left."}</p>
      {inviter && <p>{inviter} will be glad you came.</p>}
    </div>
  )

  return (
    <form onSubmit={submit} className="sf">
      <label className="f">Your name<input value={f.name} onChange={set("name")} autoComplete="name" required /></label>
      <label className="f">Email<input type="email" value={f.email} onChange={set("email")} autoComplete="email" required /></label>
      <label className="f">Business name<input value={f.business} onChange={set("business")} autoComplete="organization" /></label>
      <div className="wl-choice">
        <label className={hold ? "on" : ""}><input type="radio" name="hold" checked={hold} onChange={() => setHold(true)} /><span><b>Hold my spot</b><small>Spots at this price are limited. Save your card to secure yours. Nothing is charged today. When your spot opens, someone from Marvberry reaches out personally and starts building your store with you.</small></span></label>
        <label className={!hold ? "on" : ""}><input type="radio" name="hold" checked={!hold} onChange={() => setHold(false)} /><span><b>Just keep me posted</b><small>We&rsquo;ll email you when spots open, while there are spots left.</small></span></label>
      </div>
      {hold && <div className="pay"><PaymentElement /></div>}
      {hold && <p className="wl-safe"><svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" aria-hidden><rect x="5" y="11" width="14" height="10" rx="1.5" /><path d="M8 11V8a4 4 0 0 1 8 0v3" /></svg>Your card goes straight to our secure payment processor. Marvberry never sees or stores your card number, and it&rsquo;s never shared.</p>}
      {err && <p className="err">{err}</p>}
      <button className="btn buy" type="submit" disabled={busy || (hold && !stripe)}>{busy ? "One moment…" : hold ? "Hold my spot" : "Keep me posted"}</button>
    </form>
  )
}
