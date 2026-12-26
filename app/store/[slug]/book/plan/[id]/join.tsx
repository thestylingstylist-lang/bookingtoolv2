"use client"

import { useMemo, useState } from "react"
import { loadStripe } from "@stripe/stripe-js"
import { CheckoutElementsProvider, PaymentElement, useCheckoutElements } from "@stripe/react-stripe-js/checkout"
import { joinPlan } from "../../actions"

export default function JoinPlan({ slug, store, planId, price, stripeKey }: { slug: string; store: string; planId: string; price: string; stripeKey: string }) {
  const [f, setF] = useState({ name: "", email: "" })
  const [busy, setBusy] = useState(false)
  const [err, setErr] = useState("")
  const [pay, setPay] = useState<{ secret: string; account: string } | null>(null)
  const stripe = useMemo(() => (pay ? loadStripe(stripeKey, { stripeAccount: pay.account }) : null), [pay, stripeKey])
  if (pay && stripe) return (
    <section className="bk-rise">
      <h1>Your card</h1>
      <p className="mute">It goes straight to {store}&rsquo;s secure payment processor.</p>
      <CheckoutElementsProvider stripe={stripe} options={{ clientSecret: pay.secret }}><Pay price={price} /></CheckoutElementsProvider>
    </section>
  )
  return (
    <form className="bk-rise" onSubmit={async (e) => { e.preventDefault(); setBusy(true); setErr(""); const r = await joinPlan(slug, planId, f.name, f.email); setBusy(false); if (r.ok) setPay({ secret: r.secret, account: r.account }); else setErr(r.error) }}>
      <p className="k">Join</p>
      <h1>Become a member</h1>
      <label className="f"><span>Your name</span><input required value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} /></label>
      <label className="f"><span>Email</span><input required type="email" value={f.email} onChange={(e) => setF({ ...f, email: e.target.value })} /></label>
      {err && <p className="err">{err}</p>}
      <button className="bk-dark" disabled={busy}>{busy ? "One moment…" : "Continue"}</button>
    </form>
  )
}

function Pay({ price }: { price: string }) {
  const r = useCheckoutElements()
  const [busy, setBusy] = useState(false)
  const [msg, setMsg] = useState("")
  if (r.type === "loading") return <p className="mute">Getting your card box ready…</p>
  if (r.type === "error") return <p className="err">Payment couldn&rsquo;t open. You haven&rsquo;t been charged.</p>
  const c = r.checkout
  return (
    <form onSubmit={async (e) => { e.preventDefault(); setBusy(true); try { const res = await c.confirm(); if (res.type === "error") { setMsg(res.error.message); setBusy(false) } } catch { setMsg("Something went wrong on our side, and you haven't been charged."); setBusy(false) } }}>
      <div className="bk-card"><PaymentElement options={{ layout: "accordion" }} /></div>
      {msg && <p className="err">{msg}</p>}
      <button className="bk-dark" disabled={busy || !c.canConfirm}>{busy ? "Joining…" : `Join for ${price}`}</button>
    </form>
  )
}
