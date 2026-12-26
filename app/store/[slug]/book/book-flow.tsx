"use client"

// Booking a service: pick a day and a time, say who it's for, then pay the deposit if there is one.
// Each step slides up into place, the same way her checkout moves.
import { useEffect, useMemo, useState } from "react"
import { loadStripe, type Appearance } from "@stripe/stripe-js"
import { CheckoutElementsProvider, PaymentElement, useCheckoutElements } from "@stripe/react-stripe-js/checkout"
import { timesFor, priceCheck, book } from "./actions"

type Day = { key: string; dow: string; date: string; month: string }
type Svc = { id: string; name: string; description: string | null; minutes: string; price: number; deposit: number }
const money = (c: number) => `$${(c / 100).toLocaleString("en-US", { minimumFractionDigits: c % 100 ? 2 : 0 })}`

const appearance: Appearance = {
  theme: "flat",
  variables: { fontFamily: "Jost, system-ui, sans-serif", fontSizeBase: "15px", colorPrimary: "#22201D", colorBackground: "#FBFAF8", colorText: "#22201D", colorTextSecondary: "#8B867E", colorDanger: "#9A3B2E", borderRadius: "0px" },
  rules: { ".Input": { border: "0", borderBottom: "1px solid #CFCBC3", boxShadow: "none", backgroundColor: "transparent", padding: "10px 0" }, ".Input:focus": { borderBottomColor: "#22201D", boxShadow: "none" }, ".Label": { fontSize: "11px", color: "#8B867E" }, ".Tab": { border: "1px solid #E4E2DC", boxShadow: "none" }, ".Tab--selected": { borderColor: "#22201D" } },
}

export default function BookFlow({ slug, store, svc, days, team, stripeKey }: { slug: string; store: string; svc: Svc; days: Day[]; team: { id: string; name: string }[]; stripeKey: string }) {
  const [step, setStep] = useState<"time" | "you" | "pay">("time")
  const [day, setDay] = useState(days[0]?.key ?? "")
  const [who, setWho] = useState<string>("")
  const [times, setTimes] = useState<{ at: string; staffId: string; label: string }[] | null>(null)
  const [at, setAt] = useState<{ at: string; label: string } | null>(null)
  const [f, setF] = useState({ name: "", email: "", phone: "", note: "" })
  const [friend, setFriend] = useState<{ name: string; email: string; phone: string } | null>(null)
  const [price, setPrice] = useState({ price: svc.price, deposit: svc.deposit, tier: "New" })
  const [busy, setBusy] = useState(false)
  const [err, setErr] = useState("")
  const [pay, setPay] = useState<{ secret: string; account: string } | null>(null)

  useEffect(() => { setTimes(null); setAt(null); timesFor(slug, svc.id, day, who || null).then(setTimes) }, [day, who, slug, svc.id])
  const dayLabel = days.find((d) => d.key === day)
  const set = (k: keyof typeof f) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => setF((v) => ({ ...v, [k]: e.target.value }))

  async function checkPrice() {
    const r = await priceCheck(slug, svc.id, friend?.email || f.email)
    if (r) setPrice({ price: r.price, deposit: r.deposit, tier: r.tier })
  }
  async function go(e: React.FormEvent) {
    e.preventDefault()
    if (!at) return
    setErr(""); setBusy(true)
    const r = await book(slug, { serviceId: svc.id, at: at.at, staffId: who || null, ...f, friend })
    setBusy(false)
    if (!r.ok) { setErr(r.error); if (r.error.startsWith("Someone just took")) { setStep("time"); setTimes(null); timesFor(slug, svc.id, day, who || null).then(setTimes) } return }
    if ("done" in r) { location.href = r.done; return }
    setPay({ secret: r.secret, account: r.account }); setStep("pay")
  }

  const summary = (
    <aside className="bk-side">
      <p className="k">Your booking</p>
      <h2>{svc.name}</h2>
      {svc.description && <p className="mute">{svc.description}</p>}
      <div className="bk-line"><span>How long</span><span>{svc.minutes}</span></div>
      {at && dayLabel && <div className="bk-line"><span>When</span><span>{dayLabel.dow} {dayLabel.month} {dayLabel.date}, {at.label}</span></div>}
      {who && <div className="bk-line"><span>With</span><span>{team.find((t) => t.id === who)?.name}</span></div>}
      <div className="bk-line"><span>Price</span><span>{price.tier === "VIP" && price.price !== svc.price ? <><s className="mute">{money(svc.price)}</s> {money(price.price)}</> : money(price.price)}</span></div>
      {price.tier === "VIP" && <p className="bk-vip">Your VIP price</p>}
      <div className="bk-tot"><span>{price.deposit ? "Non-refundable deposit today" : "Today"}</span><b>{price.deposit ? money(price.deposit) : "$0"}</b></div>
      <p className="mute small">{price.deposit ? `The rest, ${money(Math.max(0, price.price - price.deposit))}, at your visit.` : "Pay at your visit."}</p>
    </aside>
  )

  return (
    <div className="bk">
      <div className="bk-main">
        <ol className="bk-steps">{[["time", "Time"], ["you", "Your details"], ...(price.deposit ? [["pay", "Deposit"]] : [])].map(([k, l], i) => <li key={k} className={step === k ? "on" : ""}>{i + 1}. {l}</li>)}</ol>

        {step === "time" && (
          <section className="bk-rise" key="time">
            <h1>When works for you?</h1>
            {team.length > 1 && (
              <div className="bk-who">
                <button type="button" className={!who ? "on" : ""} onClick={() => setWho("")}>Anyone</button>
                {team.map((t) => <button key={t.id} type="button" className={who === t.id ? "on" : ""} onClick={() => setWho(t.id)}>{t.name}</button>)}
              </div>
            )}
            {days.length === 0 && <p className="mute">No open times right now. Check back soon.</p>}
            <div className="bk-days">
              {days.map((d) => (
                <button key={d.key} type="button" className={d.key === day ? "on" : ""} onClick={() => setDay(d.key)}>
                  <small>{d.dow}</small><b>{d.date}</b><small>{d.month}</small>
                </button>
              ))}
            </div>
            <div className="bk-times">
              {times === null && <p className="mute">Finding open times…</p>}
              {times?.length === 0 && <p className="mute">Nothing open this day. Try another.</p>}
              {times?.map((t) => <button key={t.at} type="button" className={at?.at === t.at ? "on" : ""} onClick={() => setAt({ at: t.at, label: t.label })}>{t.label}</button>)}
            </div>
            <button className="bk-dark" disabled={!at} onClick={() => setStep("you")}>Continue</button>
          </section>
        )}

        {step === "you" && (
          <form className="bk-rise" key="you" onSubmit={go}>
            <h1>Who's coming in?</h1>
            <label className="f"><span>Your name <i className="req" aria-hidden>*</i></span><input required autoComplete="name" value={f.name} onChange={set("name")} /></label>
            <label className="f"><span>Email <i className="req" aria-hidden>*</i></span><input required type="email" autoComplete="email" value={f.email} onChange={set("email")} onBlur={checkPrice} /></label>
            <label className="f"><span>Phone <i className="req" aria-hidden>*</i></span><input required type="tel" autoComplete="tel" pattern="[0-9+()\-. ]{7,}" title="Please add a phone number we can reach you on." value={f.phone} onChange={set("phone")} /></label>
            {friend === null
              ? <button type="button" className="bk-link" onClick={() => setFriend({ name: "", email: "", phone: "" })}>+ I&rsquo;m booking this for someone else</button>
              : (
                <fieldset className="bk-friend">
                  <legend>Who it&rsquo;s for</legend>
                  <label className="f"><span>Their name</span><input required value={friend.name} onChange={(e) => setFriend({ ...friend, name: e.target.value })} /></label>
                  <label className="f"><span>Their email</span><input type="email" value={friend.email} onChange={(e) => setFriend({ ...friend, email: e.target.value })} onBlur={checkPrice} /></label>
                  <label className="f"><span>Their phone</span><input type="tel" value={friend.phone} onChange={(e) => setFriend({ ...friend, phone: e.target.value })} /></label>
                  <button type="button" className="bk-link" onClick={() => { setFriend(null); checkPrice() }}>It&rsquo;s for me after all</button>
                </fieldset>
              )}
            <label className="f"><span>Anything we should know?</span><textarea rows={2} value={f.note} onChange={set("note")} /></label>
            {err && <p className="err">{err}</p>}
            <button className="bk-dark" disabled={busy}>{busy ? "Booking…" : price.deposit ? `Continue to deposit` : "Book it"}</button>
            <button type="button" className="bk-back" onClick={() => setStep("time")}>&larr; Change the time</button>
          </form>
        )}

        {step === "pay" && pay && <Deposit secret={pay.secret} account={pay.account} stripeKey={stripeKey} amount={money(price.deposit)} store={store} />}
      </div>
      {summary}
    </div>
  )
}

