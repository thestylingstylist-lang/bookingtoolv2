"use client"

import { Component, useEffect, useMemo, useState } from "react"
import { loadStripe, type Appearance } from "@stripe/stripe-js"
import { CheckoutElementsProvider, PaymentElement, useCheckoutElements } from "@stripe/react-stripe-js/checkout"
import { startShopPlan } from "../manage/settings/billing"

// The same look as store checkout: underlined fields, no boxes.
const appearance: Appearance = {
  theme: "flat",
  variables: { fontFamily: "Jost, system-ui, sans-serif", fontSizeBase: "15px", colorPrimary: "#22201D", colorBackground: "#FBFCF9", colorText: "#22201D", colorTextSecondary: "#8B867E", colorTextPlaceholder: "#A9A49B", colorDanger: "#9A3B2E", borderRadius: "0px", spacingUnit: "4px" },
  rules: {
    ".Input": { border: "0", borderBottom: "1px solid #CFCBC3", boxShadow: "none", backgroundColor: "transparent", padding: "10px 0" },
    ".Input:focus": { borderBottomColor: "#22201D", boxShadow: "none" },
    ".Label": { fontSize: "11px", color: "#8B867E" },
    ".Tab": { border: "1px solid #E4E2DC", boxShadow: "none", backgroundColor: "transparent" },
    ".Tab--selected": { borderColor: "#22201D", boxShadow: "none" },
  },
}

export default function PlanCheckout({ store, stripeKey, start = startShopPlan }: { store: string; stripeKey: string; start?: () => Promise<{ ok: true; secret: string; email: string } | { ok: false; error: string }> }) {
  const [secret, setSecret] = useState<string | null>(null)
  const [err, setErr] = useState("")
  useEffect(() => { start().then((r) => (r.ok ? setSecret(r.secret) : setErr(r.error))) }, [])
  const stripe = useMemo(() => (stripeKey ? loadStripe(stripeKey) : null), [stripeKey])
  const fallback = <Shell store={store} total="$9.99"><p className={err ? "err" : "mute"}>{err || "Getting your checkout ready…"}</p></Shell>
  if (!secret || !stripe) return fallback
  return (
    <Safe store={store}>
      <CheckoutElementsProvider stripe={stripe} options={{ clientSecret: secret, elementsOptions: { appearance, fonts: [{ family: "Jost", src: `url(${location.origin}/fonts/jost-400.woff2)`, weight: "400" }] } }}>
        <Pay store={store} />
      </CheckoutElementsProvider>
    </Safe>
  )
}

function Shell({ store, total, children }: { store: string; total: string; children: React.ReactNode }) {
  return (
    <div className="co page">
      <main className="main">
        <div className="top">
          <a className="mark" href="/shop/manage/settings">marvberry</a>
          <span className="k">Payment</span>
        </div>
        <div className="body">
          <div><span className="k">Checkout</span></div>
          <div>{children}</div>
        </div>
      </main>
      <aside className="side">
        <div className="row" style={{ alignItems: "baseline", padding: 0, marginBottom: 14 }}><h2>Your order</h2><a className="mute" style={{ fontSize: 12 }} href="/shop/manage/settings">Back</a></div>
        <div className="mi">
          <span className="ph" />
          <div><b>Marvberry Shop</b><small>Monthly &middot; New Year&rsquo;s price</small></div>
          <span>$9.99</span>
        </div>
        <p className="mute" style={{ fontSize: 12.5, margin: "14px 0 0" }}>Your store, your community and your booking, for {store}.</p>
        <div className="tot"><span className="k">Total today</span><b>{total}</b></div>
        <p className="mute" style={{ fontSize: 12, margin: "10px 0 0" }}>Renews each month. Cancel anytime from Settings.</p>
      </aside>
    </div>
  )
}

function Pay({ store }: { store: string }) {
  const r = useCheckoutElements()
  const [busy, setBusy] = useState(false)
  const [msg, setMsg] = useState("")
  const [agree, setAgree] = useState(false)
  if (r.type === "loading") return <Shell store={store} total="$9.99"><p className="mute">Getting your checkout ready…</p></Shell>
  if (r.type === "error") return <Shell store={store} total="$9.99"><p className="err">{r.error.message}</p></Shell>
  const c = r.checkout
  async function pay(e: React.FormEvent) {
    e.preventDefault()
    setMsg("")
    if (!agree) return setMsg("Please accept the terms to start your plan.")
    setBusy(true)
    const res = await c.confirm()
    // On success Stripe brings her back to Settings with a thank-you note.
    if (res.type === "error") { setBusy(false); setMsg(res.error.message) }
  }
  return (
    <Shell store={store} total={c.total.total.amount}>
      <form className="rise" onSubmit={pay}>
        <h1>How would you like to pay?</h1>
        <p className="mute" style={{ margin: 0 }}>Your card goes straight to our secure payment processor. We never see the number.</p>
        <div className="pay"><PaymentElement options={{ layout: "accordion" }} /></div>
        <label style={{ display: "flex", gap: 12, alignItems: "flex-start", marginTop: 26, fontSize: 13, cursor: "pointer" }}>
          <input type="checkbox" checked={agree} onChange={(e) => setAgree(e.target.checked)} style={{ width: 16, height: 16, marginTop: 2, accentColor: "#22201D" }} />
          <span>I accept the <a href="/terms" target="_blank" rel="noreferrer" style={{ textDecoration: "underline" }}>terms</a>, and understand my plan renews each month until I cancel.</span>
        </label>
        {msg && <p className="err">{msg}</p>}
        <button className="dark" style={{ marginTop: 24 }} disabled={busy || !c.canConfirm}>{busy ? "Saving…" : /^\D*0(\.00)?$/.test(c.total.total.amount) ? "Save my card" : `Pay ${c.total.total.amount}`}</button>
      </form>
    </Shell>
  )
}

// If the card box ever fails to start, she sees a calm note and a way to try again, never a broken page.
class Safe extends Component<{ store: string; children: React.ReactNode }, { err: boolean }> {
  state = { err: false }
  static getDerivedStateFromError() { return { err: true } }
  componentDidCatch(e: unknown) { console.error("[plan checkout]", e) }
  render() {
    return this.state.err
      ? <Shell store={this.props.store} total="$9.99"><p className="mute">The card box didn&rsquo;t load. <a href="/shop/plan" style={{ textDecoration: "underline" }}>Try again</a></p></Shell>
      : this.props.children
  }
}
