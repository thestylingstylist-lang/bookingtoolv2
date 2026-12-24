"use client"

import { useMemo, useState } from "react"
import { loadStripe, type Appearance } from "@stripe/stripe-js"
import { Elements, PaymentElement, useElements, useStripe } from "@stripe/react-stripe-js"
import { startCardChange, finishCardChange } from "../../billing"

const appearance: Appearance = {
  theme: "flat",
  variables: { fontFamily: "system-ui, sans-serif", fontSizeBase: "15px", colorPrimary: "#22201D", colorBackground: "#FBFCF9", colorText: "#22201D", colorDanger: "#9A3B2E", borderRadius: "0px" },
  rules: { ".Input": { border: "0", borderBottom: "1px solid #CFCBC3", boxShadow: "none", backgroundColor: "transparent", padding: "10px 0" }, ".Label": { fontSize: "11px", color: "#8B867E" } },
}

// "Change card": opens a card box right here, saves the card, and uses it from now on.
export default function CardChange({ stripeKey }: { stripeKey: string }) {
  const [secret, setSecret] = useState<string | null>(null)
  const [err, setErr] = useState("")
  const [busy, setBusy] = useState(false)
  const stripe = useMemo(() => (stripeKey ? loadStripe(stripeKey) : null), [stripeKey])
  if (!secret) return (
    <div className="flex items-center gap-4">
      <button disabled={busy} onClick={async () => { setBusy(true); const r = await startCardChange(); setBusy(false); r.ok ? setSecret(r.secret) : setErr(r.error) }} className="bg-lxink px-6 py-3 text-[13.5px] text-white disabled:opacity-60">{busy ? "One moment…" : "Change card"}</button>
      {err && <span className="text-[13px] text-[#9A3B2E]">{err}</span>}
    </div>
  )
  return stripe ? <Elements stripe={stripe} options={{ clientSecret: secret, appearance }}><Form onCancel={() => setSecret(null)} /></Elements> : null
}

function Form({ onCancel }: { onCancel: () => void }) {
  const stripe = useStripe()
  const elements = useElements()
  const [busy, setBusy] = useState(false)
  const [msg, setMsg] = useState("")
  async function save(e: React.FormEvent) {
    e.preventDefault()
    if (!stripe || !elements) return
    setBusy(true); setMsg("")
    const r = await stripe.confirmSetup({ elements, redirect: "if_required", confirmParams: { return_url: `${location.origin}/shop/manage/settings/plan/manage?done=card` } })
    if (r.error) { setBusy(false); return setMsg(r.error.message ?? "That card didn't save.") }
    const ok = await finishCardChange(r.setupIntent!.id)
    if (!ok.ok) { setBusy(false); return setMsg("That card didn't save. Please try again.") }
    location.href = "/shop/manage/settings/plan/manage?done=card"
  }
  return (
    <form onSubmit={save} className="grid max-w-[520px] gap-5">
      <p className="m-0 text-[14px] text-lxink">Your card goes straight to our secure payment processor. We never see the number.</p>
      <PaymentElement options={{ layout: "accordion" }} />
      {msg && <p className="m-0 text-[13px] text-[#9A3B2E]">{msg}</p>}
      <span className="flex items-center gap-4"><button disabled={busy || !stripe} className="bg-lxink px-6 py-3 text-[13.5px] text-white disabled:opacity-60">{busy ? "Saving…" : "Save new card"}</button><button type="button" onClick={onCancel} className="text-[13.5px] text-lxsoft">Never mind</button></span>
    </form>
  )
}