function Deposit({ secret, account, stripeKey, amount, store }: { secret: string; account: string; stripeKey: string; amount: string; store: string }) {
  const stripe = useMemo(() => loadStripe(stripeKey, { stripeAccount: account }), [stripeKey, account])
  return (
    <section className="bk-rise" key="pay">
      <h1>Hold your time</h1>
      <p className="mute">A {amount} non-refundable deposit holds your time. Your booking is confirmed once it&rsquo;s paid. Your card goes straight to {store}&rsquo;s secure payment processor.</p>
      <CheckoutElementsProvider stripe={stripe} options={{ clientSecret: secret, elementsOptions: { appearance } }}>
        <PayNow amount={amount} />
      </CheckoutElementsProvider>
    </section>
  )
}

function PayNow({ amount }: { amount: string }) {
  const r = useCheckoutElements()
  const [busy, setBusy] = useState(false)
  const [msg, setMsg] = useState("")
  if (r.type === "loading") return <p className="mute">Getting your card box ready…</p>
  if (r.type === "error") return <p className="err">Payment couldn&rsquo;t open. You haven&rsquo;t been charged.</p>
  const c = r.checkout
  return (
    <form onSubmit={async (e) => { e.preventDefault(); setBusy(true); setMsg(""); try { const res = await c.confirm(); if (res.type === "error") { setMsg(res.error.message); setBusy(false) } } catch { setMsg("Something went wrong on our side, and you haven't been charged. Please try again."); setBusy(false) } }}>
      <div className="bk-card"><PaymentElement options={{ layout: "accordion" }} /></div>
      {msg && <p className="err">{msg}</p>}
      <button className="bk-dark" disabled={busy || !c.canConfirm}>{busy ? "Paying…" : `Pay ${amount} deposit`}</button>
    </form>
  )
}
