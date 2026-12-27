"use client"

import { useEffect, useMemo, useRef, useState } from "react"
import { loadStripe, type Appearance } from "@stripe/stripe-js"
import { CheckoutElementsProvider, PaymentElement, useCheckoutElements } from "@stripe/react-stripe-js/checkout"
import { startStoreCheckout, reportCheckoutError } from "../actions"
import { readCart, cents, dollars, type CartExtras } from "../cart"

type Item = { id: string; kind: string; title: string; image: string | null; access: string; cents: number; price: string; ship?: boolean; every?: string }
type Props = { slug: string; name: string; logo: string | null; items: Item[]; gift: boolean; stripeKey: string; ready: boolean; sheet?: { close: () => void; back: () => void } }

// Stripe's card box takes our look: same font, same colours, underlined fields, no boxes.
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

export function CheckoutFlow(p: Props) {
  const [cart, setCart] = useState<{ ids: string[]; x: CartExtras } | null>(null)
  const [open, setOpen] = useState<{ secret: string; account: string; tax: boolean; ship: boolean } | null>(null)
  const [err, setErr] = useState("")
  // Orders with something she mails ask for the address first, so real shipping prices can be shown.
  const [to, setTo] = useState<Details | null>(null)
  // ?give=500 — a member starting a monthly gift on its own, with nothing else in the bag.
  const [give, setGive] = useState(0)
  useEffect(() => {
    const g = Math.round(Number(new URLSearchParams(location.search).get("give")) || 0)
    setGive(g)
    setCart(g ? { ids: [], x: { given: {}, gift: (g / 100).toFixed(2), code: "" } } : readCart(p.slug))
  }, [p.slug])
  const inCart = cart ? p.items.filter((i) => cart.ids.includes(i.id)) : []
  const member = inCart.some((i) => i.kind === "membership")
  const giftCents = cart && p.gift && (member || give) ? cents(cart.x.gift) : 0
  // Changing the gift here saves it to the bag and refreshes the payment.
  const setGift = (v: string) => {
    if (!cart || v === cart.x.gift) return
    const x = { ...cart.x, gift: v }
    if (!give) try { localStorage.setItem(`cartx_${p.slug}`, JSON.stringify(x)) } catch {}
    setCart({ ...cart, x })
  }
  const lineCents = (i: Item) => (i.access === "donation" ? cents(cart?.x.given[i.id]) : i.cents)
  const estimate = inCart.reduce((a, i) => a + lineCents(i), 0) + giftCents
  const needsShip = inCart.some((i) => i.ship)

  useEffect(() => {
    if (!cart || (!inCart.length && !giftCents) || !p.ready || (needsShip && !to)) return
    setOpen(null)
    const given = Object.fromEntries(Object.entries(cart.x.given).map(([k, v]) => [k, cents(v)]))
    const addr = to ? { name: to.name, street1: to.line1, street2: to.line2, city: to.city, state: to.state, zip: to.zip } : null
    startStoreCheckout(p.slug, inCart.map((i) => i.id), giftCents, given, addr).then((r) => (r.ok ? setOpen({ secret: r.clientSecret, account: r.account, tax: r.tax, ship: r.ship }) : setErr(r.error)))
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [cart, to])

  const stripe = useMemo(() => (open && p.stripeKey ? loadStripe(p.stripeKey, { stripeAccount: open.account }) : null), [open, p.stripeKey])
  const shell = { ...p, inCart, lineCents, giftCents, member: member || !!give, setGift, giftText: cart?.x.gift ?? "" }

  if (cart && !inCart.length && !give) return <Shell {...shell} total={dollars(0)}><Empty slug={p.slug} /></Shell>
  if (cart && needsShip && !to && p.ready) return <Shell {...shell} total={dollars(estimate)} step={1} steps={2}><AddressStep onDone={setTo} /></Shell>
  if (!open || !stripe) return <Shell {...shell} total={dollars(estimate)}><p className="mute">{err || (p.ready ? "Getting your checkout ready…" : "Checkout opens soon. Please check back shortly.")}</p></Shell>
  return (
    <CheckoutElementsProvider stripe={stripe} options={{ clientSecret: open.secret, elementsOptions: { appearance, fonts: [{ family: "Jost", src: `url(${location.origin}/fonts/jost-400.woff2)`, weight: "400" }] } }}>
      <Flow {...shell} tax={open.tax} ship={open.ship} code={cart?.x.code ?? ""} estimate={estimate} pre={to} onRedo={() => setTo(null)} />
    </CheckoutElementsProvider>
  )
}

type ShellProps = Props & { inCart: Item[]; lineCents: (i: Item) => number; giftCents: number; member: boolean; setGift: (v: string) => void; giftText: string; total: string; sums?: { label: string; value: string }[]; discount?: React.ReactNode; children: React.ReactNode; step?: number; steps?: number }

function Shell(s: ShellProps) {
  // In the cart's slide-out, checkout carries on in the same panel; on its own page it fills the screen.
  const inner = (
    <>
      <main className="main">
        <div className="top">
          <a className="mark" href={`/store/${s.slug}`} onClick={s.sheet ? (e) => { e.preventDefault(); s.sheet!.close() } : undefined}>{s.logo ? <img src={s.logo} alt={s.name} /> : s.name.split(/\s+/)[0]}</a>
          <span style={{ display: "flex", alignItems: "center", gap: 24 }}>
            {s.step && s.steps ? <span className="k">Step {s.step} of {s.steps} &middot; <span style={{ color: "var(--ink)" }}>{s.step === 1 ? "Your details" : "Payment"}</span></span> : null}
            {/* Close: back to the store, the cart stays as it was. */}
            <a href={`/store/${s.slug}`} onClick={s.sheet ? (e) => { e.preventDefault(); s.sheet!.close() } : undefined} aria-label="Close checkout" title="Close" style={{ display: "inline-flex", color: "var(--ink)", padding: 6, margin: -6 }}>
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" aria-hidden><path d="M6 6l12 12M18 6L6 18" /></svg>
            </a>
          </span>
        </div>
        <div className="body">
          <div>
            <span className="k">Checkout</span>
            {s.steps ? <div className="steps">{Array.from({ length: s.steps }, (_, n) => <i key={n} className={n < (s.step ?? 0) ? "on" : ""} />)}</div> : null}
          </div>
          <div>{s.children}</div>
        </div>
      </main>
      <aside className="side">
        <div className="row" style={{ alignItems: "baseline", padding: 0, marginBottom: 14 }}><h2>Your order</h2><a className="mute" style={{ fontSize: 12 }} href={`/store/${s.slug}?cart=1`} onClick={s.sheet ? (e) => { e.preventDefault(); s.sheet!.back() } : undefined}>Edit cart</a></div>
        {s.inCart.map((i) => (
          <div className="mi" key={i.id}>
            {i.image ? <img src={i.image} alt="" /> : <span className="ph" />}
            <div><b>{i.title}</b>{i.kind === "membership" ? <small>{i.every ?? "Monthly"}</small> : !i.ship ? <small>Download</small> : null}</div>
            <span>{dollars(s.lineCents(i))}</span>
          </div>
        ))}
        {s.gift && s.member && <GiftRow text={s.giftText} onSet={s.setGift} />}
        <div style={{ marginTop: 12 }}>{(s.sums ?? []).map((r) => <div className="row" key={r.label}><span className="mute">{r.label}</span><span>{r.value}</span></div>)}</div>
        {s.discount}
        <div className="tot"><span className="k">Total today</span><b>{s.total}</b></div>
        {s.giftCents > 0 && !s.inCart.some((i) => i.kind === "membership" && i.every !== "One time") && <p className="mute" style={{ fontSize: 12, margin: "10px 0 0" }}>Your gift repeats each month. Change or stop it anytime from your account.</p>}
        {s.member && s.inCart.some((i) => i.kind === "membership" && i.every !== "One time") && <p className="mute" style={{ fontSize: 12, margin: "10px 0 0" }}>Renews automatically. Cancel anytime from the members&rsquo; area.</p>}
      </aside>
    </>
  )
  if (!s.sheet) return <div className="co page">{inner}</div>
  return (
    <div className="co cart" onClick={(e) => e.target === e.currentTarget && s.sheet!.close()}>
      <div className="sheet pg" role="dialog" aria-label="Checkout">{inner}</div>
    </div>
  )
}

// A little extra each month, right in the order summary. It saves when they leave the box.
function GiftRow({ text, onSet }: { text: string; onSet: (v: string) => void }) {
  const [v, setV] = useState(text)
  useEffect(() => setV(text), [text])
  return (
    <div className="row" style={{ marginTop: 10 }}>
      <span style={{ whiteSpace: "nowrap" }}>Monthly gift <small className="mute">&middot; optional</small></span>
      <span>$<input inputMode="decimal" value={v} placeholder="0" aria-label="Monthly gift in dollars" onChange={(e) => setV(e.target.value.replace(/[^0-9.]/g, ""))} onBlur={() => onSet(v)} onKeyDown={(e) => { if (e.key === "Enter") (e.target as HTMLInputElement).blur() }} style={{ width: 60, border: 0, borderBottom: "1px solid #CFCBC3", background: "transparent", font: "inherit", textAlign: "right" }} /></span>
    </div>
  )
}

function Empty({ slug }: { slug: string }) {
  return (
    <div className="rise">
      <h1>Your cart is empty.</h1>
      <a className="line-btn" style={{ marginTop: 20 }} href={`/store/${slug}`}>Back to the store</a>
    </div>
  )
}

type Details = { name: string; email: string; line1: string; line2: string; city: string; state: string; zip: string }

// Step one for orders she mails: who it's for and where it goes.
function AddressStep({ onDone }: { onDone: (d: Details) => void }) {
  const [f, setF] = useState<Details>({ name: "", email: "", line1: "", line2: "", city: "", state: "", zip: "" })
  const [msg, setMsg] = useState("")
  const set = (k: keyof Details) => (e: React.ChangeEvent<HTMLInputElement>) => setF({ ...f, [k]: e.target.value })
  function go(e: React.FormEvent) {
    e.preventDefault()
    if (!f.name.trim()) return setMsg("Please enter your name.")
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(f.email.trim())) return setMsg("Please enter a valid email address.")
    if (!f.line1.trim() || !f.city.trim() || !f.state.trim() || !f.zip.trim()) return setMsg("Please fill in where we should send your order.")
    onDone({ ...f, name: f.name.trim(), email: f.email.trim() })
  }
  return (
    <form className="rise" onSubmit={go}>
      <h1>Who is this order for?</h1>
      <p className="mute" style={{ margin: 0 }}>Your receipt arrives by email. We&rsquo;ll show the shipping choices for your address next.</p>
      <label className="f"><span>Full name</span><input className="fld" autoComplete="name" value={f.name} onChange={set("name")} /></label>
      <label className="f"><span>Email</span><input className="fld" type="email" autoComplete="email" value={f.email} onChange={set("email")} /></label>
      <label className="f"><span>Shipping address</span><input className="fld" autoComplete="shipping address-line1" value={f.line1} onChange={set("line1")} /></label>
      <label className="f"><span>Apartment, suite (optional)</span><input className="fld" autoComplete="shipping address-line2" value={f.line2} onChange={set("line2")} /></label>
      <div className="two">
        <label className="f"><span>City</span><input className="fld" autoComplete="shipping address-level2" value={f.city} onChange={set("city")} /></label>
        <label className="f"><span>State</span><input className="fld" autoComplete="shipping address-level1" value={f.state} onChange={set("state")} /></label>
        <label className="f"><span>ZIP</span><input className="fld" autoComplete="shipping postal-code" inputMode="numeric" value={f.zip} onChange={set("zip")} /></label>
      </div>
      {msg && <p className="err">{msg}</p>}
      <button className="dark" style={{ width: 260, marginTop: 34 }}>See shipping and pay</button>
    </form>
  )
}

