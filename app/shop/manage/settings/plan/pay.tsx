"use client"

import { useEffect, useMemo, useState } from "react"
import { loadStripe, type Appearance } from "@stripe/stripe-js"
import { CheckoutElementsProvider, PaymentElement, useCheckoutElements } from "@stripe/react-stripe-js/checkout"
import { startShopPlan } from "../billing"

// Same quiet look as store checkout: underlined fields, no boxes.
const appearance: Appearance = {
  theme: "flat",
  variables: { fontFamily: "system-ui, sans-serif", fontSizeBase: "15px", colorPrimary: "#22201D", colorBackground: "#FBFCF9", colorText: "#22201D", colorTextSecondary: "#8B867E", colorDanger: "#9A3B2E", borderRadius: "0px", spacingUnit: "4px" },
  rules: {
    ".Input": { border: "0", borderBottom: "1px solid #CFCBC3", boxShadow: "none", backgroundColor: "transparent", padding: "10px 0" },
    ".Input:focus": { borderBottomColor: "#22201D", boxShadow: "none" },
    ".Label": { fontSize: "11px", color: "#8B867E" },
    ".Tab": { border: "1px solid #E4E2DC", boxShadow: "none", backgroundColor: "transparent" },
    ".Tab--selected": { borderColor: "#22201D", boxShadow: "none" },
  },
}

export default function PlanPay({ stripeKey }: { stripeKey: string }) {
  const [open, setOpen] = useState<{ secret: string; email: string } | null>(null)
  const [err, setErr] = useState("")
  useEffect(() => { startShopPlan().then((r) => (r.ok ? setOpen({ secret: r.secret, email: r.email }) : setErr(r.error))) }, [])
  const stripe = useMemo(() => (stripeKey ? loadStripe(stripeKey) : null), [stripeKey])
  return (
    <div className="grid gap-14 xl:grid-cols-[1fr_1.1fr]">
      <div className="grid content-start gap-4 border-t border-[#E3DFD9] pt-6">
        <p className="m-0 text-[11px] uppercase tracking-[.16em] text-lxsoft">New Year&rsquo;s price</p>
        <p className="m-0 font-lux text-[40px] leading-tight">Marvberry Shop<br />$9.99 a month</p>
        <p className="m-0 max-w-[440px] text-[14px] leading-relaxed text-lxsoft">Your store, your community and your booking, all in one place. Your first payment is today, then once a month. Cancel anytime.</p>
        <p className="m-0 max-w-[440px] text-[12.5px] text-lxsoft">This is your plan with Marvberry. It&rsquo;s separate from your store&rsquo;s sales, which go straight to your own bank.</p>
      </div>
      <div className="border-t border-[#E3DFD9] pt-6">
        {open && stripe ? (
          <CheckoutElementsProvider stripe={stripe} options={{ clientSecret: open.secret, elementsOptions: { appearance } }}>
            <Pay email={open.email} />
          </CheckoutElementsProvider>
        ) : <p className="m-0 text-[14px] text-lxsoft">{err || "Getting your payment ready…"}</p>}
      </div>
    </div>
  )
}

function Pay({ email }: { email: string }) {
  const r = useCheckoutElements()
  const [busy, setBusy] = useState(false)
  const [msg, setMsg] = useState("")
  const c = r.type === "success" ? r.checkout : null
  useEffect(() => { if (c && email) c.updateEmail(email).catch(() => null) }, [c, email])
  if (r.type === "loading") return <p className="m-0 text-[14px] text-lxsoft">Getting your payment ready…</p>
  if (r.type === "error" || !c) return <p className="m-0 text-[14px] text-[#9A3B2E]">{r.type === "error" ? r.error.message : "Billing couldn't open."}</p>
  async function pay(e: React.FormEvent) {
    e.preventDefault()
    setMsg("")
    setBusy(true)
    const res = await c!.confirm()
    // On success Stripe brings her back to Settings with a thank-you note.
    if (res.type === "error") { setBusy(false); setMsg(res.error.message) }
  }
  return (
    <form onSubmit={pay} className="grid gap-5">
      <p className="m-0 text-[14px] text-lxink">Your card goes straight to our secure payment processor. We never see the number.</p>
      <PaymentElement options={{ layout: "accordion" }} />
      {msg && <p className="m-0 text-[13px] text-[#9A3B2E]">{msg}</p>}
      <button disabled={busy || !c.canConfirm} className="h-12 w-full bg-[#1C1B1A] text-sm text-white disabled:opacity-50">{busy ? "Paying…" : `Pay ${c.total.total.amount} and start`}</button>
    </form>
  )
}