function Flow(s: Omit<ShellProps, "total" | "children"> & { tax: boolean; ship: boolean; code: string; estimate: number; pre: Details | null; onRedo: () => void }) {
  const r = useCheckoutElements()
  const [step, setStep] = useState(1)
  const [f, setF] = useState<Details>(s.pre ?? { name: "", email: "", line1: "", line2: "", city: "", state: "", zip: "" })
  const auto = useRef(false)
  const [busy, setBusy] = useState(false)
  const [msg, setMsg] = useState("")
  const [agree, setAgree] = useState(false)
  const [code, setCode] = useState(s.code)
  const [codeMsg, setCodeMsg] = useState("")
  const tried = useRef(false)
  const c = r.type === "success" ? r.checkout : null

  // A code typed in the cart is tried as soon as checkout opens.
  useEffect(() => {
    if (!c || tried.current || !s.code) return
    tried.current = true
    c.applyPromotionCode(s.code).then((x) => x.type === "error" && setCodeMsg("That code didn't work."))
  }, [c, s.code])

  const set = (k: keyof typeof f) => (e: React.ChangeEvent<HTMLInputElement>) => setF({ ...f, [k]: e.target.value })
  const base = { ...s, step, steps: 2 }

  // Address already given on the step before: fill it in and go straight to shipping and payment.
  useEffect(() => {
    if (!c || !s.pre || auto.current) return
    auto.current = true
    go()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [c])

  if (r.type === "loading") return <Shell {...base} total={dollars(s.estimate)}><p className="mute">Getting your checkout ready…</p></Shell>
  if (r.type === "error" || !c) return <Shell {...base} total={dollars(s.estimate)}><p className="err">{r.type === "error" ? r.error.message : "Checkout couldn't open."}</p></Shell>

  const t = c.total
  const renews = s.inCart.some((i) => i.kind === "membership" && i.every !== "One time")
  const free = t.total.minorUnitsAmount === 0 && !renews
  const sums = [
    { label: "Subtotal", value: t.subtotal.amount },
    ...(t.discount.minorUnitsAmount ? [{ label: "Discount", value: `−${t.discount.amount}` }] : []),
    ...(s.ship && c.shippingOptions.length ? [{ label: "Shipping", value: c.shipping ? t.shippingRate.amount : "Choose below" }] : []),
    ...(s.tax ? [{ label: "Tax", value: step === 1 ? "Next step" : t.taxExclusive.amount }] : []),
  ]
  const applied = c.discountAmounts?.[0]
  const discount = (
    <div className="row" style={{ borderTop: "1px solid #E1DED7", borderBottom: "1px solid #E1DED7", margin: "12px 0", padding: "12px 0", alignItems: "center" }}>
      <span>Discount code</span>
      {applied ? (
        <span>{applied.promotionCode ?? "Applied"} <button className="mute" style={{ background: "none", border: 0, cursor: "pointer", font: "inherit" }} onClick={() => { c.removePromotionCode(); setCode("") }}>Remove</button></span>
      ) : (
        <form onSubmit={async (e) => { e.preventDefault(); if (!code) return; setCodeMsg(""); const x = await c.applyPromotionCode(code); if (x.type === "error") setCodeMsg("That code didn't work.") }} style={{ display: "flex", gap: 10, alignItems: "center" }}>
          <input className="inl" value={code} onChange={(e) => setCode(e.target.value.toUpperCase().replace(/\s/g, ""))} placeholder="Enter code" aria-label="Discount code" />
          {code && <button className="k" style={{ background: "none", border: 0, cursor: "pointer", color: "var(--ink)" }}>Apply</button>}
        </form>
      )}
    </div>
  )

  async function next(e: React.FormEvent) {
    e.preventDefault()
    await go()
  }

  async function go() {
    setMsg("")
    if (!f.name.trim()) return setMsg("Please enter your name.")
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(f.email.trim())) return setMsg("Please enter a valid email address.")
    const addr = s.tax || s.ship
    if (addr && (!f.line1.trim() || !f.city.trim() || !f.state.trim() || !f.zip.trim())) return setMsg(s.ship ? "Please fill in where we should send your order." : "Please fill in your billing address.")
    setBusy(true)
    const em = await c!.updateEmail(f.email.trim())
    if (em.type === "error") { setBusy(false); return setMsg(em.error.message) }
    await c!.updateIndividualName(f.name.trim()).catch(() => null)
    const address = { country: "US", line1: f.line1.trim(), ...(f.line2.trim() ? { line2: f.line2.trim() } : {}), city: f.city.trim(), state: f.state.trim(), postal_code: f.zip.trim() }
    if (s.ship) {
      const sh = await c!.updateShippingAddress({ name: f.name.trim(), address })
      if (sh.type === "error") { setBusy(false); return setMsg(sh.error.message) }
    }
    if (s.tax) {
      const b = await c!.updateBillingAddress({ name: f.name.trim(), address })
      if (b.type === "error") { setBusy(false); return setMsg(b.error.message) }
    }
    setBusy(false)
    setStep(2)
  }

  async function pay(e: React.FormEvent) {
    e.preventDefault()
    setMsg("")
    if (!agree) return setMsg("Please accept the terms to finish your order.")
    setBusy(true)
    // On success Stripe takes them straight to the thank-you page. If nothing comes back in 45 seconds,
    // free the button and say so, instead of leaving them on "Paying…" for good.
    const late = new Promise<"late">((ok) => setTimeout(() => ok("late"), 45000))
    // Any failure, even one thrown straight away, comes back as a message on screen, never a stuck button.
    const fail = (e: unknown) => ({ type: "error" as const, error: { message: e instanceof Error ? e.message : String((e as { message?: string })?.message ?? "Payment didn't go through.") } })
    let attempt: Promise<Awaited<ReturnType<NonNullable<typeof c>["confirm"]>> | ReturnType<typeof fail>>
    try { attempt = c!.confirm().catch(fail) } catch (e) { attempt = Promise.resolve(fail(e)) }
    const res = await Promise.race([attempt, late])
    if (res === "late") { setBusy(false); return setMsg("This is taking longer than usual. If no receipt arrives by email, try again. Typing your card in, instead of using Link, often helps. You can only be charged once for this order.") }
    if (res.type === "error") {
      setBusy(false)
      // Card problems (declined, wrong number, expired) are the buyer's to fix, so they see Stripe's words.
      // Setup problems they can't fix: they get a plain note, and the detail goes to the Marvberry team.
      const m = res.error.message ?? ""
      const setup = /\(\)|fields\.|Element|parameter|integration|publishable|api key|invalid_request|configur/i.test(m)
      if (!setup && m) return setMsg(m)
      reportCheckoutError(s.slug, m || "Payment failed with no message").catch(() => null)
      setMsg("Something went wrong on our side, and you haven\u2019t been charged. We\u2019ve been told and are fixing it. Please try again in a little while.")
    }
  }

  return (
    <Shell {...base} total={t.total.amount} sums={sums} discount={discount}>
      {step === 1 ? (
        <form key="s1" className="rise" onSubmit={next}>
          <h1>Who is this order for?</h1>
          <p className="mute" style={{ margin: 0 }}>{s.ship ? "Your receipt arrives by email, and we\u2019ll mail your order to the address below." : `Your receipt${s.inCart.some((i) => i.kind !== "membership") ? " and downloads" : ""} arrive by email.`}</p>
          <label className="f"><span>Full name</span><input className="fld" autoComplete="name" value={f.name} onChange={set("name")} /></label>
          <label className="f"><span>Email</span><input className="fld" type="email" autoComplete="email" value={f.email} onChange={set("email")} /></label>
          {(s.tax || s.ship) && (
            <>
              <label className="f"><span>{s.ship ? "Shipping address" : "Billing address"}</span><input className="fld" autoComplete={s.ship ? "shipping address-line1" : "address-line1"} value={f.line1} onChange={set("line1")} /></label>
              {s.ship && <label className="f"><span>Apartment, suite (optional)</span><input className="fld" autoComplete="shipping address-line2" value={f.line2} onChange={set("line2")} /></label>}
              <div className="two">
                <label className="f"><span>City</span><input className="fld" autoComplete="address-level2" value={f.city} onChange={set("city")} /></label>
                <label className="f"><span>State</span><input className="fld" autoComplete="address-level1" value={f.state} onChange={set("state")} /></label>
                <label className="f"><span>ZIP</span><input className="fld" autoComplete="postal-code" inputMode="numeric" value={f.zip} onChange={set("zip")} /></label>
              </div>
            </>
          )}
          {msg && <p className="err">{msg}</p>}
          <button className="dark" style={{ width: 260, marginTop: 34 }} disabled={busy}>{busy ? "One moment…" : "Continue to payment"}</button>
        </form>
      ) : (
        <form key="s2" className="rise" onSubmit={pay}>
          {c.shippingOptions.length > 0 && (
            <div className="ship-opts">
              <span className="k">Shipping to {f.line1}, {f.city}</span>
              {c.shippingOptions.map((o) => (
                <label key={o.id} className={"ship-opt" + (c.shipping?.shippingOption.id === o.id ? " on" : "")}>
                  <input type="radio" name="ship" checked={c.shipping?.shippingOption.id === o.id} onChange={() => c.updateShippingOption(o.id)} />
                  <span>{o.displayName}{o.deliveryEstimate?.minimum ? <small> &middot; {o.deliveryEstimate.minimum.value}{o.deliveryEstimate.maximum && o.deliveryEstimate.maximum.value !== o.deliveryEstimate.minimum.value ? `–${o.deliveryEstimate.maximum.value}` : ""} business days</small> : null}</span>
                  <b>{o.amount}</b>
                </label>
              ))}
            </div>
          )}
          {/* A code that takes a one-time order to $0: nothing to pay, so no card. A membership that renews still saves a card for next time. */}
          {free ? <>
          <h1>Nothing to pay today.</h1>
          <p className="mute" style={{ margin: 0 }}>Your code covers it. Accept the terms and you&rsquo;re in.</p>
          </> : <>
          <h1>How would you like to pay?</h1>
          <p className="mute" style={{ margin: 0 }}>Your card goes straight to our secure payment processor. We never see the number.</p>
          </>}
          {!free && renews && t.total.minorUnitsAmount === 0 && <p className="mute" style={{ margin: "10px 0 0" }}>Nothing to pay today. Your card is saved for when your membership renews.</p>}
          <div className="pay" style={free ? { display: "none" } : undefined}><PaymentElement options={{ layout: "accordion", ...(s.tax ? { fields: { billingDetails: { name: "never", address: "never" } } } : {}) }} /></div>
          <label style={{ display: "flex", gap: 12, alignItems: "flex-start", marginTop: 26, fontSize: 13, cursor: "pointer" }}>
            <input type="checkbox" checked={agree} onChange={(e) => setAgree(e.target.checked)} style={{ width: 16, height: 16, marginTop: 2, accentColor: "#22201D" }} />
            <span>I accept the <a href={`/store/${s.slug}/returns`} target="_blank" rel="noreferrer" style={{ textDecoration: "underline" }}>terms, returns and refunds</a>{s.member && s.inCart.some((i) => i.kind === "membership" && i.every !== "One time") ? ", and understand my membership renews until I cancel" : ""}.</span>
          </label>
          {msg && <p className="err">{msg}</p>}
          <button className="dark" style={{ marginTop: 24 }} disabled={busy || !c.canConfirm}>{busy ? "One moment…" : t.total.minorUnitsAmount === 0 ? "Complete" : `Pay ${t.total.amount}`}</button>
          <button type="button" className="back" onClick={() => { setMsg(""); if (s.pre) s.onRedo(); else setStep(1) }}>&larr; Back to your details</button>
        </form>
      )}
    </Shell>
  )
}
